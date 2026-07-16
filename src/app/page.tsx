'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  AreaChart, Area, PieChart, Pie, Cell, Legend,
} from 'recharts';

// ============ TIPOS ============

interface EdificioKPIs {
  occupancy: { rate: number; occupied: number; total: number };
  income: { current: number; previous: number; trend: number };
  lateTenants: { 
    count: number; 
    tenants: Array<{ 
      id: string; 
      nombre: string; 
      apartment: string; 
      daysLate: number;
      balanceOwed: number;
      montoRenta: number;
      totalPaid: number;
    }> 
  };
  expiringContracts: { count: number; contracts: unknown[] };
}

interface EdificioCharts {
  occupancyByDept: Array<{ id: string; numero: string; edificio: string; estado: string; color: string }>;
  incomeByDept: Array<{ id: string; numero: string; edificio: string; income: number }>;
  monthlyHistory: Array<{ mes: string; ingresos: number }>;
  collectionTime: { data: Array<{ tenantName: string; mes: string; daysTook: number; isLate: boolean }>; average: number | null };
  tenantTenure: Array<{ id: string; nombre: string; apartment: string; meses: number }>;
}

interface InventarioKPIs {
  totalProducts: number;
  lowStockCount: number;
  lowStockProducts: Array<{ id: string; nombre: string; sku: string | null; stockActual: number; stockMinimo: number }>;
  totalInventoryValue: number;
}

interface InventarioCharts {
  topMovements: Array<{ productId: string; nombre: string; cantidad: number }>;
  stockComparison: Array<{ id: string; nombre: string; stockActual: number; stockMinimo: number; deficit: number }>;
  categoryDistribution: Array<{ categoria: string; cantidad: number; stockTotal: number }>;
  topValuable: Array<{ id: string; nombre: string; precioVenta: number; valorTotal: number }>;
}

// ============ COMPONENTES ============

const KPICard = ({
  title,
  value,
  subtitle,
  icon,
  trend,
  alert,
  link,
  color = 'blue',
}: {
  title: string;
  value: string | number;
  subtitle?: string;
  icon?: React.ReactNode;
  trend?: number;
  alert?: 'warning' | 'danger' | 'success';
  link?: string;
  color?: string;
}) => {
  const colorClasses: Record<string, string> = {
    blue: 'bg-[var(--bg-card)] border-[var(--border-subtle)] border',
    green: 'bg-[var(--bg-card)] border-[var(--status-success)]/30 border',
    red: 'bg-[var(--bg-card)] border-[var(--status-danger)]/30 border',
    yellow: 'bg-[var(--bg-card)] border-[var(--status-warning)]/30 border',
    purple: 'bg-[var(--bg-card)] border-[var(--accent-gold)]/30 border',
  };

  const content = (
    <div className={`rounded-lg p-4 border ${colorClasses[color]} ${alert === 'danger' ? 'ring-2 ring-[var(--status-danger)]' : ''}`}>
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm text-[var(--text-secondary)]">{title}</p>
          <p className={`text-2xl font-bold mt-1 font-display ${alert === 'danger' ? 'text-[var(--status-danger)]' : alert === 'warning' ? 'text-[var(--status-warning)]' : 'text-[var(--text-primary)]'}`}>
            {value}
          </p>
          {subtitle && <p className="text-xs text-[var(--text-muted)] mt-1">{subtitle}</p>}
          {trend !== undefined && (
            <p className={`text-xs mt-1 ${trend >= 0 ? 'text-[var(--status-success)]' : 'text-[var(--status-danger)]'}`}>
              {trend >= 0 ? '↑' : '↓'} {Math.abs(trend)}% vs mes anterior
            </p>
          )}
        </div>
        {icon && <div className="text-2xl opacity-70">{icon}</div>}
      </div>
    </div>
  );

  if (link) {
    return <Link href={link}>{content}</Link>;
  }
  return content;
};

const EmptyChart = ({ message }: { message: string }) => (
  <div className="flex items-center justify-center h-64 bg-[var(--bg-card)] rounded-lg border border-[var(--border-subtle)]">
    <p className="text-[var(--text-muted)] text-sm">{message}</p>
  </div>
);

const COLORS = ['#3b82f6', '#22c55e', '#eab308', '#ef4444', '#8b5cf6', '#ec4899'];

// ============ PÁGINA PRINCIPAL ============

export default function DashboardPage() {
  const [edificioKPIs, setEdificioKPIs] = useState<EdificioKPIs | null>(null);
  const [edificioCharts, setEdificioCharts] = useState<EdificioCharts | null>(null);
  const [inventarioKPIs, setInventarioKPIs] = useState<InventarioKPIs | null>(null);
  const [inventarioCharts, setInventarioCharts] = useState<InventarioCharts | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadData = async () => {
      try {
        const [edificioRes, inventarioRes] = await Promise.all([
          fetch('/api/dashboard/edificio'),
          fetch('/api/dashboard/inventario'),
        ]);
        const edificioData = await edificioRes.json();
        const inventarioData = await inventarioRes.json();

        setEdificioKPIs(edificioData.kpis);
        setEdificioCharts(edificioData.charts);
        setInventarioKPIs(inventarioData.kpis);
        setInventarioCharts(inventarioData.charts);
      } catch (error) {
        console.error('Error loading dashboard:', error);
      } finally {
        setLoading(false);
      }
    };
    loadData();
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <p className="text-[var(--text-muted)]">Cargando dashboard...</p>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-12">
      {/* ============ SECCIÓN EDIFICIO ============ */}
      <section>
        <div className="mb-6">
          <h2 className="text-xl font-bold text-[var(--text-primary)] flex items-center gap-2 font-display">
            <span className="text-2xl">🏢</span> Edificio
          </h2>
          <div className="h-1 w-20 bg-[var(--accent-primary)] mt-2 rounded"></div>
        </div>

        {/* KPIs */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          <KPICard
            title="Ocupación"
            value={edificioKPIs ? `${edificioKPIs.occupancy.occupied}/${edificioKPIs.occupancy.total}` : '-'}
            subtitle={edificioKPIs ? `${edificioKPIs.occupancy.rate}% ocupado` : ''}
            icon="📊"
            color="green"
            link="/edificio"
          />
          <KPICard
            title="Ingreso del Mes"
            value={edificioKPIs ? `$${edificioKPIs.income.current.toLocaleString()}` : '-'}
            subtitle="Mes actual"
            icon="💰"
            trend={edificioKPIs?.income.trend}
            color="blue"
          />
          <KPICard
            title="Pagos Atrasados"
            value={edificioKPIs?.lateTenants.count || 0}
            subtitle={edificioKPIs?.lateTenants.count ? 'Inquilinos sin pagar' : 'Sin atrasos'}
            icon="⚠️"
            alert={(edificioKPIs?.lateTenants.count || 0) > 0 ? 'warning' : undefined}
            color="yellow"
            link="/edificio"
          />
          <KPICard
            title="Valor Inventario"
            value={inventarioKPIs ? `$${inventarioKPIs.totalInventoryValue.toLocaleString()}` : '-'}
            subtitle="Costo total"
            icon="📦"
            color="purple"
            link="/inventario"
          />
        </div>

        {/* Gráficos */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Ocupación por Departamento */}
          <div className="bg-[var(--bg-card)] rounded-lg border border-[var(--border-subtle)] p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-semibold text-[var(--text-primary)]">🏠 Estado de Ocupación</h3>
              {(edificioCharts?.occupancyByDept?.length ?? 0) > 5 && (
                <span className="text-xs text-[var(--text-muted)] bg-[var(--bg-elevated)] px-2 py-1 rounded-full">
                  {edificioCharts?.occupancyByDept?.length} deptos
                </span>
              )}
            </div>
            {edificioCharts?.occupancyByDept.length ? (
              <div className="space-y-3">
                {edificioCharts.occupancyByDept.slice(0, 5).map((apt) => (
                  <div key={apt.id} className="flex items-center gap-3">
                    <div className="w-14 text-sm font-medium text-[var(--text-secondary)] text-right font-mono">{apt.numero}</div>
                    <div className="flex-1 bg-[var(--bg-card-hover)] rounded-full h-8 overflow-hidden relative">
                      <div 
                        className="h-full rounded-full transition-all duration-700 flex items-center justify-end pr-3"
                        style={{ 
                          width: apt.estado === 'OCUPADO' ? '100%' : apt.estado === 'MANTENIMIENTO' ? '60%' : '30%',
                          backgroundColor: apt.color 
                        }}
                      >
                        <span className="text-xs text-white font-semibold">{apt.estado}</span>
                      </div>
                    </div>
                  </div>
                ))}
                <div className="flex items-center gap-4 pt-3 text-xs text-[var(--text-muted)] border-t border-[var(--border-subtle)]">
                  <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 bg-[var(--status-success)] rounded-full"></span> Ocupado</span>
                  <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 bg-[var(--status-warning)] rounded-full"></span> Mantenimiento</span>
                  <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 bg-[var(--text-muted)] rounded-full"></span> Disponible</span>
                </div>
              </div>
            ) : (
              <EmptyChart message="Aún no hay departamentos" />
            )}
          </div>

          {/* Ingresos por Departamento */}
          <div className="bg-[var(--bg-card)] rounded-lg border border-[var(--border-subtle)] p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-semibold text-[var(--text-primary)]">💰 Ingresos por Depto</h3>
              {(edificioCharts?.incomeByDept?.length ?? 0) > 5 && (
                <span className="text-xs text-[var(--text-muted)] bg-[var(--bg-elevated)] px-2 py-1 rounded-full">
                  Top 5 de {edificioCharts?.incomeByDept?.length}
                </span>
              )}
            </div>
            {edificioCharts?.incomeByDept?.length ? (
              <ResponsiveContainer width="100%" height={220}>
                <BarChart data={edificioCharts.incomeByDept.slice(0, 5)} layout="vertical" margin={{ left: 10 }}>
                  <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="var(--border-subtle)" />
                  <XAxis type="number" tickFormatter={(v) => `$${v}`} tick={{ fontSize: 11, fill: 'var(--text-secondary)' }} />
                  <YAxis dataKey="numero" width={50} type="category" tick={{ fontSize: 12, fontWeight: 500, fill: 'var(--text-secondary)' }} />
                  <Tooltip 
                    formatter={(value) => [`$${Number(value).toLocaleString()}`, 'Ingreso']}
                    contentStyle={{ borderRadius: '10px', border: '1px solid var(--border-subtle)', backgroundColor: 'var(--bg-card)', color: 'var(--text-primary)' }}
                  />
                  <Bar dataKey="income" fill="var(--accent-primary)" radius={[0, 8, 8, 0]} barSize={28} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <EmptyChart message="Sin datos de ingresos" />
            )}
          </div>

          {/* Tiempo de Cobro */}
          <div className="bg-[var(--bg-card)] rounded-lg border border-[var(--border-subtle)] p-6">
            <h3 className="font-semibold text-[var(--text-primary)] mb-2">⏱️ Tiempo de Cobro</h3>
            <p className="text-xs text-[var(--text-muted)] mb-3">Días después del día 5</p>
            {edificioCharts?.collectionTime.data.length ? (
              <ResponsiveContainer width="100%" height={200}>
                <BarChart data={edificioCharts.collectionTime.data.slice(0, 5)} margin={{ left: -10 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border-subtle)" />
                  <XAxis dataKey="tenantName" tick={{ fontSize: 10, fill: 'var(--text-secondary)' }} angle={-20} textAnchor="end" height={60} />
                  <YAxis tick={{ fontSize: 11, fill: 'var(--text-secondary)' }} />
                  <Tooltip 
                    formatter={(value, name) => [`${value} días`, name === 'daysTook' ? 'Días de retraso' : name]}
                    contentStyle={{ borderRadius: '10px', border: '1px solid var(--border-subtle)', backgroundColor: 'var(--bg-card)', color: 'var(--text-primary)' }}
                  />
                  <Bar dataKey="daysTook" radius={[4, 4, 0, 0]} barSize={32}>
                    {edificioCharts.collectionTime.data.map((entry, index) => (
                      <Cell key={index} fill={entry.isLate ? 'var(--status-danger)' : 'var(--status-success)'} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <EmptyChart message="Sin datos de pagos" />
            )}
            <div className="flex items-center gap-4 mt-3 text-xs text-[var(--text-muted)]">
              <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 bg-[var(--status-success)] rounded-full"></span> A tiempo</span>
              <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 bg-[var(--status-danger)] rounded-full"></span> Tarde</span>
            </div>
          </div>

          {/* Histórico de Ingresos */}
          <div className="bg-[var(--bg-card)] rounded-lg border border-[var(--border-subtle)] p-6">
            <h3 className="font-semibold text-[var(--text-primary)] mb-4">📈 Tendencia (6 meses)</h3>
            {edificioCharts?.monthlyHistory.length ? (
              <ResponsiveContainer width="100%" height={200}>
                <AreaChart data={edificioCharts.monthlyHistory} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                  <defs>
                    <linearGradient id="incomeGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="var(--accent-primary)" stopOpacity={0.4}/>
                      <stop offset="95%" stopColor="var(--accent-primary)" stopOpacity={0.05}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border-subtle)" />
                  <XAxis dataKey="mes" tick={{ fontSize: 10, fill: 'var(--text-secondary)' }} />
                  <YAxis tickFormatter={(v) => v >= 1000 ? `$${v/1000}k` : `$${v}`} tick={{ fontSize: 10, fill: 'var(--text-secondary)' }} />
                  <Tooltip 
                    formatter={(value) => [`$${Number(value).toLocaleString()}`, 'Ingresos']}
                    contentStyle={{ borderRadius: '10px', border: '1px solid var(--border-subtle)', backgroundColor: 'var(--bg-card)', color: 'var(--text-primary)' }}
                  />
                  <Area type="monotone" dataKey="ingresos" stroke="var(--accent-primary)" strokeWidth={3} fill="url(#incomeGradient)" dot={{ fill: 'var(--accent-primary)', strokeWidth: 2, r: 4 }} />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <EmptyChart message="Sin pagos registrados" />
            )}
          </div>

          {/* Permanencia de Inquilinos */}
          <div className="bg-[var(--bg-card)] rounded-lg border border-[var(--border-subtle)] p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-semibold text-[var(--text-primary)]">👥 Antigüedad de Inquilinos</h3>
              {(edificioCharts?.tenantTenure?.length ?? 0) > 5 && (
                <span className="text-xs text-[var(--text-muted)] bg-[var(--bg-elevated)] px-2 py-1 rounded-full">
                  {edificioCharts?.tenantTenure?.length} inquilinos
                </span>
              )}
            </div>
            {edificioCharts?.tenantTenure?.length ? (
              <div className="space-y-2">
                {edificioCharts.tenantTenure.slice(0, 5).map((t) => (
                  <div key={t.id} className="flex items-center justify-between py-2 border-b border-[var(--border-subtle)] last:border-0">
                    <div>
                      <div className="text-sm font-medium text-[var(--text-secondary)]">{t.nombre}</div>
                      <div className="text-xs text-[var(--text-muted)]">Depto {t.apartment}</div>
                    </div>
                    <div className="text-right">
                      <div className="text-sm font-semibold text-[var(--accent-gold)]">{t.meses} meses</div>
                      <div className="text-xs text-[var(--text-muted)]">
                        {t.meses < 3 ? '🆕 Nuevo' : t.meses < 12 ? '📅 Estable' : '⭐ Veterano'}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <EmptyChart message="Sin inquilinos activos" />
            )}
          </div>

          {/* Inquilinos Atrasados */}
          <div className="bg-[var(--bg-card)] rounded-lg border border-[var(--border-subtle)] p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-semibold text-[var(--text-primary)]">⚠️ Pagos Pendientes</h3>
              {(edificioKPIs?.lateTenants?.count ?? 0) > 5 && (
                <span className="text-xs text-[var(--text-muted)] bg-[var(--bg-elevated)] px-2 py-1 rounded-full">
                  +{(edificioKPIs?.lateTenants?.count ?? 0) - 5} más
                </span>
              )}
            </div>
            {edificioKPIs?.lateTenants?.count ? (
              <div className="space-y-2">
                {edificioKPIs.lateTenants.tenants.slice(0, 5).map((t) => (
                  <Link 
                    key={t.id} 
                    href={`/edificio/inquilinos/${t.id}`}
                    className="flex items-center justify-between py-2 border-b border-[var(--border-subtle)] last:border-0 hover:bg-[var(--bg-card-hover)] rounded px-2 -mx-2 transition-colors"
                  >
                    <div>
                      <div className="text-sm font-medium text-[var(--text-secondary)]">{t.nombre}</div>
                      <div className="text-xs text-[var(--text-muted)]">Depto {t.apartment}</div>
                      <div className="text-xs text-[var(--text-muted)]">Pagó: ${t.totalPaid?.toLocaleString() ?? 0} / ${t.montoRenta?.toLocaleString()}</div>
                    </div>
                    <div className="text-right">
                      <div className="text-sm font-semibold text-[var(--status-danger)]">${t.balanceOwed?.toLocaleString()}</div>
                      <div className="text-xs text-[var(--text-muted)]">adeudo</div>
                    </div>
                  </Link>
                ))}
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center h-40 text-center">
                <span className="text-4xl mb-2">✅</span>
                <p className="text-sm text-[var(--status-success)] font-medium">¡Sin atrasos!</p>
                <p className="text-xs text-[var(--text-muted)]">Todos al día</p>
              </div>
            )}
          </div>
        </div>

        {/* Accesos Rápidos */}
        <div className="mt-8 grid grid-cols-1 md:grid-cols-3 gap-4">
          <Link 
            href="/edificio"
            className="bg-gradient-to-r from-[var(--accent-primary)] to-[var(--accent-primary)]/80 text-[#0F1318] rounded-lg border border-[var(--accent-primary)]/30 p-6 hover:opacity-90 transition-opacity"
          >
            <div className="flex items-center justify-between">
              <div>
                <h4 className="font-semibold text-lg">🏢 Gestionar Edificio</h4>
                <p className="text-[#0F1318]/70 text-sm mt-1">Ver departamentos, agregar inquilinos</p>
              </div>
              <span className="text-3xl">→</span>
            </div>
          </Link>
          <Link 
            href="/edificio"
            className="bg-gradient-to-r from-[var(--accent-gold)] to-[var(--accent-gold)]/80 text-[#1A1508] rounded-lg border border-[var(--accent-gold)]/30 p-6 hover:opacity-90 transition-opacity"
          >
            <div className="flex items-center justify-between">
              <div>
                <h4 className="font-semibold text-lg">💰 Registrar Pago</h4>
                <p className="text-[#1A1508]/70 text-sm mt-1">Registrar abono de inquilino</p>
              </div>
              <span className="text-3xl">+</span>
            </div>
          </Link>
          <Link 
            href="/inventario"
            className="bg-gradient-to-r from-[var(--status-info)] to-[var(--status-info)]/80 text-[var(--text-primary)] rounded-lg border border-[var(--status-info)]/30 p-6 hover:opacity-90 transition-opacity"
          >
            <div className="flex items-center justify-between">
              <div>
                <h4 className="font-semibold text-lg">📦 Inventario</h4>
                <p className="text-[var(--text-primary)]/70 text-sm mt-1">Ver productos y movimientos</p>
              </div>
              <span className="text-3xl">→</span>
            </div>
          </Link>
        </div>
      </section>
    </div>
  );
}
