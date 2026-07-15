import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { ApartmentSchema } from '@/lib/validations';

export async function GET() {
  try {
    const apartments = await prisma.apartment.findMany({
      include: {
        building: true,
        tenants: {
          where: { estado: 'ACTIVO' },
          include: {
            payments: {
              orderBy: { fecha: 'desc' },
              take: 5, // últimos 5 pagos
            },
          },
        },
        _count: {
          select: { images: true },
        },
      },
      orderBy: { numero: 'asc' },
    });
    return NextResponse.json(apartments);
  } catch (error) {
    console.error('Error fetching apartments:', error);
    return NextResponse.json({ error: 'Error al obtener departamentos' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    
    // Validate and extract data, ensuring buildingId is present
    const validated = ApartmentSchema.parse(body);
    
    if (!validated.buildingId) {
      return NextResponse.json({ error: 'Edificio requerido' }, { status: 400 });
    }
    
    const apartment = await prisma.apartment.create({
      data: {
        numero: validated.numero,
        piso: validated.piso,
        habitaciones: validated.habitaciones,
        estado: validated.estado,
        notas: validated.notas,
        buildingId: validated.buildingId,
      },
      include: {
        building: true,
        tenants: true,
      },
    });
    
    return NextResponse.json(apartment, { status: 201 });
  } catch (error) {
    console.error('Error creating apartment:', error);
    if (error instanceof Error && error.message.includes('Unique constraint')) {
      return NextResponse.json({ error: 'Ya existe un departamento con ese número' }, { status: 400 });
    }
    return NextResponse.json({ error: 'Error al crear departamento' }, { status: 500 });
  }
}
