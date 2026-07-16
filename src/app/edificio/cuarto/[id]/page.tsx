'use client';

import { useEffect, useState, use } from 'react';
import Link from 'next/link';
import { StatusBadge, getApartmentStatusType } from '@/components/ui/StatusBadge';
import { Modal } from '@/components/ui/Modal';
import { Form } from '@/components/ui/Form';
import { TenantSchema, type TenantInput } from '@/lib/validations';

interface ApartmentImage {
  id: string;
  descripcion: string | null;
  fechaSubida: string;
}

interface Tenant {
  id: string;
  nombre: string;
  telefono: string | null;
  email: string | null;
  montoRenta: number;
  estado: string;
  fechaIngreso: string;
  documents: Array<{ id: string; tipo: string; nombreFile: string }>;
  payments: Array<{
    id: string;
    monto: number;
    fecha: string;
    mesCorrespondiente: string;
    estado: string;
  }>;
}

interface Apartment {
  id: string;
  numero: string;
  piso: number | null;
  habitaciones: number;
  estado: string;
  notas: string | null;
  building: { id: string; nombre: string };
  tenants: Tenant[];
  images: ApartmentImage[];
}

export default function ApartmentDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const [apartment, setApartment] = useState<Apartment | null>(null);
  const [loading, setLoading] = useState(true);
  const [showTenantModal, setShowTenantModal] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);

  const loadApartment = async () => {
    try {
      const res = await fetch(`/api/apartments/${id}`);
      const data = await res.json();
      setApartment(data);
    } catch (error) {
      console.error('Error loading apartment:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadApartment();
  }, [id]);

  const handleAddTenant = async (data: TenantInput) => {
    await fetch('/api/tenants', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    setShowTenantModal(false);
    loadApartment();
  };

  const handleDeleteTenant = async (tenantId: string) => {
    if (!confirm('¿Eliminar este inquilino?')) return;
    await fetch(`/api/tenants/${tenantId}`, { method: 'DELETE' });
    loadApartment();
  };

  const handleUploadImage = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const formData = new FormData();
    formData.append('file', file);
    formData.append('descripcion', 'Estado actual');

    setUploadingImage(true);
    try {
      await fetch(`/api/apartments/${id}/images`, {
        method: 'POST',
        body: formData,
      });
      loadApartment();
    } catch (error) {
      console.error('Error uploading image:', error);
    } finally {
      setUploadingImage(false);
    }
  };

  const tenantFields = [
    { name: 'apartmentId', label: 'Cuarto', type: 'text' as const },
    { name: 'nombre', label: 'Nombre Completo', type: 'text' as const, required: true },
    { name: 'telefono', label: 'Teléfono', type: 'text' as const },
    { name: 'email', label: 'Email', type: 'email' as const },
    { name: 'documentoId', label: 'Documento de Identidad', type: 'text' as const },
    { name: 'fechaIngreso', label: 'Fecha de Ingreso', type: 'date' as const, required: true },
    { name: 'montoRenta', label: 'Monto de Renta', type: 'number' as const, required: true },
    { name: 'notas', label: 'Notas', type: 'textarea' as const },
  ];

  if (loading) {
    return <div className="flex justify-center p-8 text-[var(--text-muted)]">Cargando...</div>;
  }

  if (!apartment) {
    return <div className="p-8 text-center text-[var(--status-danger)]">Cuarto no encontrado</div>;
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <Link href={`/edificio/${apartment.building.id}`} className="text-[var(--accent-gold)] hover:underline mb-4 inline-block">
        ← Volver a {apartment.building.nombre}
      </Link>
      
      <div className="flex justify-between items-start mb-8">
        <div>
          <h1 className="text-2xl font-bold text-[var(--text-primary)] font-display">
            Cuarto {apartment.numero}
          </h1>
          <p className="text-[var(--text-muted)]">{apartment.building.nombre}</p>
        </div>
        <StatusBadge status={apartment.estado} type={getApartmentStatusType(apartment.estado)} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Main Info */}
        <div className="lg:col-span-2 space-y-8">
          {/* Apartment Details */}
          <div className="bg-[var(--bg-card)] rounded-lg border border-[var(--border-subtle)] p-6">
            <h2 className="text-lg font-semibold text-[var(--text-primary)] mb-4">Información</h2>
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div><span className="text-[var(--text-muted)]">Piso:</span> {apartment.piso || '-'}</div>
              <div><span className="text-[var(--text-muted)]">Habitaciones:</span> {apartment.habitaciones}</div>
              {apartment.notas && <div className="col-span-2"><span className="text-[var(--text-muted)]">Notas:</span> {apartment.notas}</div>}
            </div>
          </div>

          {/* Photos */}
          <div className="bg-[var(--bg-card)] rounded-lg border border-[var(--border-subtle)] p-6">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-lg font-semibold text-[var(--text-primary)]">Fotos ({apartment.images.length})</h2>
              <label className="px-4 py-2 text-sm bg-[var(--accent-primary)] text-[#0F1318] rounded-md hover:opacity-90 cursor-pointer font-semibold">
                {uploadingImage ? 'Subiendo...' : 'Subir Foto'}
                <input type="file" accept="image/*" onChange={handleUploadImage} className="hidden" disabled={uploadingImage} />
              </label>
            </div>
            {apartment.images.length === 0 ? (
              <p className="text-[var(--text-muted)] text-sm">Sin fotos</p>
            ) : (
              <div className="grid grid-cols-3 gap-4">
                {apartment.images.map((img) => (
                  <div key={img.id} className="relative aspect-square bg-[var(--bg-card-hover)] rounded-lg overflow-hidden">
                    <img
                      src={`/api/files/${img.id}/image`}
                      alt={img.descripcion || 'Foto'}
                      className="w-full h-full object-cover"
                    />
                    {img.descripcion && (
                      <div className="absolute bottom-0 left-0 right-0 bg-black/50 text-white text-xs p-1">
                        {img.descripcion}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Tenant History */}
          <div className="bg-[var(--bg-card)] rounded-lg border border-[var(--border-subtle)] p-6">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-lg font-semibold text-[var(--text-primary)]">Inquilinos ({apartment.tenants.length})</h2>
              <button
                onClick={() => setShowTenantModal(true)}
                className="px-4 py-2 text-sm bg-[var(--accent-primary)] text-[#0F1318] rounded-md hover:opacity-90 font-semibold"
              >
                + Inquilino
              </button>
            </div>
            {apartment.tenants.length === 0 ? (
              <p className="text-[var(--text-muted)] text-sm">Sin inquilinos activos</p>
            ) : (
              <div className="space-y-4">
                {apartment.tenants.map((tenant) => (
                  <div key={tenant.id} className="border-b border-[var(--border-subtle)] pb-4 last:border-0 last:pb-0">
                    <div className="flex justify-between items-start">
                      <div>
                        <Link href={`/edificio/inquilinos/${tenant.id}`} className="font-medium text-[var(--accent-gold)] hover:underline">
                          {tenant.nombre}
                        </Link>
                        <p className="text-sm text-[var(--text-muted)]">
                          ${tenant.montoRenta.toLocaleString()} | Ingreso: {new Date(tenant.fechaIngreso).toLocaleDateString('es-ES')}
                        </p>
                      </div>
                      <div className="flex gap-2">
                        <StatusBadge status={tenant.estado} type={tenant.estado === 'ACTIVO' ? 'success' : 'default'} />
                        <button
                          onClick={() => handleDeleteTenant(tenant.id)}
                          className="text-[var(--status-danger)] hover:opacity-80 text-sm font-medium"
                        >
                          Eliminar
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          {/* Rent Info */}
          <div className="bg-[var(--bg-card)] rounded-lg border border-[var(--border-subtle)] p-6">
            <h3 className="font-semibold text-[var(--text-primary)] mb-4">💰 Renta Mensual</h3>
            {apartment.tenants.filter(t => t.estado === 'ACTIVO').length === 0 ? (
              <p className="text-[var(--text-muted)] text-sm">Sin inquilinos activos</p>
            ) : (
              <div className="space-y-4">
                {apartment.tenants.filter(t => t.estado === 'ACTIVO').map((tenant) => {
                  const totalPaid = tenant.payments
                    .filter(p => p.estado === 'PAGADO')
                    .reduce((sum, p) => sum + p.monto, 0);
                  const balance = tenant.montoRenta - totalPaid;
                  
                  return (
                    <div key={tenant.id} className="border-b border-[var(--border-subtle)] last:border-0 pb-4 last:pb-0">
                      <div className="flex justify-between items-center mb-2">
                        <span className="text-sm text-[var(--text-secondary)]">{tenant.nombre}</span>
                        <StatusBadge status={tenant.estado} type={tenant.estado === 'ACTIVO' ? 'success' : 'default'} />
                      </div>
                      <div className="space-y-1 text-sm">
                        <div className="flex justify-between">
                          <span className="text-[var(--text-muted)]">Renta mensual:</span>
                          <span className="font-medium text-[var(--text-primary)] font-mono">
                            ${tenant.montoRenta.toLocaleString()}
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-[var(--text-muted)]">Total pagado:</span>
                          <span className="font-medium text-[var(--status-success)] font-mono">
                            ${totalPaid.toLocaleString()}
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-[var(--text-muted)]">Saldo:</span>
                          <span className={`font-bold font-mono ${balance > 0 ? 'text-[var(--status-danger)]' : 'text-[var(--status-success)]'}`}>
                            ${balance.toLocaleString()}
                          </span>
                        </div>
                      </div>
                      <Link 
                        href={`/edificio/inquilinos/${tenant.id}`}
                        className="block mt-2 text-center text-xs text-[var(--accent-gold)] hover:underline"
                      >
                        Ver detalles →
                      </Link>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Quick Stats */}
          <div className="bg-[var(--bg-card)] rounded-lg border border-[var(--border-subtle)] p-6">
            <h3 className="font-semibold text-[var(--text-primary)] mb-4">Resumen</h3>
            <div className="space-y-3 text-sm">
              <div className="flex justify-between">
                <span className="text-[var(--text-muted)]">Inquilinos activos</span>
                <span className="font-medium text-[var(--text-primary)]">{apartment.tenants.filter(t => t.estado === 'ACTIVO').length}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[var(--text-muted)]">Fotos</span>
                <span className="font-medium text-[var(--text-primary)]">{apartment.images.length}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[var(--text-muted)]">Renta total</span>
                <span className="font-medium text-[var(--text-primary)] font-mono">
                  ${apartment.tenants.filter(t => t.estado === 'ACTIVO').reduce((sum, t) => sum + t.montoRenta, 0).toLocaleString()}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Tenant Modal */}
      <Modal
        isOpen={showTenantModal}
        onClose={() => setShowTenantModal(false)}
        title="Nuevo Inquilino"
      >
        <Form
          fields={tenantFields.map(f => f.name === 'apartmentId' ? { ...f, type: 'text' as const } : f)}
          schema={TenantSchema}
          initialData={{ apartmentId: id } as Partial<TenantInput>}
          onSubmit={handleAddTenant}
          onCancel={() => setShowTenantModal(false)}
        />
      </Modal>
    </div>
  );
}
