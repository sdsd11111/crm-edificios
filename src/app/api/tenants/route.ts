import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { TenantSchema } from '@/lib/validations';

export async function GET() {
  try {
    const tenants = await prisma.tenant.findMany({
      include: {
        apartment: {
          include: { building: true },
        },
        _count: {
          select: { documents: true, payments: true },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
    return NextResponse.json(tenants);
  } catch (error) {
    console.error('Error fetching tenants:', error);
    return NextResponse.json({ error: 'Error al obtener inquilinos' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const data = TenantSchema.parse(body);
    
    const tenant = await prisma.tenant.create({
      data,
      include: {
        apartment: true,
      },
    });
    
    // Update apartment status to OCUPADO
    await prisma.apartment.update({
      where: { id: tenant.apartmentId },
      data: { estado: 'OCUPADO' },
    });
    
    return NextResponse.json(tenant, { status: 201 });
  } catch (error) {
    console.error('Error creating tenant:', error);
    return NextResponse.json({ error: 'Error al crear inquilino' }, { status: 500 });
  }
}
