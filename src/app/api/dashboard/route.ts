import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function GET() {
  try {
    // Edificio stats
    const [buildingsCount, apartmentsCount, tenantsCount, productsCount, lowStockProducts] = await Promise.all([
      prisma.building.count(),
      prisma.apartment.count(),
      prisma.tenant.count({ where: { estado: 'ACTIVO' } }),
      prisma.product.count(),
      prisma.product.findMany({
        where: {
          stockActual: { lte: prisma.product.fields.stockMinimo },
        },
        select: {
          id: true,
          nombre: true,
          stockActual: true,
          stockMinimo: true,
        },
      }),
    ]);

    const apartmentsByStatus = await prisma.apartment.groupBy({
      by: ['estado'],
      _count: true,
    });

    const statusCounts = {
      disponible: 0,
      ocupado: 0,
      mantenimiento: 0,
    };

    apartmentsByStatus.forEach((item) => {
      if (item.estado === 'DISPONIBLE') statusCounts.disponible = item._count;
      if (item.estado === 'OCUPADO') statusCounts.ocupado = item._count;
      if (item.estado === 'MANTENIMIENTO') statusCounts.mantenimiento = item._count;
    });

    const recentPayments = await prisma.payment.findMany({
      take: 5,
      orderBy: { fecha: 'desc' },
      include: {
        tenant: {
          include: {
            apartment: true,
          },
        },
      },
    });

    const recentMovements = await prisma.stockMovement.findMany({
      take: 5,
      orderBy: { fecha: 'desc' },
      include: {
        product: {
          select: { nombre: true },
        },
      },
    });

    return NextResponse.json({
      building: {
        buildings: buildingsCount,
        apartments: apartmentsCount,
        tenants: tenantsCount,
        byStatus: statusCounts,
      },
      inventory: {
        products: productsCount,
        lowStock: lowStockProducts.length,
        lowStockProducts,
      },
      recentPayments,
      recentMovements,
    });
  } catch (error) {
    console.error('Error fetching dashboard:', error);
    return NextResponse.json({ error: 'Error al obtener datos del dashboard' }, { status: 500 });
  }
}
