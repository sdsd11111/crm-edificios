import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { ApartmentSchema } from '@/lib/validations';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const apartment = await prisma.apartment.findUnique({
      where: { id },
      include: {
        building: true,
        tenants: {
          include: {
            documents: true,
            payments: true,
          },
        },
        images: true,
      },
    });
    
    if (!apartment) {
      return NextResponse.json({ error: 'Departamento no encontrado' }, { status: 404 });
    }
    
    return NextResponse.json(apartment);
  } catch (error) {
    console.error('Error fetching apartment:', error);
    return NextResponse.json({ error: 'Error al obtener departamento' }, { status: 500 });
  }
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await request.json();
    const data = ApartmentSchema.partial().parse(body);
    
    const apartment = await prisma.apartment.update({
      where: { id },
      data,
      include: {
        building: true,
        tenants: true,
      },
    });
    
    return NextResponse.json(apartment);
  } catch (error) {
    console.error('Error updating apartment:', error);
    return NextResponse.json({ error: 'Error al actualizar departamento' }, { status: 500 });
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    await prisma.apartment.delete({
      where: { id },
    });
    
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error deleting apartment:', error);
    return NextResponse.json({ error: 'Error al eliminar departamento' }, { status: 500 });
  }
}
