interface StatusBadgeProps {
  status: string;
  type?: 'default' | 'success' | 'warning' | 'danger' | 'info';
}

const typeStyles: Record<string, string> = {
  default: 'bg-zinc-100 text-zinc-800 dark:bg-zinc-700 dark:text-zinc-200',
  success: 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200',
  warning: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200',
  danger: 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200',
  info: 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200',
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
