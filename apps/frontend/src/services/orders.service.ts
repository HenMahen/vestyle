import { apiRequest } from './api-client';
import type { PaginationMeta } from '@/types/api.types';
import type {
  CreateOrderInput,
  MidtransSnapSession,
  MidtransSyncResult,
  OrderDetail,
  OrdersQueryParams,
  OrderStatus,
  RefundRecord,
  SimulatePaymentResult,
} from '@/types/order.types';

function buildOrderQueryString(params: OrdersQueryParams = {}): string {
  const searchParams = new URLSearchParams();
  if (params.page) searchParams.set('page', String(params.page));
  if (params.limit) searchParams.set('limit', String(params.limit));
  if (params.status) searchParams.set('status', params.status);
  if (params.paymentStatus) searchParams.set('paymentStatus', params.paymentStatus);
  if (params.search?.trim()) searchParams.set('search', params.search.trim());
  if (params.startDate) searchParams.set('startDate', params.startDate);
  if (params.endDate) searchParams.set('endDate', params.endDate);
  const qs = searchParams.toString();
  return qs ? `?${qs}` : '';
}

export async function createOrder(input: CreateOrderInput): Promise<OrderDetail> {
  const response = await apiRequest<OrderDetail>('/orders', {
    method: 'POST',
    body: JSON.stringify(input),
  });
  return response.data;
}

export async function fetchMyOrders(
  params: OrdersQueryParams = {},
): Promise<{ data: OrderDetail[]; meta: PaginationMeta }> {
  const response = await apiRequest<OrderDetail[]>(
    `/orders/my-orders${buildOrderQueryString(params)}`,
  );
  return {
    data: response.data,
    meta: response.meta ?? {
      page: params.page ?? 1,
      limit: params.limit ?? 10,
      totalItems: response.data.length,
      totalPages: 1,
    },
  };
}

export async function fetchOrderDetail(orderId: string): Promise<OrderDetail> {
  const response = await apiRequest<OrderDetail>(`/orders/${orderId}`);
  return response.data;
}

export async function cancelOrder(
  orderId: string,
  reason?: string,
): Promise<OrderDetail> {
  const response = await apiRequest<OrderDetail>(`/orders/${orderId}/cancel`, {
    method: 'PATCH',
    body: JSON.stringify(reason ? { reason } : {}),
  });
  return response.data;
}

export async function createMidtransToken(
  paymentId: string,
  channelHint?: string,
): Promise<MidtransSnapSession> {
  const response = await apiRequest<MidtransSnapSession>(
    `/payments/${paymentId}/midtrans-token`,
    {
      method: 'POST',
      body: JSON.stringify(channelHint ? { channelHint } : {}),
    },
  );
  return response.data;
}

export async function syncMidtransPayment(
  paymentId: string,
): Promise<MidtransSyncResult> {
  const response = await apiRequest<MidtransSyncResult>(
    `/payments/${paymentId}/sync-midtrans`,
    {
      method: 'POST',
      body: JSON.stringify({}),
    },
  );
  return response.data;
}

export async function simulatePaymentSuccess(
  paymentId: string,
): Promise<SimulatePaymentResult> {
  const response = await apiRequest<SimulatePaymentResult>(
    `/payments/${paymentId}/simulate-success`,
    {
      method: 'POST',
      body: JSON.stringify({}),
    },
  );
  return response.data;
}

export async function requestRefund(
  orderId: string,
  reason: string,
): Promise<RefundRecord> {
  const response = await apiRequest<RefundRecord>('/refunds', {
    method: 'POST',
    body: JSON.stringify({ orderId, reason }),
  });
  return response.data;
}

export async function fetchAdminOrders(
  params: OrdersQueryParams = {},
): Promise<{ data: OrderDetail[]; meta: PaginationMeta }> {
  const response = await apiRequest<OrderDetail[]>(
    `/admin/orders${buildOrderQueryString(params)}`,
  );
  return {
    data: response.data,
    meta: response.meta ?? {
      page: params.page ?? 1,
      limit: params.limit ?? 10,
      totalItems: response.data.length,
      totalPages: 1,
    },
  };
}

export async function updateAdminOrderStatus(
  orderId: string,
  status: OrderStatus,
): Promise<OrderDetail> {
  const response = await apiRequest<OrderDetail>(
    `/admin/orders/${orderId}/status`,
    {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    },
  );
  return response.data;
}

export async function approveAdminRefund(
  refundId: string,
  adminNote?: string,
): Promise<RefundRecord> {
  const response = await apiRequest<RefundRecord>(
    `/admin/refunds/${refundId}/approve`,
    {
      method: 'PATCH',
      body: JSON.stringify(adminNote ? { adminNote } : {}),
    },
  );
  return response.data;
}

export async function rejectAdminRefund(
  refundId: string,
  adminNote?: string,
): Promise<RefundRecord> {
  const response = await apiRequest<RefundRecord>(
    `/admin/refunds/${refundId}/reject`,
    {
      method: 'PATCH',
      body: JSON.stringify(adminNote ? { adminNote } : {}),
    },
  );
  return response.data;
}
