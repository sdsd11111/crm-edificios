import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { BuildingSchema } from '@/lib/validations';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const building = await prisma.building.findUnique({
      where: { id },
      include: {
        apartments: {
          include: {
            tenants: { 
              where: { estado: 'ACTIVO' },
              include: { payments: true },
            },
          },
        },
      },
    });
    
    if (!building) {
      return NextResponse.json({ error: 'Edificio no encontrado' }, { status: 404 });
    }
    
    return NextResponse.json(building);
  } catch (error) {
    console.error('Error fetching building:', error);
    return NextResponse.json({ error: 'Error al obtener edificio' }, { status: 500 });
  }
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await request.json();
    const data = BuildingSchema.partial().parse(body);
    
    const building = await prisma.building.update({
      where: { id },
      data,
    });
    
    return NextResponse.json(building);
  } catch (error) {
    console.error('Error updating building:', error);
    return NextResponse.json({ error: 'Error al actualizar edificio' }, { status: 500 });
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    await prisma.building.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error deleting building:', error);
    return NextResponse.json({ error: 'Error al eliminar edificio' }, { status: 500 });
  }
}
