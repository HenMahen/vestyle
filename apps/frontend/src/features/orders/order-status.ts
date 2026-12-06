import type {
  OrderRefundStatus,
  OrderStatus,
  PaymentMethod,
} from '@/types/order.types';

const dateTimeFormatter = new Intl.DateTimeFormat('en-GB', {
  day: '2-digit',
  month: 'short',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
});

const dateOnlyFormatter = new Intl.DateTimeFormat('en-GB', {
  day: '2-digit',
  month: 'short',
  year: 'numeric',
});

export function formatOrderDateTime(iso: string | null): string {
  if (!iso) return 'Not yet recorded';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return dateTimeFormatter.format(date);
}

export function formatOrderDate(iso: string | null): string {
  if (!iso) return '';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return dateOnlyFormatter.format(date);
}

export function formatCountdown(expiresAt: string | null, nowMs: number): {
  expired: boolean;
  label: string;
} {
  if (!expiresAt) {
    return { expired: true, label: 'Expired' };
  }
  const diffMs = new Date(expiresAt).getTime() - nowMs;
  if (diffMs <= 0) {
    return { expired: true, label: 'Expired' };
  }
  const totalSeconds = Math.floor(diffMs / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return {
    expired: false,
    label: `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`,
  };
}

export function formatPaymentMethod(method: PaymentMethod | undefined): string {
  if (method === 'BANK_TRANSFER') return 'Bank Transfer (Simulated)';
  if (method === 'E_WALLET') return 'E-Wallet (Simulated)';
  return 'Not specified';
}

export const ORDER_STATUS_META: Record<
  OrderStatus,
  { label: string; badgeClass: string }
> = {
  UNPAID: {
    label: 'Unpaid',
    badgeClass: 'border border-outline bg-surface-container-low text-on-surface',
  },
  PAID: {
    label: 'Paid',
    badgeClass: 'bg-primary-container text-on-primary-container',
  },
  PROCESSING: {
    label: 'Processing',
    badgeClass: 'bg-secondary text-on-primary',
  },
  SHIPPED: {
    label: 'Shipped',
    badgeClass: 'bg-primary text-on-primary',
  },
  DELIVERED: {
    label: 'Delivered',
    badgeClass: 'bg-primary-container text-on-primary-container',
  },
  CANCELLED: {
    label: 'Cancelled',
    badgeClass: 'bg-error text-on-error',
  },
  EXPIRED: {
    label: 'Expired',
    badgeClass: 'border border-outline bg-surface text-on-surface-variant',
  },
};

export const REFUND_STATUS_META: Record<
  Exclude<OrderRefundStatus, 'NOT_REQUESTED'>,
  { label: string; badgeClass: string }
> = {
  REFUND_PENDING: {
    label: 'Refund Pending',
    badgeClass: 'border border-on-surface bg-surface-container-low text-on-surface',
  },
  REFUNDED: {
    label: 'Refunded',
    badgeClass: 'bg-primary-container text-on-primary-container',
  },
  REFUND_REJECTED: {
    label: 'Refund Rejected',
    badgeClass: 'bg-error text-on-error',
  },
};

export const ORDER_TIMELINE_STAGES: Array<{
  key: 'UNPAID' | 'PAID' | 'PROCESSING' | 'SHIPPED' | 'DELIVERED';
  label: string;
}> = [
  { key: 'UNPAID', label: 'Order Created' },
  { key: 'PAID', label: 'Paid' },
  { key: 'PROCESSING', label: 'Processing' },
  { key: 'SHIPPED', label: 'Shipped' },
  { key: 'DELIVERED', label: 'Delivered' },
];

export function getCompletedTimelineIndex(status: OrderStatus, paidAt: string | null): number {
  switch (status) {
    case 'UNPAID':
    case 'EXPIRED':
      return 0;
    case 'PAID':
      return 1;
    case 'PROCESSING':
      return 2;
    case 'SHIPPED':
      return 3;
    case 'DELIVERED':
      return 4;
    case 'CANCELLED':
      return paidAt ? 1 : 0;
  }
}

export const NEXT_ADMIN_ORDER_STATUS: Partial<
  Record<OrderStatus, { nextStatus: OrderStatus; buttonLabel: string }>
> = {
  PAID: { nextStatus: 'PROCESSING', buttonLabel: 'Mark Processing' },
  PROCESSING: { nextStatus: 'SHIPPED', buttonLabel: 'Mark Shipped' },
  SHIPPED: { nextStatus: 'DELIVERED', buttonLabel: 'Mark Delivered' },
};
