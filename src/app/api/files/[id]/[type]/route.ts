import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; type: string }> }
) {
  try {
    const { id, type } = await params;
    
    let archivo: Buffer | null = null;
    let nombreFile = 'file';
    let contentType = 'application/octet-stream';

    if (type === 'image') {
      const image = await prisma.apartmentImage.findUnique({
        where: { id },
      });
      if (image) {
        archivo = Buffer.from(image.imagen);
        nombreFile = `image-${id}.jpg`;
        contentType = 'image/jpeg';
      }
    } else if (type === 'document') {
      const document = await prisma.leaseDocument.findUnique({
        where: { id },
      });
      if (document) {
        archivo = Buffer.from(document.archivo);
        nombreFile = document.nombreFile;
        contentType = 'application/pdf';
      }
    } else if (type === 'product') {
      const product = await prisma.product.findUnique({
        where: { id },
      });
      if (product?.imagen) {
        archivo = Buffer.from(product.imagen);
        nombreFile = `product-${id}.jpg`;
        contentType = 'image/jpeg';
      }
    }

    if (!archivo) {
      return NextResponse.json({ error: 'Archivo no encontrado' }, { status: 404 });
    }

    return new NextResponse(new Uint8Array(archivo), {
      headers: {
        'Content-Type': contentType,
        'Content-Disposition': `inline; filename="${nombreFile}"`,
      },
    });
  } catch (error) {
    console.error('Error fetching file:', error);
    return NextResponse.json({ error: 'Error al obtener archivo' }, { status: 500 });
  }
}
