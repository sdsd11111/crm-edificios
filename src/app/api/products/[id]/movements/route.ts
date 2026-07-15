import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { StockMovementSchema } from '@/lib/validations';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const movements = await prisma.stockMovement.findMany({
      where: { productId: id },
      orderBy: { fecha: 'desc' },
    });
    return NextResponse.json(movements);
  } catch (error) {
    console.error('Error fetching movements:', error);
    return NextResponse.json({ error: 'Error al obtener movimientos' }, { status: 500 });
  }
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await request.json();
    const data = StockMovementSchema.parse({ ...body, productId: id });
    
    // Create movement
    const movement = await prisma.stockMovement.create({
      data,
    });
    
    // Update product stock
    const stockChange = data.tipo === 'ENTRADA' ? data.cantidad : -data.cantidad;
    await prisma.product.update({
      where: { id },
      data: {
        stockActual: {
          increment: stockChange,
        },
      },
    });
    
    return NextResponse.json(movement, { status: 201 });
  } catch (error) {
    console.error('Error creating movement:', error);
    return NextResponse.json({ error: 'Error al registrar movimiento' }, { status: 500 });
  }
}
