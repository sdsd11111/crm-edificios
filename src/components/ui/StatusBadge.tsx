interface StatusBadgeProps {
  status: string;
  type?: 'default' | 'success' | 'warning' | 'danger' | 'info';
}

// Dark theme: colored background at 15-18% opacity + solid colored text + colored border at 40%
const typeStyles: Record<string, string> = {
  default: 'bg-[var(--bg-card-hover)] text-[var(--text-secondary)] border border-[var(--border-subtle)]',
  success: 'bg-[var(--status-success)]/18 text-[var(--status-success)] border border-[var(--status-success)]/40',
  warning: 'bg-[var(--status-warning)]/18 text-[var(--status-warning)] border border-[var(--status-warning)]/40',
  danger: 'bg-[var(--status-danger)]/18 text-[var(--status-danger)] border border-[var(--status-danger)]/40',
  info: 'bg-[var(--status-info)]/18 text-[var(--status-info)] border border-[var(--status-info)]/40',
};

export function StatusBadge({ status, type = 'default' }: StatusBadgeProps) {
  const style = typeStyles[type] || typeStyles.default;
  
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${style}`}>
      {status}
    </span>
  );
}

export function getApartmentStatusType(status: string): 'success' | 'warning' | 'danger' | 'default' {
  switch (status) {
    case 'OCUPADO':
      return 'success';
    case 'DISPONIBLE':
      return 'warning';
    case 'MANTENIMIENTO':
      return 'danger';
    default:
      return 'default';
  }
}

export function getPaymentStatusType(status: string): 'success' | 'warning' | 'default' {
  switch (status) {
    case 'PAGADO':
      return 'success';
    case 'PENDIENTE':
      return 'warning';
    default:
      return 'default';
  }
}

export function getStockStatusType(current: number, minimum: number): 'success' | 'warning' | 'danger' {
  if (current <= 0) return 'danger';
  if (current <= minimum) return 'warning';
  return 'success';
}
