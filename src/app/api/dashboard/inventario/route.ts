import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function GET() {
  try {
    // ============ KPIs ============

    // 1. Total de productos
    const totalProducts = await prisma.product.count();

    // 2. Productos con stock bajo el mínimo
    const lowStockProducts = await prisma.product.findMany({
      where: {
        stockActual: { lte: prisma.product.fields.stockMinimo },
      },
      select: {
        id: true,
        nombre: true,
        sku: true,
        stockActual: true,
        stockMinimo: true,
      },
    });

    // Usamos raw query para productos bajo mínimo ya que el where anterior no funciona bien
    const lowStockRaw = await prisma.$queryRaw<
      Array<{ id: string; nombre: string; sku: string | null; stockActual: number; stockMinimo: number }>
    >`
      SELECT id, nombre, sku, stockActual, stockMinimo 
      FROM Product 
      WHERE stockActual <= stockMinimo
      ORDER BY (stockActual - stockMinimo) ASC
    `;

    const lowStockCount = lowStockRaw.length;

    // 3. Valor total del inventario
    const inventoryValue = await prisma.product.aggregate({
      _sum: {
        precioCompra: true,
      },
    });
    const totalInventoryValue = inventoryValue._sum.precioCompra || 0;

    // Valor vs mes anterior (aproximado con último mes que tenga movimientos)
    const lastMonthMovements = await prisma.stockMovement.groupBy({
      by: ['productId'],
      _sum: { cantidad: true },
      where: { tipo: 'ENTRADA' },
    });

    // ============ GRÁFICOS ============

    // 1. Top 5 productos con más movimientos de SALIDA
    const topMovements = await prisma.stockMovement.groupBy({
      by: ['productId'],
      _sum: { cantidad: true },
      where: { tipo: 'SALIDA' },
      orderBy: { _sum: { cantidad: 'desc' } },
      take: 5,
    });

    const topMovementsWithProduct = await Promise.all(
      topMovements.map(async (m) => {
        const product = await prisma.product.findUnique({
          where: { id: m.productId },
          select: { nombre: true, sku: true },
        });
        return {
          productId: m.productId,
          nombre: product?.nombre || 'Desconocido',
          sku: product?.sku,
          cantidad: m._sum.cantidad || 0,
        };
      })
    );

    // 2. Stock actual vs mínimo (solo productos cerca o bajo el mínimo)
    const stockComparison = lowStockRaw.slice(0, 10).map(p => ({
      id: p.id,
      nombre: p.nombre.length > 20 ? p.nombre.substring(0, 20) + '...' : p.nombre,
      sku: p.sku,
      stockActual: p.stockActual,
      stockMinimo: p.stockMinimo,
      deficit: p.stockMinimo - p.stockActual,
    }));

    // 3. Distribución por categoría
    const categoryDistribution = await prisma.product.groupBy({
      by: ['categoria'],
      _count: { id: true },
      _sum: { stockActual: true },
    });

    // 4. Productos más valiosos (por precio de venta)
    const topValuable = await prisma.product.findMany({
      where: { precioVenta: { not: null } },
      orderBy: { precioVenta: 'desc' },
      take: 5,
      select: {
        id: true,
        nombre: true,
        sku: true,
        precioVenta: true,
        stockActual: true,
      },
    });

    // ============ RESPUESTA ============
    return NextResponse.json({
      kpis: {
        totalProducts,
        lowStockCount,
        lowStockProducts: lowStockRaw.slice(0, 10).map(p => ({
          id: p.id,
          nombre: p.nombre,
          sku: p.sku,
          stockActual: p.stockActual,
          stockMinimo: p.stockMinimo,
        })),
        totalInventoryValue,
      },
      charts: {
        topMovements: topMovementsWithProduct,
        stockComparison,
        categoryDistribution: categoryDistribution
          .filter(c => c.categoria !== null)
          .map(c => ({
            categoria: c.categoria || 'Sin categoría',
            cantidad: c._count.id || 0,
            stockTotal: c._sum.stockActual || 0,
          })),
        topValuable: topValuable.map(p => ({
          id: p.id,
          nombre: p.nombre.length > 20 ? p.nombre.substring(0, 20) + '...' : p.nombre,
          precioVenta: p.precioVenta || 0,
          valorTotal: (p.precioVenta || 0) * p.stockActual,
        })),
      },
    });
  } catch (error) {
    console.error('Error in inventario dashboard:', error);
    return NextResponse.json({ error: 'Error al cargar dashboard' }, { status: 500 });
  }
}
