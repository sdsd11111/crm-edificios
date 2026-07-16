import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { startOfMonth, endOfMonth, subMonths, format, differenceInDays, isAfter, isBefore, addDays } from 'date-fns';
import { es } from 'date-fns/locale';

const DUE_DAY = 5; // Día 5 de cada mes

export async function GET() {
  try {
    const now = new Date();
    const currentMonthStart = startOfMonth(now);
    const currentMonthEnd = endOfMonth(now);
    const previousMonthStart = subMonths(currentMonthStart, 1);
    const previousMonthEnd = endOfMonth(previousMonthStart);

    // ============ KPIs ============

    // 1. Ocupación
    const apartments = await prisma.apartment.findMany({
      include: {
        building: { select: { id: true, nombre: true } },
        tenants: { where: { estado: 'ACTIVO' } },
      },
    });

    const totalApartments = apartments.length;
    const occupiedApartments = apartments.filter(a => a.estado === 'OCUPADO').length;
    const occupancyRate = totalApartments > 0 ? Math.round((occupiedApartments / totalApartments) * 100) : 0;

    // 2. Ingreso total del mes actual
    const currentMonthPayments = await prisma.payment.aggregate({
      where: {
        fecha: { gte: currentMonthStart, lte: currentMonthEnd },
        estado: 'PAGADO',
      },
      _sum: { monto: true },
    });
    const currentMonthIncome = currentMonthPayments._sum.monto || 0;

    // Ingreso del mes anterior para tendencia
    const previousMonthPayments = await prisma.payment.aggregate({
      where: {
        fecha: { gte: previousMonthStart, lte: previousMonthEnd },
        estado: 'PAGADO',
      },
      _sum: { monto: true },
    });
    const previousMonthIncome = previousMonthPayments._sum.monto || 0;
    const incomeTrend = previousMonthIncome > 0 
      ? Math.round(((currentMonthIncome - previousMonthIncome) / previousMonthIncome) * 100)
      : currentMonthIncome > 0 ? 100 : 0;

    // 3. Inquilinos con pago atrasado (al día 5 del mes actual)
    const tenants = await prisma.tenant.findMany({
      where: { estado: 'ACTIVO' },
      include: {
        payments: {
          where: {
            fecha: { gte: currentMonthStart, lte: currentMonthEnd },
          },
        },
        apartment: true,
      },
    });

    // Calcular inquilinos con saldo pendiente (pagado < renta)
    const lateTenants = tenants.filter(t => {
      const dueDate = new Date(now.getFullYear(), now.getMonth(), DUE_DAY);
      // Calcular total pagado en el mes actual
      const totalPaidThisMonth = t.payments
        .filter(p => p.estado === 'PAGADO')
        .reduce((sum, p) => sum + p.monto, 0);
      // Un inquilino está atrasado si: es después del día de pago Y no ha pagado completo
      const hasPartialPayment = totalPaidThisMonth > 0 && totalPaidThisMonth < t.montoRenta;
      const hasNoPayment = totalPaidThisMonth === 0;
      return (hasPartialPayment || hasNoPayment) && isAfter(now, dueDate);
    }).map(t => {
      const totalPaidThisMonth = t.payments
        .filter(p => p.estado === 'PAGADO')
        .reduce((sum, p) => sum + p.monto, 0);
      const balanceOwed = t.montoRenta - totalPaidThisMonth;
      return {
        id: t.id,
        nombre: t.nombre,
        apartment: t.apartment.numero,
        daysLate: differenceInDays(now, new Date(now.getFullYear(), now.getMonth(), DUE_DAY)),
        balanceOwed,
        montoRenta: t.montoRenta,
        totalPaid: totalPaidThisMonth,
      };
    });

    // 4. Contratos próximos a vencer (próximos 30 días) - basado en fechaIngreso + 1 año
    // Por ahora usamos fechaIngreso como referencia de contrato
    const expiringContracts: { id: string; tenant: string; endDate: string }[] = []; // TODO: Add contract end date field if needed

    // ============ GRÁFICOS ============

    // 1. Ocupación por departamento (para el primer edificio o todos)
    const occupancyByDept = apartments.map(apt => ({
      id: apt.id,
      numero: apt.numero,
      edificio: apt.building.nombre,
      estado: apt.estado,
      color: apt.estado === 'OCUPADO' ? '#22c55e' : apt.estado === 'MANTENIMIENTO' ? '#eab308' : '#94a3b8',
    }));

    // 2. Ingresos por departamento
    const incomeByDept = apartments
      .filter(apt => apt.estado === 'OCUPADO')
      .map(apt => {
        const deptIncome = apt.tenants.reduce((sum, t) => sum + t.montoRenta, 0);
        return {
          id: apt.id,
          numero: apt.numero,
          edificio: apt.building.nombre,
          income: deptIncome,
        };
      })
      .sort((a, b) => b.income - a.income);

    // 3. Ingresos mensuales histórico (últimos 6 meses)
    const monthlyHistory = [];
    for (let i = 5; i >= 0; i--) {
      const monthStart = startOfMonth(subMonths(now, i));
      const monthEnd = endOfMonth(subMonths(now, i));
      const monthPayments = await prisma.payment.aggregate({
        where: {
          fecha: { gte: monthStart, lte: monthEnd },
          estado: 'PAGADO',
        },
        _sum: { monto: true },
      });
      monthlyHistory.push({
        mes: format(subMonths(now, i), 'MMM yyyy', { locale: es }),
        ingresos: monthPayments._sum.monto || 0,
      });
    }

    // 4. Tiempo promedio de cobro
    const allPayments = await prisma.payment.findMany({
      where: { estado: 'PAGADO' },
      include: { tenant: true },
      orderBy: { fecha: 'desc' },
      take: 50,
    });

    const collectionTimeData = allPayments.map(p => {
      const dueDate = new Date(p.fecha.getFullYear(), p.fecha.getMonth(), DUE_DAY);
      const paymentDate = p.fecha;
      const daysTook = differenceInDays(paymentDate, dueDate);
      return {
        tenantId: p.tenantId,
        tenantName: p.tenant.nombre,
        mes: p.mesCorrespondiente,
        daysTook: daysTook >= 0 ? daysTook : 0, //负数表示提前支付
        isLate: daysTook > 0,
      };
    });

    // Promedio general
    const avgCollectionDays = collectionTimeData.length > 0
      ? Math.round(collectionTimeData.reduce((sum, p) => sum + p.daysTook, 0) / collectionTimeData.length)
      : null;

    // 5. Tiempo de permanencia de inquilinos activos
    const tenantTenure = tenants.map(t => {
      const monthsSinceEntry = differenceInDays(now, t.fechaIngreso) / 30;
      return {
        id: t.id,
        nombre: t.nombre,
        apartment: t.apartment.numero,
        meses: Math.round(monthsSinceEntry),
      };
    }).filter(t => t.meses >= 0);

    // ============ RESPUESTA ============
    return NextResponse.json({
      kpis: {
        occupancy: {
          rate: occupancyRate,
          occupied: occupiedApartments,
          total: totalApartments,
        },
        income: {
          current: currentMonthIncome,
          previous: previousMonthIncome,
          trend: incomeTrend,
        },
        lateTenants: {
          count: lateTenants.length,
          tenants: lateTenants.slice(0, 5),
        },
        expiringContracts: {
          count: expiringContracts.length,
          contracts: expiringContracts,
        },
      },
      charts: {
        occupancyByDept,
        incomeByDept,
        monthlyHistory,
        collectionTime: {
          data: collectionTimeData.slice(0, 10),
          average: avgCollectionDays,
        },
        tenantTenure,
      },
    });
  } catch (error) {
    console.error('Error in edificio dashboard:', error);
    return NextResponse.json({ error: 'Error al cargar dashboard' }, { status: 500 });
  }
}
