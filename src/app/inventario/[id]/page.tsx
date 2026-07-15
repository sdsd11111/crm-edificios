'use client';

import { useEffect, useState, use } from 'react';
import Link from 'next/link';
import { StatusBadge, getStockStatusType } from '@/components/ui/StatusBadge';
import { Modal } from '@/components/ui/Modal';
import { Form } from '@/components/ui/Form';
import { StockMovementSchema, type StockMovementInput } from '@/lib/validations';

interface StockMovement {
  id: string;
  tipo: string;
  cantidad: number;
  fecha: string;
  motivo: string | null;
}

interface Product {
  id: string;
  nombre: string;
  sku: string | null;
  categoria: string | null;
  descripcion: string | null;
  precioCompra: number | null;
  precioVenta: number | null;
  stockActual: number;
  stockMinimo: number;
  unidadMedida: string | null;
  imagen: Buffer | null;
  movements: StockMovement[];
}

export default function ProductDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const [product, setProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);
  const [showMovementModal, setShowMovementModal] = useState(false);

  const loadProduct = async () => {
    try {
      const res = await fetch(`/api/products/${id}`);
      const data = await res.json();
      setProduct(data);
    } catch (error) {
      console.error('Error loading product:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProduct();
  }, [id]);

  const handleAddMovement = async (data: StockMovementInput) => {
    await fetch(`/api/products/${id}/movements`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    setShowMovementModal(false);
    loadProduct();
  };

  const movementFields = [
    { name: 'tipo', label: 'Tipo', type: 'select' as const, options: [
      { value: 'ENTRADA', label: 'Entrada (+)' },
      { value: 'SALIDA', label: 'Salida (-)' },
    ], required: true },
    { name: 'cantidad', label: 'Cantidad', type: 'number' as const, required: true },
    { name: 'fecha', label: 'Fecha', type: 'date' as const, required: true },
    { name: 'motivo', label: 'Motivo/Nota', type: 'text' as const },
  ];

  if (loading) {
    return <div className="flex justify-center p-8">Cargando...</div>;
  }

  if (!product) {
    return <div className="p-8 text-center text-red-500">Producto no encontrado</div>;
  }

  const stockStatus = getStockStatusType(product.stockActual, product.stockMinimo);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <Link href="/inventario" className="text-blue-600 hover:underline mb-4 inline-block">← Volver</Link>
      
      <div className="flex justify-between items-start mb-8">
        <div>
          <h1 className="text-2xl font-bold text-zinc-900 dark:text-zinc-100">{product.nombre}</h1>
          {product.sku && <p className="text-zinc-500">SKU: {product.sku}</p>}
          {product.categoria && <p className="text-zinc-500">Categoría: {product.categoria}</p>}
        </div>
        <StatusBadge
          status={product.stockActual <= product.stockMinimo ? 'Stock Bajo' : 'OK'}
          type={stockStatus}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Main Info */}
        <div className="lg:col-span-2 space-y-8">
          {/* Product Details */}
          <div className="bg-white dark:bg-zinc-900 rounded-lg shadow p-6">
            <h2 className="text-lg font-semibold mb-4">Información del Producto</h2>
            <div className="grid grid-cols-2 gap-4 text-sm">
              {product.precioCompra && (
                <div><span className="text-zinc-500">Precio Compra:</span> ${product.precioCompra.toLocaleString()}</div>
              )}
              {product.precioVenta && (
                <div><span className="text-zinc-500">Precio Venta:</span> ${product.precioVenta.toLocaleString()}</div>
              )}
              <div><span className="text-zinc-500">Stock Actual:</span> {product.stockActual} {product.unidadMedida || 'unds'}</div>
              <div><span className="text-zinc-500">Stock Mínimo:</span> {product.stockMinimo} {product.unidadMedida || 'unds'}</div>
              {product.descripcion && (
                <div className="col-span-2"><span className="text-zinc-500">Descripción:</span> {product.descripcion}</div>
              )}
            </div>
          </div>

          {/* Stock History */}
          <div className="bg-white dark:bg-zinc-900 rounded-lg shadow p-6">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-lg font-semibold">Movimientos de Stock ({product.movements.length})</h2>
              <button
                onClick={() => setShowMovementModal(true)}
                className="px-4 py-2 text-sm bg-blue-600 text-white rounded-md hover:bg-blue-700"
              >
                + Movimiento
              </button>
            </div>
            
            {product.movements.length === 0 ? (
              <p className="text-zinc-500 text-sm">Sin movimientos registrados</p>
            ) : (
              <div className="space-y-3">
                {product.movements.map((movement) => (
                  <div key={movement.id} className="flex justify-between items-center py-2 border-b border-zinc-100 dark:border-zinc-700 last:border-0">
                    <div>
                      <div className={`font-medium ${movement.tipo === 'ENTRADA' ? 'text-green-600' : 'text-red-600'}`}>
                        {movement.tipo === 'ENTRADA' ? '+' : '-'}{movement.cantidad}
                      </div>
                      <div className="text-xs text-zinc-500">
                        {new Date(movement.fecha).toLocaleDateString('es-ES')} {movement.motivo && `• ${movement.motivo}`}
                      </div>
                    </div>
                    <StatusBadge
                      status={movement.tipo === 'ENTRADA' ? 'Entrada' : 'Salida'}
                      type={movement.tipo === 'ENTRADA' ? 'success' : 'danger'}
                    />
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          {/* Stock Card */}
          <div className="bg-white dark:bg-zinc-900 rounded-lg shadow p-6">
            <h3 className="font-semibold mb-4">Stock Actual</h3>
            <div className="text-center">
              <div className={`text-4xl font-bold ${stockStatus === 'danger' ? 'text-red-600' : stockStatus === 'warning' ? 'text-yellow-600' : 'text-green-600'}`}>
                {product.stockActual}
              </div>
              <div className="text-sm text-zinc-500">{product.unidadMedida || 'unidades'}</div>
            </div>
            <div className="mt-4 pt-4 border-t border-zinc-100 dark:border-zinc-700">
              <div className="flex justify-between text-sm">
                <span className="text-zinc-500">Stock mínimo:</span>
                <span>{product.stockMinimo}</span>
              </div>
            </div>
          </div>

          {/* Price Card */}
          {(product.precioCompra || product.precioVenta) && (
            <div className="bg-white dark:bg-zinc-900 rounded-lg shadow p-6">
              <h3 className="font-semibold mb-4">Precios</h3>
              <div className="space-y-3 text-sm">
                {product.precioCompra && (
                  <div className="flex justify-between">
                    <span className="text-zinc-500">Compra:</span>
                    <span className="font-medium">${product.precioCompra.toLocaleString()}</span>
                  </div>
                )}
                {product.precioVenta && (
                  <div className="flex justify-between">
                    <span className="text-zinc-500">Venta:</span>
                    <span className="font-medium">${product.precioVenta.toLocaleString()}</span>
                  </div>
                )}
                {product.precioCompra && product.precioVenta && (
                  <div className="flex justify-between pt-2 border-t border-zinc-100 dark:border-zinc-700">
                    <span className="text-zinc-500">Margen:</span>
                    <span className="font-medium text-green-600">
                      ${(product.precioVenta - product.precioCompra).toLocaleString()}
                    </span>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Movement Modal */}
      <Modal
        isOpen={showMovementModal}
        onClose={() => setShowMovementModal(false)}
        title="Registrar Movimiento"
      >
        <Form
          fields={movementFields}
          schema={StockMovementSchema}
          initialData={{ productId: id } as Partial<StockMovementInput>}
          onSubmit={handleAddMovement}
          onCancel={() => setShowMovementModal(false)}
        />
      </Modal>
    </div>
  );
}
