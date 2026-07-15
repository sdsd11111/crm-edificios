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
  lateTenants: { count: number; tenants: Array<{ id: string; nombre: string; apartment: string; daysLate: number }> };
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
    blue: 'bg-blue-50 dark:bg-blue-900/20 border-blue-200 dark:border-blue-800',
    green: 'bg-green-50 dark:bg-green-900/20 border-green-200 dark:border-green-800',
    red: 'bg-red-50 dark:bg-red-900/20 border-red-200 dark:border-red-800',
    yellow: 'bg-yellow-50 dark:bg-yellow-900/20 border-yellow-200 dark:border-yellow-800',
    purple: 'bg-purple-50 dark:bg-purple-900/20 border-purple-200 dark:border-purple-800',
  };

  const content = (
    <div className={`rounded-lg shadow p-4 border ${colorClasses[color]} ${alert === 'danger' ? 'ring-2 ring-red-500' : ''}`}>
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm text-zinc-500 dark:text-zinc-400">{title}</p>
          <p className={`text-2xl font-bold mt-1 ${alert === 'danger' ? 'text-red-600' : alert === 'warning' ? 'text-yellow-600' : 'text-zinc-900 dark:text-zinc-100'}`}>
            {value}
          </p>
          {subtitle && <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1">{subtitle}</p>}
          {trend !== undefined && (
            <p className={`text-xs mt-1 ${trend >= 0 ? 'text-green-600' : 'text-red-600'}`}>
              {trend >= 0 ? '↑' : '↓'} {Math.abs(trend)}% vs mes anterior
            </p>
          )}
        </div>
        {icon && <div className="text-2xl opacity-50">{icon}</div>}
      </div>
    </div>
  );

  if (link) {
    return <Link href={link}>{content}</Link>;
  }
  return content;
};

const EmptyChart = ({ message }: { message: string }) => (
  <div className="flex items-center justify-center h-64 bg-zinc-50 dark:bg-zinc-800 rounded-lg border border-zinc-200 dark:border-zinc-700">
    <p className="text-zinc-400 text-sm">{message}</p>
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
        <p className="text-zinc-500">Cargando dashboard...</p>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-12">
      {/* ============ SECCIÓN EDIFICIO ============ */}
      <section>
        <div className="mb-6">
          <h2 className="text-xl font-bold text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
            <span className="text-2xl">🏢</span> Edificio
          </h2>
          <div className="h-1 w-20 bg-blue-600 mt-2 rounded"></div>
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
          <div className="bg-white dark:bg-zinc-900 rounded-lg shadow p-6">
            <h3 className="font-semibold text-zinc-900 dark:text-zinc-100 mb-4">🏠 Estado de Ocupación</h3>
            {edificioCharts?.occupancyByDept.length ? (
              <div className="space-y-3">
                {edificioCharts.occupancyByDept.map((apt) => (
                  <div key={apt.id} className="flex items-center gap-3">
                    <div className="w-14 text-sm font-medium text-zinc-700 dark:text-zinc-300 text-right">{apt.numero}</div>
                    <div className="flex-1 bg-zinc-100 dark:bg-zinc-800 rounded-full h-8 overflow-hidden relative">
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
                <div className="flex items-center gap-4 pt-3 text-xs text-zinc-500 border-t border-zinc-100 dark:border-zinc-700">
                  <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 bg-green-500 rounded-full"></span> Ocupado</span>
                  <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 bg-yellow-500 rounded-full"></span> Mantenimiento</span>
                  <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 bg-zinc-400 rounded-full"></span> Disponible</span>
                </div>
              </div>
            ) : (
              <EmptyChart message="Aún no hay departamentos" />
            )}
          </div>

          {/* Ingresos por Departamento */}
          <div className="bg-white dark:bg-zinc-900 rounded-lg shadow p-6">
            <h3 className="font-semibold text-zinc-900 dark:text-zinc-100 mb-4">💰 Ingresos por Depto</h3>
            {edificioCharts?.incomeByDept.length ? (
              <ResponsiveContainer width="100%" height={220}>
                <BarChart data={edificioCharts.incomeByDept} layout="vertical" margin={{ left: 10 }}>
                  <CartesianGrid strokeDasharray="3 3" horizontal={false} className="opacity-30" />
                  <XAxis type="number" tickFormatter={(v) => `$${v}`} tick={{ fontSize: 11 }} />
                  <YAxis dataKey="numero" width={50} type="category" tick={{ fontSize: 12, fontWeight: 500 }} />
                  <Tooltip 
                    formatter={(value) => [`$${Number(value).toLocaleString()}`, 'Ingreso']}
                    contentStyle={{ borderRadius: '10px', border: 'none', boxShadow: '0 4px 20px rgba(0,0,0,0.15)' }}
                  />
                  <Bar dataKey="income" fill="#3b82f6" radius={[0, 8, 8, 0]} barSize={28} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <EmptyChart message="Sin datos de ingresos" />
            )}
          </div>

          {/* Tiempo de Cobro */}
          <div className="bg-white dark:bg-zinc-900 rounded-lg shadow p-6">
            <h3 className="font-semibold text-zinc-900 dark:text-zinc-100 mb-2">⏱️ Tiempo de Cobro</h3>
            <p className="text-xs text-zinc-400 mb-3">Días después del día 5</p>
            {edificioCharts?.collectionTime.data.length ? (
              <ResponsiveContainer width="100%" height={200}>
                <BarChart data={edificioCharts.collectionTime.data} margin={{ left: -10 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} className="opacity-20" />
                  <XAxis dataKey="tenantName" tick={{ fontSize: 10 }} angle={-20} textAnchor="end" height={60} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip 
                    formatter={(value, name) => [`${value} días`, name === 'daysTook' ? 'Días de retraso' : name]}
                    contentStyle={{ borderRadius: '10px', border: 'none', boxShadow: '0 4px 20px rgba(0,0,0,0.15)' }}
                  />
                  <Bar dataKey="daysTook" radius={[4, 4, 0, 0]} barSize={32}>
                    {edificioCharts.collectionTime.data.map((entry, index) => (
                      <Cell key={index} fill={entry.isLate ? '#ef4444' : '#22c55e'} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <EmptyChart message="Sin datos de pagos" />
            )}
            <div className="flex items-center gap-4 mt-3 text-xs text-zinc-500">
              <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 bg-green-500 rounded-full"></span> A tiempo</span>
              <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 bg-red-500 rounded-full"></span> Tarde</span>
            </div>
          </div>

          {/* Histórico de Ingresos */}
          <div className="bg-white dark:bg-zinc-900 rounded-lg shadow p-6">
            <h3 className="font-semibold text-zinc-900 dark:text-zinc-100 mb-4">📈 Tendencia (6 meses)</h3>
            {edificioCharts?.monthlyHistory.length ? (
              <ResponsiveContainer width="100%" height={200}>
                <AreaChart data={edificioCharts.monthlyHistory} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                  <defs>
                    <linearGradient id="incomeGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#22c55e" stopOpacity={0.4}/>
                      <stop offset="95%" stopColor="#22c55e" stopOpacity={0.05}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} className="opacity-20" />
                  <XAxis dataKey="mes" tick={{ fontSize: 10 }} />
                  <YAxis tickFormatter={(v) => v >= 1000 ? `$${v/1000}k` : `$${v}`} tick={{ fontSize: 10 }} />
                  <Tooltip 
                    formatter={(value) => [`$${Number(value).toLocaleString()}`, 'Ingresos']}
                    contentStyle={{ borderRadius: '10px', border: 'none', boxShadow: '0 4px 20px rgba(0,0,0,0.15)' }}
                  />
                  <Area type="monotone" dataKey="ingresos" stroke="#22c55e" strokeWidth={3} fill="url(#incomeGradient)" dot={{ fill: '#22c55e', strokeWidth: 2, r: 4 }} />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <EmptyChart message="Sin pagos registrados" />
            )}
          </div>

          {/* Permanencia de Inquilinos */}
          <div className="bg-white dark:bg-zinc-900 rounded-lg shadow p-6">
            <h3 className="font-semibold text-zinc-900 dark:text-zinc-100 mb-4">👥 Antigüedad de Inquilinos</h3>
            {edificioCharts?.tenantTenure.length ? (
              <div className="space-y-2">
                {edificioCharts.tenantTenure.map((t) => (
                  <div key={t.id} className="flex items-center justify-between py-2 border-b border-zinc-100 dark:border-zinc-700 last:border-0">
                    <div>
                      <div className="text-sm font-medium text-zinc-700 dark:text-zinc-300">{t.nombre}</div>
                      <div className="text-xs text-zinc-400">Depto {t.apartment}</div>
                    </div>
                    <div className="text-right">
                      <div className="text-sm font-semibold text-blue-600">{t.meses} meses</div>
                      <div className="text-xs text-zinc-400">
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
          <div className="bg-white dark:bg-zinc-900 rounded-lg shadow p-6">
            <h3 className="font-semibold text-zinc-900 dark:text-zinc-100 mb-4">⚠️ Pagos Pendientes</h3>
            {edificioKPIs?.lateTenants.count ? (
              <div className="space-y-2">
                {edificioKPIs.lateTenants.tenants.map((t) => (
                  <Link 
                    key={t.id} 
                    href={`/edificio/inquilinos/${t.id}`}
                    className="flex items-center justify-between py-2 border-b border-zinc-100 dark:border-zinc-700 last:border-0 hover:bg-zinc-50 dark:hover:bg-zinc-800 rounded px-2 -mx-2 transition-colors"
                  >
                    <div>
                      <div className="text-sm font-medium text-zinc-700 dark:text-zinc-300">{t.nombre}</div>
                      <div className="text-xs text-zinc-400">Depto {t.apartment}</div>
                    </div>
                    <div className="text-right">
                      <div className="text-sm font-semibold text-red-600">{t.daysLate} días</div>
                      <div className="text-xs text-red-400">atrasado</div>
                    </div>
                  </Link>
                ))}
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center h-40 text-center">
                <span className="text-4xl mb-2">✅</span>
                <p className="text-sm text-green-600 font-medium">¡Sin atrasos!</p>
                <p className="text-xs text-zinc-400">Todos al día</p>
              </div>
            )}
          </div>
        </div>

        {/* Accesos Rápidos */}
        <div className="mt-8 grid grid-cols-1 md:grid-cols-3 gap-4">
          <Link 
            href="/edificio"
            className="bg-gradient-to-r from-blue-500 to-blue-600 text-white rounded-lg shadow p-6 hover:shadow-lg transition-shadow"
          >
            <div className="flex items-center justify-between">
              <div>
                <h4 className="font-semibold text-lg">🏢 Gestionar Edificio</h4>
                <p className="text-blue-100 text-sm mt-1">Ver departamentos, agregar inquilinos</p>
              </div>
              <span className="text-3xl">→</span>
            </div>
          </Link>
          <Link 
            href="/edificio"
            className="bg-gradient-to-r from-green-500 to-green-600 text-white rounded-lg shadow p-6 hover:shadow-lg transition-shadow"
          >
            <div className="flex items-center justify-between">
              <div>
                <h4 className="font-semibold text-lg">💰 Registrar Pago</h4>
                <p className="text-green-100 text-sm mt-1">Registrar abono de inquilino</p>
              </div>
              <span className="text-3xl">+</span>
            </div>
          </Link>
          <Link 
            href="/inventario"
            className="bg-gradient-to-r from-purple-500 to-purple-600 text-white rounded-lg shadow p-6 hover:shadow-lg transition-shadow"
          >
            <div className="flex items-center justify-between">
              <div>
                <h4 className="font-semibold text-lg">📦 Inventario</h4>
                <p className="text-purple-100 text-sm mt-1">Ver productos y movimientos</p>
              </div>
              <span className="text-3xl">→</span>
            </div>
          </Link>
        </div>
      </section>
    </div>
  );
}
