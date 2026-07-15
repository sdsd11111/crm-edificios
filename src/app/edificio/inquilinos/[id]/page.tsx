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

  useEffect(() => {
    loadTenant();
  }, [id]);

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

  const paymentFields = [
    { name: 'monto', label: 'Monto', type: 'number' as const, required: true },
    { name: 'fecha', label: 'Fecha', type: 'date' as const, required: true },
    { name: 'mesCorrespondiente', label: 'Mes (ej. 2024-01)', type: 'text' as const, required: true },
    { name: 'estado', label: 'Estado', type: 'select' as const, options: [
      { value: 'PAGADO', label: 'Pagado' },
      { value: 'PENDIENTE', label: 'Pendiente' },
    ], required: true },
    { name: 'notas', label: 'Notas', type: 'textarea' as const },
  ];

  if (loading) {
    return <div className="flex justify-center p-8">Cargando...</div>;
  }

  if (!tenant) {
    return <div className="p-8 text-center text-red-500">Inquilino no encontrado</div>;
  }

  const paidPayments = tenant.payments.filter(p => p.estado === 'PAGADO');
  const pendingPayments = tenant.payments.filter(p => p.estado === 'PENDIENTE');
  const totalPaid = paidPayments.reduce((sum, p) => sum + p.monto, 0);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <Link href={`/edificio/${tenant.apartment.building.id}`} className="text-blue-600 hover:underline mb-4 inline-block">
        ← Volver al Edificio
      </Link>
      
      <div className="flex justify-between items-start mb-8">
        <div>
          <h1 className="text-2xl font-bold text-zinc-900 dark:text-zinc-100">{tenant.nombre}</h1>
          <p className="text-zinc-500">
            Depto {tenant.apartment.numero} - {tenant.apartment.building.nombre}
          </p>
        </div>
        <StatusBadge status={tenant.estado} type={tenant.estado === 'ACTIVO' ? 'success' : 'default'} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Main Info */}
        <div className="lg:col-span-2 space-y-8">
          {/* Contact Info */}
          <div className="bg-white dark:bg-zinc-900 rounded-lg shadow p-6">
            <h2 className="text-lg font-semibold mb-4">Información de Contacto</h2>
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div><span className="text-zinc-500">Teléfono:</span> {tenant.telefono || '-'}</div>
              <div><span className="text-zinc-500">Email:</span> {tenant.email || '-'}</div>
              <div><span className="text-zinc-500">Documento:</span> {tenant.documentoId || '-'}</div>
              <div><span className="text-zinc-500">Renta:</span> ${tenant.montoRenta.toLocaleString()}</div>
              <div><span className="text-zinc-500">Ingreso:</span> {new Date(tenant.fechaIngreso).toLocaleDateString('es-ES')}</div>
              {tenant.fechaSalida && <div><span className="text-zinc-500">Salida:</span> {new Date(tenant.fechaSalida).toLocaleDateString('es-ES')}</div>}
            </div>
            {tenant.notas && <p className="mt-4 text-sm text-zinc-500">{tenant.notas}</p>}
          </div>

          {/* Payments */}
          <div className="bg-white dark:bg-zinc-900 rounded-lg shadow p-6">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-lg font-semibold">Pagos</h2>
              <button
                onClick={() => setShowPaymentModal(true)}
                className="px-4 py-2 text-sm bg-blue-600 text-white rounded-md hover:bg-blue-700"
              >
                + Pago
              </button>
            </div>
            
            {tenant.payments.length === 0 ? (
              <p className="text-zinc-500 text-sm">Sin pagos registrados</p>
            ) : (
              <div className="space-y-3">
                {tenant.payments.map((payment) => (
                  <div key={payment.id} className="flex justify-between items-center py-2 border-b border-zinc-100 dark:border-zinc-700 last:border-0">
                    <div>
                      <span className="font-medium">${payment.monto.toLocaleString()}</span>
                      <span className="text-zinc-500 ml-2 text-sm">{payment.mesCorrespondiente}</span>
                      <span className="text-zinc-400 ml-2 text-xs">{new Date(payment.fecha).toLocaleDateString('es-ES')}</span>
                    </div>
                    <StatusBadge status={payment.estado} type={getPaymentStatusType(payment.estado)} />
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Documents */}
          <div className="bg-white dark:bg-zinc-900 rounded-lg shadow p-6">
            <h2 className="text-lg font-semibold mb-4">Documentos ({tenant.documents.length})</h2>
            {tenant.documents.length === 0 ? (
              <p className="text-zinc-500 text-sm">Sin documentos</p>
            ) : (
              <div className="space-y-2">
                {tenant.documents.map((doc) => (
                  <a
                    key={doc.id}
                    href={`/api/files/${doc.id}/document`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center justify-between p-3 bg-zinc-50 dark:bg-zinc-800 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-700"
                  >
                    <div>
                      <span className="font-medium text-sm">{doc.nombreFile}</span>
                      <span className="text-zinc-500 ml-2 text-xs">{doc.tipo}</span>
                    </div>
                    <span className="text-blue-600 text-sm">Ver</span>
                  </a>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          {/* Quick Stats */}
          <div className="bg-white dark:bg-zinc-900 rounded-lg shadow p-6">
            <h3 className="font-semibold mb-4">Resumen Financiero</h3>
            <div className="space-y-3 text-sm">
              <div className="flex justify-between">
                <span className="text-zinc-500">Total pagado</span>
                <span className="font-medium text-green-600">${totalPaid.toLocaleString()}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-zinc-500">Pagos realizados</span>
                <span className="font-medium">{paidPayments.length}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-zinc-500">Pagos pendientes</span>
                <span className="font-medium text-yellow-600">{pendingPayments.length}</span>
              </div>
            </div>
          </div>

          {/* Upload Documents */}
          <div className="bg-white dark:bg-zinc-900 rounded-lg shadow p-6">
            <h3 className="font-semibold mb-4">Subir Documento</h3>
            {uploadError && (
              <div className="mb-4 p-3 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg text-red-600 text-sm">
                {uploadError}
              </div>
            )}
            {uploadSuccess && (
              <div className="mb-4 p-3 bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-lg text-green-600 text-sm">
                {uploadSuccess}
              </div>
            )}
            <div className="space-y-3">
              <label className="block">
                <span className="text-sm text-zinc-600 dark:text-zinc-400">Contrato</span>
                <input type="file" accept=".pdf" onChange={(e) => handleUploadDocument(e, 'CONTRATO')} className="mt-1 block w-full text-sm" />
              </label>
              <label className="block">
                <span className="text-sm text-zinc-600 dark:text-zinc-400">Identificación</span>
                <input type="file" accept=".pdf,.jpg,.jpeg,.png" onChange={(e) => handleUploadDocument(e, 'IDENTIFICACION')} className="mt-1 block w-full text-sm" />
              </label>
              <label className="block">
                <span className="text-sm text-zinc-600 dark:text-zinc-400">Otro</span>
                <input type="file" onChange={(e) => handleUploadDocument(e, 'OTRO')} className="mt-1 block w-full text-sm" />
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
