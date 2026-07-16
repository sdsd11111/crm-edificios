'use client';

import { useEffect, useState, use } from 'react';
import Link from 'next/link';
import { StatusBadge, getPaymentStatusType } from '@/components/ui/StatusBadge';
import { Modal } from '@/components/ui/Modal';
import { Form } from '@/components/ui/Form';
import { PaymentSchema, type PaymentInput } from '@/lib/validations';

interface Payment {
  id: string;
  monto: number;
  fecha: string;
  mesCorrespondiente: string;
  estado: string;
  notas: string | null;
}

interface LeaseDocument {
  id: string;
  tipo: string;
  nombreFile: string;
  fechaSubida: string;
}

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
  documentoId: string | null;
  fechaIngreso: string;
  fechaSalida: string | null;
  montoRenta: number;
  estado: string;
  notas: string | null;
  apartment: {
    id: string;
    numero: string;
    building: { id: string; nombre: string };
  };
  documents: LeaseDocument[];
  payments: Payment[];
}

export default function TenantDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const [tenant, setTenant] = useState<Tenant | null>(null);
  const [loading, setLoading] = useState(true);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [uploadSuccess, setUploadSuccess] = useState<string | null>(null);
  const [apartmentImages, setApartmentImages] = useState<ApartmentImage[]>([]);
  const [uploadingImage, setUploadingImage] = useState(false);

  const loadTenant = async () => {
    try {
      const res = await fetch(`/api/tenants/${id}`);
      const data = await res.json();
      setTenant(data);
    } catch (error) {
      console.error('Error loading tenant:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadApartmentImages = async (apartmentId: string) => {
    try {
      const res = await fetch(`/api/apartments/${apartmentId}/images`);
      const data = await res.json();
      setApartmentImages(data);
    } catch (error) {
      console.error('Error loading apartment images:', error);
    }
  };

  useEffect(() => {
    loadTenant();
  }, [id]);

  useEffect(() => {
    if (tenant?.apartment?.id) {
      loadApartmentImages(tenant.apartment.id);
    }
  }, [tenant?.apartment?.id]);

  const handleAddPayment = async (data: PaymentInput) => {
    await fetch(`/api/tenants/${id}/payments`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    setShowPaymentModal(false);
    loadTenant();
  };

  const handleUploadDocument = async (e: React.ChangeEvent<HTMLInputElement>, tipo: string) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadError(null);
    setUploadSuccess(null);

    const formData = new FormData();
    formData.append('file', file);
    formData.append('tipo', tipo);

    try {
      const res = await fetch(`/api/tenants/${id}/documents`, {
        method: 'POST',
        body: formData,
      });
      
      if (!res.ok) {
        const errorData = await res.json();
        throw new Error(errorData.error || 'Error al subir documento');
      }
      
      setUploadSuccess('Documento subido correctamente');
      loadTenant();
    } catch (error) {
      console.error('Error uploading document:', error);
      setUploadError(error instanceof Error ? error.message : 'Error al subir documento');
    }
  };

  const handleUploadApartmentImage = async (e: React.ChangeEvent<HTMLInputElement>, tipo: 'ENTRADA' | 'SALIDA') => {
    const file = e.target.files?.[0];
    if (!file || !tenant?.apartment?.id) return;

    setUploadingImage(true);
    try {
      const formData = new FormData();
      formData.append('file', file);
      const descripcion = tipo === 'ENTRADA' 
        ? `Entrada - ${tenant.nombre} - ${new Date(tenant.fechaIngreso).toLocaleDateString('es-ES')}`
        : `Salida - ${tenant.nombre} - ${new Date().toLocaleDateString('es-ES')}`;
      formData.append('descripcion', descripcion);

      const res = await fetch(`/api/apartments/${tenant.apartment.id}/images`, {
        method: 'POST',
        body: formData,
      });

      if (!res.ok) {
        throw new Error('Error al subir imagen');
      }

      loadApartmentImages(tenant.apartment.id);
    } catch (error) {
      console.error('Error uploading apartment image:', error);
      setUploadError('Error al subir imagen del cuarto');
    } finally {
      setUploadingImage(false);
    }
  };

  const paymentFields = [
    { name: 'monto', label: 'Monto', type: 'number' as const, required: true },
    { name: 'fecha', label: 'Fecha', type: 'date' as const, required: true },
    { name: 'mesCorrespondiente', label: 'Mes', type: 'select' as const, required: true, options: [
      { value: '2026-01', label: 'Enero 2026' },
      { value: '2026-02', label: 'Febrero 2026' },
      { value: '2026-03', label: 'Marzo 2026' },
      { value: '2026-04', label: 'Abril 2026' },
      { value: '2026-05', label: 'Mayo 2026' },
      { value: '2026-06', label: 'Junio 2026' },
      { value: '2026-07', label: 'Julio 2026' },
      { value: '2026-08', label: 'Agosto 2026' },
      { value: '2026-09', label: 'Septiembre 2026' },
      { value: '2026-10', label: 'Octubre 2026' },
      { value: '2026-11', label: 'Noviembre 2026' },
      { value: '2026-12', label: 'Diciembre 2026' },
      { value: '2025-01', label: 'Enero 2025' },
      { value: '2025-02', label: 'Febrero 2025' },
      { value: '2025-03', label: 'Marzo 2025' },
      { value: '2025-04', label: 'Abril 2025' },
      { value: '2025-05', label: 'Mayo 2025' },
      { value: '2025-06', label: 'Junio 2025' },
      { value: '2025-07', label: 'Julio 2025' },
      { value: '2025-08', label: 'Agosto 2025' },
      { value: '2025-09', label: 'Septiembre 2025' },
      { value: '2025-10', label: 'Octubre 2025' },
      { value: '2025-11', label: 'Noviembre 2025' },
      { value: '2025-12', label: 'Diciembre 2025' },
    ]},
    { name: 'estado', label: 'Estado', type: 'select' as const, options: [
      { value: 'PAGADO', label: 'Pagado' },
      { value: 'PENDIENTE', label: 'Pendiente' },
    ], required: true },
    { name: 'notas', label: 'Notas', type: 'textarea' as const },
  ];

  if (loading) {
    return <div className="flex justify-center p-8 text-[var(--text-muted)]">Cargando...</div>;
  }

  if (!tenant) {
    return <div className="p-8 text-center text-[var(--status-danger)]">Inquilino no encontrado</div>;
  }

  const paidPayments = tenant.payments.filter(p => p.estado === 'PAGADO');
  const pendingPayments = tenant.payments.filter(p => p.estado === 'PENDIENTE');
  const totalPaid = paidPayments.reduce((sum, p) => sum + p.monto, 0);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <Link href={`/edificio/${tenant.apartment.building.id}`} className="text-[var(--accent-gold)] hover:underline mb-4 inline-block">
        ← Volver al Edificio
      </Link>
      
      <div className="flex justify-between items-start mb-8">
        <div>
          <h1 className="text-2xl font-bold text-[var(--text-primary)] font-display">{tenant.nombre}</h1>
          <p className="text-[var(--text-muted)]">
            Depto {tenant.apartment.numero} - {tenant.apartment.building.nombre}
          </p>
        </div>
        <StatusBadge status={tenant.estado} type={tenant.estado === 'ACTIVO' ? 'success' : 'default'} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Main Info */}
        <div className="lg:col-span-2 space-y-8">
          {/* Contact Info */}
          <div className="bg-[var(--bg-card)] rounded-lg border border-[var(--border-subtle)] p-6">
            <h2 className="text-lg font-semibold text-[var(--text-primary)] mb-4">Información de Contacto</h2>
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div><span className="text-[var(--text-muted)]">Teléfono:</span> {tenant.telefono || '-'}</div>
              <div><span className="text-[var(--text-muted)]">Email:</span> {tenant.email || '-'}</div>
              <div><span className="text-[var(--text-muted)]">Documento:</span> {tenant.documentoId || '-'}</div>
              <div><span className="text-[var(--text-muted)]">Renta:</span> ${tenant.montoRenta.toLocaleString()}</div>
              <div><span className="text-[var(--text-muted)]">Ingreso:</span> {new Date(tenant.fechaIngreso).toLocaleDateString('es-ES')}</div>
              {tenant.fechaSalida && <div><span className="text-[var(--text-muted)]">Salida:</span> {new Date(tenant.fechaSalida).toLocaleDateString('es-ES')}</div>}
            </div>
            {tenant.notas && <p className="mt-4 text-sm text-[var(--text-muted)]">{tenant.notas}</p>}
          </div>

          {/* Payments */}
          <div className="bg-[var(--bg-card)] rounded-lg border border-[var(--border-subtle)] p-6">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-lg font-semibold text-[var(--text-primary)]">Pagos</h2>
              <button
                onClick={() => setShowPaymentModal(true)}
                className="px-4 py-2 text-sm bg-[var(--accent-primary)] text-[#0F1318] rounded-md hover:opacity-90 font-semibold"
              >
                + Pago
              </button>
            </div>
            
            {tenant.payments.length === 0 ? (
              <p className="text-[var(--text-muted)] text-sm">Sin pagos registrados</p>
            ) : (
              <div className="space-y-3">
                {tenant.payments.map((payment) => (
                  <div key={payment.id} className="flex justify-between items-center py-2 border-b border-[var(--border-subtle)] last:border-0">
                    <div>
                      <span className="font-medium text-[var(--text-primary)]">${payment.monto.toLocaleString()}</span>
                      <span className="text-[var(--text-muted)] ml-2 text-sm">{payment.mesCorrespondiente}</span>
                      <span className="text-[var(--text-muted)] ml-2 text-xs">{new Date(payment.fecha).toLocaleDateString('es-ES')}</span>
                    </div>
                    <StatusBadge status={payment.estado} type={getPaymentStatusType(payment.estado)} />
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Documents */}
          <div className="bg-[var(--bg-card)] rounded-lg border border-[var(--border-subtle)] p-6">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-lg font-semibold text-[var(--text-primary)]">Documentos ({tenant.documents.length})</h2>
            </div>
            
            {/* Upload buttons */}
            <div className="grid grid-cols-3 gap-2 mb-4">
              <label className="flex flex-col items-center gap-1 p-3 bg-[var(--bg-elevated)] rounded-lg border border-[var(--border-subtle)] hover:border-[var(--accent-gold)] cursor-pointer transition-colors">
                <span className="text-lg">📄</span>
                <span className="text-xs text-[var(--text-secondary)]">Contrato</span>
                <input
                  type="file"
                  accept=".pdf"
                  onChange={(e) => handleUploadDocument(e, 'CONTRATO')}
                  className="hidden"
                />
              </label>
              <label className="flex flex-col items-center gap-1 p-3 bg-[var(--bg-elevated)] rounded-lg border border-[var(--border-subtle)] hover:border-[var(--accent-gold)] cursor-pointer transition-colors">
                <span className="text-lg">🪪</span>
                <span className="text-xs text-[var(--text-secondary)]">Identificación</span>
                <input
                  type="file"
                  accept=".pdf,.jpg,.jpeg,.png"
                  onChange={(e) => handleUploadDocument(e, 'IDENTIFICACION')}
                  className="hidden"
                />
              </label>
              <label className="flex flex-col items-center gap-1 p-3 bg-[var(--bg-elevated)] rounded-lg border border-[var(--border-subtle)] hover:border-[var(--accent-gold)] cursor-pointer transition-colors">
                <span className="text-lg">📎</span>
                <span className="text-xs text-[var(--text-secondary)]">Otro</span>
                <input
                  type="file"
                  onChange={(e) => handleUploadDocument(e, 'OTRO')}
                  className="hidden"
                />
              </label>
            </div>
            
            {/* Error/Success messages */}
            {uploadError && (
              <div className="mb-4 p-3 bg-[var(--status-danger)]/10 border border-[var(--status-danger)]/30 rounded-lg text-[var(--status-danger)] text-sm">
                {uploadError}
              </div>
            )}
            {uploadSuccess && (
              <div className="mb-4 p-3 bg-[var(--status-success)]/10 border border-[var(--status-success)]/30 rounded-lg text-[var(--status-success)] text-sm">
                {uploadSuccess}
              </div>
            )}
            
            {/* Document list */}
            {tenant.documents.length === 0 ? (
              <p className="text-[var(--text-muted)] text-sm text-center py-4">Sin documentos</p>
            ) : (
              <div className="space-y-2">
                {tenant.documents.map((doc) => (
                  <a
                    key={doc.id}
                    href={`/api/files/${doc.id}/document`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center justify-between p-3 bg-[var(--bg-card-hover)] rounded-lg hover:opacity-80"
                  >
                    <div className="flex items-center gap-2">
                      <span className="text-lg">
                        {doc.tipo === 'CONTRATO' ? '📄' : doc.tipo === 'IDENTIFICACION' ? '🪪' : '📎'}
                      </span>
                      <div>
                        <span className="font-medium text-sm text-[var(--text-primary)]">{doc.nombreFile}</span>
                        <span className="text-[var(--text-muted)] ml-2 text-xs">{doc.tipo}</span>
                      </div>
                    </div>
                    <span className="text-[var(--accent-gold)] text-sm">Ver</span>
                  </a>
                ))}
              </div>
            )}
          </div>

          {/* Apartment Photos - Entry/Exit */}
          <div className="bg-[var(--bg-card)] rounded-lg border border-[var(--border-subtle)] p-6">
            <h2 className="text-lg font-semibold text-[var(--text-primary)] mb-4">📷 Fotos del Cuarto</h2>
            
            {/* Entry Photos */}
            <div className="mb-6">
              <h3 className="text-sm font-medium text-[var(--status-success)] mb-2">📥 Fotos de Entrada</h3>
              <div className="grid grid-cols-4 gap-2 mb-3">
                {apartmentImages
                  .filter(img => img.descripcion?.startsWith('Entrada'))
                  .map((img) => (
                    <div key={img.id} className="relative aspect-square bg-[var(--bg-card-hover)] rounded-lg overflow-hidden">
                      <img
                        src={`/api/files/${img.id}/image`}
                        alt={img.descripcion || 'Foto entrada'}
                        className="w-full h-full object-cover"
                      />
                    </div>
                  ))}
              </div>
              <label className="inline-flex items-center gap-2 px-3 py-1.5 text-sm bg-[var(--status-success)]/20 text-[var(--status-success)] rounded-md hover:bg-[var(--status-success)]/30 cursor-pointer">
                {uploadingImage ? 'Subiendo...' : '+ Agregar Foto Entrada'}
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => handleUploadApartmentImage(e, 'ENTRADA')}
                  className="hidden"
                  disabled={uploadingImage}
                />
              </label>
            </div>

            {/* Exit Photos - only for inactive tenants */}
            <div>
              <h3 className="text-sm font-medium text-[var(--status-danger)] mb-2">📤 Fotos de Salida</h3>
              <div className="grid grid-cols-4 gap-2 mb-3">
                {apartmentImages
                  .filter(img => img.descripcion?.startsWith('Salida'))
                  .map((img) => (
                    <div key={img.id} className="relative aspect-square bg-[var(--bg-card-hover)] rounded-lg overflow-hidden">
                      <img
                        src={`/api/files/${img.id}/image`}
                        alt={img.descripcion || 'Foto salida'}
                        className="w-full h-full object-cover"
                      />
                    </div>
                  ))}
              </div>
              {tenant.estado === 'INACTIVO' ? (
                <label className="inline-flex items-center gap-2 px-3 py-1.5 text-sm bg-[var(--status-danger)]/20 text-[var(--status-danger)] rounded-md hover:bg-[var(--status-danger)]/30 cursor-pointer">
                  {uploadingImage ? 'Subiendo...' : '+ Agregar Foto Salida'}
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => handleUploadApartmentImage(e, 'SALIDA')}
                    className="hidden"
                    disabled={uploadingImage}
                  />
                </label>
              ) : (
                <p className="text-xs text-[var(--text-muted)]">Las fotos de salida estarán disponibles cuando el inquilino esté inactivo</p>
              )}
            </div>
          </div>
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          {/* Quick Stats */}
          <div className="bg-[var(--bg-card)] rounded-lg border border-[var(--border-subtle)] p-6">
            <h3 className="font-semibold text-[var(--text-primary)] mb-4">Resumen Financiero</h3>
            <div className="space-y-3 text-sm">
              <div className="flex justify-between">
                <span className="text-[var(--text-muted)]">Total pagado</span>
                <span className="font-medium text-[var(--status-success)]">${totalPaid.toLocaleString()}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[var(--text-muted)]">Pagos realizados</span>
                <span className="font-medium text-[var(--text-primary)]">{paidPayments.length}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[var(--text-muted)]">Pagos pendientes</span>
                <span className="font-medium text-[var(--status-warning)]">{pendingPayments.length}</span>
              </div>
            </div>
          </div>

          {/* Upload Documents */}
          <div className="bg-[var(--bg-card)] rounded-lg border border-[var(--border-subtle)] p-6">
            <h3 className="font-semibold text-[var(--text-primary)] mb-4">Subir Documento</h3>
            {uploadError && (
              <div className="mb-4 p-3 bg-[var(--status-danger)]/10 border border-[var(--status-danger)]/30 rounded-lg text-[var(--status-danger)] text-sm">
                {uploadError}
              </div>
            )}
            {uploadSuccess && (
              <div className="mb-4 p-3 bg-[var(--status-success)]/10 border border-[var(--status-success)]/30 rounded-lg text-[var(--status-success)] text-sm">
                {uploadSuccess}
              </div>
            )}
            <div className="space-y-3">
              <label className="block">
                <span className="text-sm text-[var(--text-secondary)]">Contrato</span>
                <input type="file" accept=".pdf" onChange={(e) => handleUploadDocument(e, 'CONTRATO')} className="mt-1 block w-full text-sm text-[var(--text-primary)]" />
              </label>
              <label className="block">
                <span className="text-sm text-[var(--text-secondary)]">Identificación</span>
                <input type="file" accept=".pdf,.jpg,.jpeg,.png" onChange={(e) => handleUploadDocument(e, 'IDENTIFICACION')} className="mt-1 block w-full text-sm text-[var(--text-primary)]" />
              </label>
              <label className="block">
                <span className="text-sm text-[var(--text-secondary)]">Otro</span>
                <input type="file" onChange={(e) => handleUploadDocument(e, 'OTRO')} className="mt-1 block w-full text-sm text-[var(--text-primary)]" />
              </label>
            </div>
          </div>
        </div>
      </div>

      {/* Payment Modal */}
      <Modal
        isOpen={showPaymentModal}
        onClose={() => setShowPaymentModal(false)}
        title="Registrar Pago"
      >
        <Form
          fields={paymentFields}
          schema={PaymentSchema}
          initialData={{ tenantId: id } as Partial<PaymentInput>}
          onSubmit={handleAddPayment}
          onCancel={() => setShowPaymentModal(false)}
        />
      </Modal>
    </div>
  );
}
