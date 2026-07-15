import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { TenantSchema } from '@/lib/validations';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const tenant = await prisma.tenant.findUnique({
      where: { id },
      include: {
        apartment: {
          include: { building: true },
        },
        documents: true,
        payments: true,
      },
    });
    
    if (!tenant) {
      return NextResponse.json({ error: 'Inquilino no encontrado' }, { status: 404 });
    }
    
    return NextResponse.json(tenant);
  } catch (error) {
    console.error('Error fetching tenant:', error);
    return NextResponse.json({ error: 'Error al obtener inquilino' }, { status: 500 });
  }
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await request.json();
    const data = TenantSchema.partial().parse(body);
    
    const tenant = await prisma.tenant.update({
      where: { id },
      data,
      include: {
        apartment: true,
      },
    });
    
    return NextResponse.json(tenant);
  } catch (error) {
    console.error('Error updating tenant:', error);
    return NextResponse.json({ error: 'Error al actualizar inquilino' }, { status: 500 });
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    
    // Get tenant to find apartment
    const tenant = await prisma.tenant.findUnique({
      where: { id },
      include: { apartment: true },
    });
    
    if (!tenant) {
      return NextResponse.json({ error: 'Inquilino no encontrado' }, { status: 404 });
    }
    
    await prisma.tenant.delete({
      where: { id },
    });
    
    // Check if apartment has other active tenants
    const otherActiveTenants = await prisma.tenant.count({
      where: {
        apartmentId: tenant.apartmentId,
        estado: 'ACTIVO',
        id: { not: id },
      },
    });
    
    // If no other active tenants, set apartment to DISPONIBLE
    if (otherActiveTenants === 0) {
      await prisma.apartment.update({
        where: { id: tenant.apartmentId },
        data: { estado: 'DISPONIBLE' },
      });
    }
    
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error deleting tenant:', error);
    return NextResponse.json({ error: 'Error al eliminar inquilino' }, { status: 500 });
  }
}
