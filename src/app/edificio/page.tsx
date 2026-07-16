'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { DataTable } from '@/components/ui/DataTable';
import { Modal } from '@/components/ui/Modal';
import { Form } from '@/components/ui/Form';
import { BuildingSchema, type BuildingInput } from '@/lib/validations';

interface Building {
  id: string;
  nombre: string;
  direccion: string | null;
  notas: string | null;
  _count: { apartments: number };
}

export default function EdificioPage() {
  const [buildings, setBuildings] = useState<Building[]>([]);
  const [loading, setLoading] = useState(true);
  const [showBuildingModal, setShowBuildingModal] = useState(false);
  const [editingBuilding, setEditingBuilding] = useState<Building | null>(null);

  const loadBuildings = async () => {
    try {
      const res = await fetch('/api/buildings');
      const data = await res.json();
      setBuildings(data);
    } catch (error) {
      console.error('Error loading buildings:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadBuildings();
  }, []);

  const handleCreateBuilding = async (data: BuildingInput) => {
    const method = editingBuilding ? 'PATCH' : 'POST';
    const url = editingBuilding ? `/api/buildings/${editingBuilding.id}` : '/api/buildings';
    
    await fetch(url, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    
    setShowBuildingModal(false);
    setEditingBuilding(null);
    loadBuildings();
  };

  const handleDeleteBuilding = async (building: Building) => {
    if (!confirm(`¿Eliminar ${building.nombre} y todos sus cuartos?`)) return;
    await fetch(`/api/buildings/${building.id}`, { method: 'DELETE' });
    loadBuildings();
  };

  const buildingFields = [
    { name: 'nombre', label: 'Nombre del Edificio', type: 'text' as const, required: true },
    { name: 'direccion', label: 'Dirección', type: 'text' as const },
    { name: 'notas', label: 'Notas', type: 'textarea' as const },
  ];

  if (loading) {
    return <div className="flex justify-center p-8 text-[var(--text-muted)]">Cargando...</div>;
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="flex justify-between items-center mb-8">
        <h1 className="text-2xl font-bold text-[var(--text-primary)] font-display">Edificios</h1>
        <button
          onClick={() => { setEditingBuilding(null); setShowBuildingModal(true); }}
          className="px-4 py-2 text-sm bg-[var(--accent-primary)] text-[#0F1318] rounded-md hover:opacity-90 font-semibold"
        >
          + Edificio
        </button>
      </div>

      {buildings.length === 0 ? (
        <div className="text-center py-12 text-[var(--text-muted)]">
          <p className="mb-4">No hay edificios registrados</p>
          <button
            onClick={() => setShowBuildingModal(true)}
            className="px-4 py-2 text-sm bg-[var(--accent-primary)] text-[#0F1318] rounded-md hover:opacity-90 font-semibold"
          >
            Crear primer edificio
          </button>
        </div>
      ) : (
        <DataTable
          data={buildings}
          columns={[
            { key: 'nombre', header: 'Nombre', render: (b) => (
              <Link href={`/edificio/${b.id}`} className="font-medium text-[var(--accent-gold)] hover:underline">
                {b.nombre}
              </Link>
            )},
            { key: 'direccion', header: 'Dirección' },
            { key: 'apartments', header: 'Cuartos', render: (b) => b._count.apartments },
          ]}
          onEdit={(b) => { setEditingBuilding(b); setShowBuildingModal(true); }}
          onDelete={handleDeleteBuilding}
          emptyMessage="No hay edificios registrados"
        />
      )}

      {/* Building Modal */}
      <Modal
        isOpen={showBuildingModal}
        onClose={() => { setShowBuildingModal(false); setEditingBuilding(null); }}
        title={editingBuilding ? 'Editar Edificio' : 'Nuevo Edificio'}
      >
        <Form
          fields={buildingFields}
          schema={BuildingSchema}
          initialData={editingBuilding ? {
            id: editingBuilding.id,
            nombre: editingBuilding.nombre,
            direccion: editingBuilding.direccion ?? undefined,
            notas: editingBuilding.notas ?? undefined,
          } : undefined}
          onSubmit={handleCreateBuilding}
          onCancel={() => { setShowBuildingModal(false); setEditingBuilding(null); }}
        />
      </Modal>
    </div>
  );
}
