'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { DataTable } from '@/components/ui/DataTable';
import { StatusBadge, getStockStatusType } from '@/components/ui/StatusBadge';
import { Modal } from '@/components/ui/Modal';
import { Form } from '@/components/ui/Form';
import { ProductSchema, type ProductInput } from '@/lib/validations';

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
  _count: { movements: number };
}

export default function InventarioPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [search, setSearch] = useState('');
  const [categoria, setCategoria] = useState('');

  const loadProducts = async () => {
    try {
      const params = new URLSearchParams();
      if (search) params.set('search', search);
      if (categoria) params.set('categoria', categoria);
      
      const res = await fetch(`/api/products?${params.toString()}`);
      const data = await res.json();
      setProducts(data);
    } catch (error) {
      console.error('Error loading products:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProducts();
  }, [search, categoria]);

  const handleCreateProduct = async (data: ProductInput) => {
    const method = editingProduct ? 'PATCH' : 'POST';
    const url = editingProduct ? `/api/products/${editingProduct.id}` : '/api/products';
    
    await fetch(url, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    
    setShowModal(false);
    setEditingProduct(null);
    loadProducts();
  };

  const handleDeleteProduct = async (product: Product) => {
    if (!confirm(`¿Eliminar ${product.nombre}?`)) return;
    await fetch(`/api/products/${product.id}`, { method: 'DELETE' });
    loadProducts();
  };

  const productFields = [
    { name: 'nombre', label: 'Nombre', type: 'text' as const, required: true },
    { name: 'sku', label: 'SKU/Código', type: 'text' as const },
    { name: 'categoria', label: 'Categoría', type: 'text' as const },
    { name: 'descripcion', label: 'Descripción', type: 'textarea' as const },
    { name: 'precioCompra', label: 'Precio Compra', type: 'number' as const },
    { name: 'precioVenta', label: 'Precio Venta', type: 'number' as const },
    { name: 'stockActual', label: 'Stock Actual', type: 'number' as const },
    { name: 'stockMinimo', label: 'Stock Mínimo (alerta)', type: 'number' as const },
    { name: 'unidadMedida', label: 'Unidad de Medida', type: 'text' as const },
  ];

  const categorias = [...new Set(products.map(p => p.categoria).filter((c): c is string => c !== null))];

  if (loading) {
    return <div className="flex justify-center p-8 text-[var(--text-muted)]">Cargando...</div>;
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="flex justify-between items-center mb-8">
        <h1 className="text-2xl font-bold text-[var(--text-primary)] font-display">Inventario</h1>
        <button
          onClick={() => { setEditingProduct(null); setShowModal(true); }}
          className="px-4 py-2 text-sm bg-[var(--accent-primary)] text-[#0F1318] rounded-md hover:opacity-90 font-semibold"
        >
          + Producto
        </button>
      </div>

      {/* Filters */}
      <div className="flex gap-4 mb-6">
        <input
          type="text"
          placeholder="Buscar por nombre o SKU..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="flex-1 px-4 py-2 border border-[var(--border-subtle)] rounded-md bg-[var(--bg-base)] text-[var(--text-primary)] placeholder:text-[var(--text-muted)]"
        />
        {categorias.length > 0 && (
          <select
            value={categoria}
            onChange={(e) => setCategoria(e.target.value)}
            className="px-4 py-2 border border-[var(--border-subtle)] rounded-md bg-[var(--bg-base)] text-[var(--text-primary)]"
          >
            <option value="">Todas las categorías</option>
            {categorias.map((cat) => (
              <option key={cat} value={cat}>{cat}</option>
            ))}
          </select>
        )}
      </div>

      <DataTable
        data={products}
        columns={[
          { key: 'nombre', header: 'Producto', render: (p) => (
            <Link href={`/inventario/${p.id}`} className="font-medium text-[var(--accent-gold)] hover:underline">
              {p.nombre}
            </Link>
          )},
          { key: 'sku', header: 'SKU' },
          { key: 'categoria', header: 'Categoría' },
          { key: 'stockActual', header: 'Stock', render: (p) => (
            <div className="flex items-center gap-2">
              <span className="font-medium font-mono">{p.stockActual}</span>
              <StatusBadge
                status={p.stockActual <= p.stockMinimo ? '¡Bajo!' : 'OK'}
                type={getStockStatusType(p.stockActual, p.stockMinimo)}
              />
            </div>
          )},
          { key: 'stockMinimo', header: 'Stock Mín' },
          { key: 'precioVenta', header: 'Precio Venta', render: (p) => p.precioVenta ? `$${p.precioVenta.toLocaleString()}` : '-' },
        ]}
        onEdit={(p) => { setEditingProduct(p); setShowModal(true); }}
        onDelete={handleDeleteProduct}
        emptyMessage="No hay productos registrados"
      />

      {/* Product Modal */}
      <Modal
        isOpen={showModal}
        onClose={() => { setShowModal(false); setEditingProduct(null); }}
        title={editingProduct ? 'Editar Producto' : 'Nuevo Producto'}
        size="lg"
      >
        <Form
          fields={productFields}
          schema={ProductSchema}
          initialData={editingProduct ? {
            id: editingProduct.id,
            nombre: editingProduct.nombre,
            sku: editingProduct.sku ?? undefined,
            categoria: editingProduct.categoria ?? undefined,
            descripcion: editingProduct.descripcion ?? undefined,
            precioCompra: editingProduct.precioCompra ?? undefined,
            precioVenta: editingProduct.precioVenta ?? undefined,
            stockActual: editingProduct.stockActual,
            stockMinimo: editingProduct.stockMinimo,
            unidadMedida: editingProduct.unidadMedida ?? undefined,
          } : undefined}
          onSubmit={handleCreateProduct}
          onCancel={() => { setShowModal(false); setEditingProduct(null); }}
        />
      </Modal>
    </div>
  );
}
