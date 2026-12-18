import { apiRequest } from './api-client';
import type { PaginationMeta } from '@/types/api.types';
import type {
  AdminCustomerDetail,
  AdminCustomerRow,
  DashboardPeriod,
  DashboardSummary,
  LowStockVariantAlert,
  SalesTrendPoint,
  StoreSettings,
  TopProductMetric,
} from '@/types/admin-analytics.types';

export async function fetchPublicStoreSettings(): Promise<StoreSettings> {
  const response = await apiRequest<StoreSettings>('/store/settings');
  return response.data;
}

export async function fetchDashboardSummary(params?: {
  period?: DashboardPeriod;
  startDate?: string;
  endDate?: string;
}): Promise<DashboardSummary> {
  const qs = new URLSearchParams();
  if (params?.period) qs.set('period', params.period);
  if (params?.startDate) qs.set('startDate', params.startDate);
  if (params?.endDate) qs.set('endDate', params.endDate);
  const query = qs.toString() ? `?${qs.toString()}` : '';
  const response = await apiRequest<DashboardSummary>(
    `/admin/dashboard/summary${query}`,
  );
  return response.data;
}

export async function fetchDashboardSales(params?: {
  period?: DashboardPeriod;
  startDate?: string;
  endDate?: string;
}): Promise<SalesTrendPoint[]> {
  const qs = new URLSearchParams();
  if (params?.period) qs.set('period', params.period);
  if (params?.startDate) qs.set('startDate', params.startDate);
  if (params?.endDate) qs.set('endDate', params.endDate);
  const query = qs.toString() ? `?${qs.toString()}` : '';
  const response = await apiRequest<SalesTrendPoint[]>(
    `/admin/dashboard/sales${query}`,
  );
  return response.data;
}

export async function fetchTopProducts(params?: {
  limit?: number;
  startDate?: string;
  endDate?: string;
}): Promise<TopProductMetric[]> {
  const qs = new URLSearchParams();
  if (params?.limit) qs.set('limit', String(params.limit));
  if (params?.startDate) qs.set('startDate', params.startDate);
  if (params?.endDate) qs.set('endDate', params.endDate);
  const query = qs.toString() ? `?${qs.toString()}` : '';
  const response = await apiRequest<TopProductMetric[]>(
    `/admin/dashboard/top-products${query}`,
  );
  return response.data;
}

export async function fetchDashboardLowStock(): Promise<
  LowStockVariantAlert[]
> {
  const response = await apiRequest<LowStockVariantAlert[]>(
    '/admin/dashboard/low-stock',
  );
  return response.data;
}

export async function sendAdminWeeklySalesSummaryEmail(): Promise<{
  delivered: boolean;
  skipped: boolean;
}> {
  const response = await apiRequest<{ delivered: boolean; skipped: boolean }>(
    '/admin/dashboard/weekly-summary-email',
    { method: 'POST' },
  );
  return response.data;
}

export async function fetchAdminSettings(): Promise<StoreSettings> {
  const response = await apiRequest<StoreSettings>('/admin/settings');
  return response.data;
}

export async function updateAdminSettings(input: {
  storeName?: string;
  currency?: string;
  flatShippingFee?: number;
  supportContact?: string;
  dispatchAddress?: string;
}): Promise<StoreSettings> {
  const response = await apiRequest<StoreSettings>('/admin/settings', {
    method: 'PATCH',
    body: JSON.stringify(input),
  });
  return response.data;
}

export async function fetchAdminCustomersDirectory(params?: {
  page?: number;
  limit?: number;
  search?: string;
}): Promise<{ data: AdminCustomerRow[]; meta: PaginationMeta }> {
  const qs = new URLSearchParams();
  if (params?.page) qs.set('page', String(params.page));
  if (params?.limit) qs.set('limit', String(params.limit));
  if (params?.search?.trim()) qs.set('search', params.search.trim());
  const query = qs.toString() ? `?${qs.toString()}` : '';
  const response = await apiRequest<AdminCustomerRow[]>(
    `/admin/customers${query}`,
  );
  return {
    data: response.data,
    meta: response.meta ?? {
      page: params?.page ?? 1,
      limit: params?.limit ?? 12,
      totalItems: response.data.length,
      totalPages: 1,
    },
  };
}

export async function fetchAdminCustomerDetail(
  customerId: string,
): Promise<AdminCustomerDetail> {
  const response = await apiRequest<AdminCustomerDetail>(
    `/admin/customers/${customerId}`,
  );
  return response.data;
}
