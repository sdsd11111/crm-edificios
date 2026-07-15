import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { BuildingSchema } from '@/lib/validations';

export async function GET() {
  try {
    const buildings = await prisma.building.findMany({
      include: {
        _count: {
          select: { apartments: true },
        },
      },
      orderBy: { nombre: 'asc' },
    });
    return NextResponse.json(buildings);
  } catch (error) {
    console.error('Error fetching buildings:', error);
    return NextResponse.json({ error: 'Error al obtener edificios' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const data = BuildingSchema.parse(body);
    
    const building = await prisma.building.create({
      data,
    });
    
    return NextResponse.json(building, { status: 201 });
  } catch (error) {
    console.error('Error creating building:', error);
    return NextResponse.json({ error: 'Error al crear edificio' }, { status: 500 });
  }
}
