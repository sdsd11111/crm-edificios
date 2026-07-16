'use client';

import { useEffect, useState, use } from 'react';
import Link from 'next/link';
import { StatusBadge, getApartmentStatusType } from '@/components/ui/StatusBadge';
import { Modal } from '@/components/ui/Modal';
import { Form } from '@/components/ui/Form';
import { ApartmentSchema, type ApartmentInput } from '@/lib/validations';

interface Building {
  id: string;
  nombre: string;
  direccion: string | null;
  notas: string | null;
}

interface Apartment {
  id: string;
  numero: string;
  piso: number | null;
  habitaciones: number;
  estado: string;
  notas: string | null;
  building: { id: string; nombre: string };
  tenants: Array<{ 
    id: string; 
    nombre: string;
    telefono: string | null;
    email: string | null;
    montoRenta: number;
    fechaIngreso: string;
    estado: string;
    payments: Array<{
      id: string;
      monto: number;
      fecha: string;
      tipo: string;
      mesCorresponde: string | null;
    }>;
  }>;
  _count: { images: number };
}

interface BuildingDetailProps {
  params: Promise<{ id: string }>;
}

export default function BuildingDetailPage({ params }: BuildingDetailProps) {
  const { id } = use(params);
  const [building, setBuilding] = useState<Building | null>(null);
  const [apartments, setApartments] = useState<Apartment[]>([]);
  const [loading, setLoading] = useState(true);
  const [showApartmentModal, setShowApartmentModal] = useState(false);
  const [editingApartment, setEditingApartment] = useState<Apartment | null>(null);

  const loadData = async () => {
    try {
      const buildingRes = await fetch(`/api/buildings/${id}`);
      const buildingData = await buildingRes.json();
      
      setBuilding(buildingData);
      setApartments(buildingData.apartments || []);
    } catch (error) {
      console.error('Error loading data:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [id]);

  const handleCreateApartment = async (data: ApartmentInput) => {
    const payload = { ...data, buildingId: id };
    const method = editingApartment ? 'PATCH' : 'POST';
    const url = editingApartment ? `/api/apartments/${editingApartment.id}` : '/api/apartments';
    
    await fetch(url, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    
    setShowApartmentModal(false);
    setEditingApartment(null);
    loadData();
  };

  const handleDeleteApartment = async (apt: Apartment) => {
    if (!confirm(`¿Eliminar cuarto ${apt.numero}?`)) return;
    await fetch(`/api/apartments/${apt.id}`, { method: 'DELETE' });
    loadData();
  };

  const apartmentFields = [
    { name: 'numero', label: 'Número/Nombre del Cuarto', type: 'text' as const, required: true },
    { name: 'piso', label: 'Piso', type: 'number' as const },
    { name: 'habitaciones', label: 'Habitaciones', type: 'number' as const },
    { name: 'estado', label: 'Estado', type: 'select' as const, options: [
      { value: 'DISPONIBLE', label: 'Disponible' },
      { value: 'OCUPADO', label: 'Ocupado' },
      { value: 'MANTENIMIENTO', label: 'Mantenimiento' },
    ]},
    { name: 'notas', label: 'Notas', type: 'textarea' as const },
  ];

  if (loading) {
    return <div className="flex justify-center p-8 text-[var(--text-muted)]">Cargando...</div>;
  }

  if (!building) {
    return <div className="p-8 text-center text-[var(--status-danger)]">Edificio no encontrado</div>;
  }

  const occupiedCount = apartments.filter(a => a.estado === 'OCUPADO').length;
  const availableCount = apartments.filter(a => a.estado === 'DISPONIBLE').length;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <Link href="/edificio" className="text-[var(--accent-gold)] hover:underline mb-4 inline-block">← Volver a Edificios</Link>
      
      <div className="flex justify-between items-start mb-8">
        <div>
          <h1 className="text-2xl font-bold text-[var(--text-primary)] font-display">{building.nombre}</h1>
          {building.direccion && <p className="text-[var(--text-muted)]">{building.direccion}</p>}
        </div>
        <button
          onClick={() => { setEditingApartment(null); setShowApartmentModal(true); }}
          className="px-4 py-2 text-sm bg-[var(--accent-primary)] text-[#0F1318] rounded-md hover:opacity-90 font-semibold"
        >
          + Cuarto
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-4 mb-8">
        <div className="bg-[var(--bg-card)] border border-[var(--border-subtle)] rounded-lg p-4 text-center">
          <div className="text-2xl font-bold text-[var(--text-primary)] font-display">{apartments.length}</div>
          <div className="text-sm text-[var(--text-muted)]">Total Cuartos</div>
        </div>
        <div className="bg-[var(--status-success)]/10 border border-[var(--status-success)]/30 rounded-lg p-4 text-center">
          <div className="text-2xl font-bold text-[var(--status-success)]">{occupiedCount}</div>
          <div className="text-sm text-[var(--status-success)]">Ocupados</div>
        </div>
        <div className="bg-[var(--status-warning)]/10 border border-[var(--status-warning)]/30 rounded-lg p-4 text-center">
          <div className="text-2xl font-bold text-[var(--status-warning)]">{availableCount}</div>
          <div className="text-sm text-[var(--status-warning)]">Disponibles</div>
        </div>
      </div>

      {/* Apartments List */}
      {apartments.length === 0 ? (
        <div className="text-center py-12 bg-[var(--bg-card)] rounded-lg border border-[var(--border-subtle)]">
          <p className="text-[var(--text-muted)] mb-4">No hay cuartos en este edificio</p>
          <button
            onClick={() => setShowApartmentModal(true)}
            className="px-4 py-2 text-sm bg-[var(--accent-primary)] text-[#0F1318] rounded-md hover:opacity-90 font-semibold"
          >
            Agregar primer cuarto
          </button>
        </div>
      ) : (
        <div className="bg-[var(--bg-card)] rounded-lg border border-[var(--border-subtle)] overflow-hidden">
          <table className="min-w-full">
            <thead className="bg-[var(--bg-elevated)]">
              <tr>
                <th className="px-4 py-3 text-left text-xs font-medium text-[var(--text-secondary)] uppercase">Cuarto</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-[var(--text-secondary)] uppercase">Piso</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-[var(--text-secondary)] uppercase">Hab.</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-[var(--text-secondary)] uppercase">Estado</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-[var(--text-secondary)] uppercase">Inquilinos</th>
                <th className="px-4 py-3 text-right text-xs font-medium text-[var(--text-secondary)] uppercase">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)]">
              {apartments.map((apt) => (
                <tr key={apt.id} className="hover:bg-[var(--bg-card-hover)]">
                  <td className="px-4 py-3">
                    <Link href={`/edificio/cuarto/${apt.id}`} className="font-medium text-[var(--accent-gold)] hover:underline">
                      {apt.numero}
                    </Link>
                  </td>
                  <td className="px-4 py-3 text-sm text-[var(--text-muted)]">{apt.piso || '-'}</td>
                  <td className="px-4 py-3 text-sm text-[var(--text-muted)]">{apt.habitaciones}</td>
                  <td className="px-4 py-3">
                    <StatusBadge status={apt.estado} type={getApartmentStatusType(apt.estado)} />
                  </td>
                  <td className="px-4 py-3 text-sm">
                    {apt.estado === 'OCUPADO' && apt.tenants.length > 0 ? (
                      <div className="space-y-2">
                        {apt.tenants.map(t => (
                          <div key={t.id} className="border-b border-[var(--border-subtle)] last:border-0 pb-2 last:pb-0">
                            <Link href={`/edificio/inquilinos/${t.id}`} className="font-medium text-[var(--accent-gold)] hover:underline">
                              {t.nombre}
                            </Link>
                            <div className="text-xs text-[var(--text-muted)] space-y-0.5 mt-1">
                              <div>📞 {t.telefono || 'Sin tel'} | 📧 {t.email || 'Sin email'}</div>
                              <div>📅 Desde: {new Date(t.fechaIngreso).toLocaleDateString('es-ES')}</div>
                              <div>💰 Renta: ${t.montoRenta.toLocaleString()}/mes</div>
                              {t.payments.length > 0 && (
                                <div className="mt-1 pt-1 border-t border-[var(--border-subtle)]">
                                  <span className="font-medium text-[var(--status-success)]">Abonos recientes:</span>
                                  {t.payments.map(p => (
                                    <div key={p.id} className="text-[var(--status-success)]">
                                      +${p.monto.toLocaleString()} - {new Date(p.fecha).toLocaleDateString('es-ES')}
                                      {p.mesCorresponde && <span className="text-[var(--text-muted)]"> ({p.mesCorresponde})</span>}
                                    </div>
                                  ))}
                                </div>
                              )}
                              {t.payments.length === 0 && (
                                <div className="text-[var(--status-danger)] mt-1">⚠️ Sin abonos registrados</div>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : apt.estado === 'OCUPADO' ? (
                      <span className="text-[var(--status-warning)] text-xs">Sin inquilino registrado</span>
                    ) : (
                      <span className="text-[var(--text-muted)]">-</span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="flex justify-end gap-2">
                      <button
                        onClick={() => { setEditingApartment(apt); setShowApartmentModal(true); }}
                        className="text-[var(--accent-gold)] hover:opacity-80 text-sm font-medium"
                      >
                        Editar
                      </button>
                      <button
                        onClick={() => handleDeleteApartment(apt)}
                        className="text-[var(--status-danger)] hover:opacity-80 text-sm font-medium"
                      >
                        Eliminar
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Apartment Modal */}
      <Modal
        isOpen={showApartmentModal}
        onClose={() => { setShowApartmentModal(false); setEditingApartment(null); }}
        title={editingApartment ? 'Editar Cuarto' : 'Nuevo Cuarto'}
      >
        <Form
          fields={apartmentFields}
          schema={ApartmentSchema}
          initialData={editingApartment ? {
            id: editingApartment.id,
            numero: editingApartment.numero,
            piso: editingApartment.piso ?? undefined,
            habitaciones: editingApartment.habitaciones,
            estado: editingApartment.estado as 'DISPONIBLE' | 'OCUPADO' | 'MANTENIMIENTO',
            notas: editingApartment.notas ?? undefined,
          } : undefined}
          onSubmit={handleCreateApartment}
          onCancel={() => { setShowApartmentModal(false); setEditingApartment(null); }}
        />
      </Modal>
    </div>
  );
}
