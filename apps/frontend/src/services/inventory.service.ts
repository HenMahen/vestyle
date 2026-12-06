import { apiRequest } from './api-client';
import type { ApiSuccessResponse } from '@/types/api.types';
import type { InventoryItem } from '@/types/product.types';

export interface InventoryQueryParams {
  page?: number;
  limit?: number;
  search?: string;
  lowStock?: boolean;
  outOfStock?: boolean;
  productId?: string;
}

export async function fetchInventory(
  params: InventoryQueryParams = {},
): Promise<ApiSuccessResponse<InventoryItem[]>> {
  const qs = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== '' && value !== null) {
      qs.set(key, String(value));
    }
  }
  const suffix = qs.toString() ? `?${qs.toString()}` : '';
  return apiRequest<InventoryItem[]>(`/inventory${suffix}`);
}

export async function fetchLowStockInventory(): Promise<InventoryItem[]> {
  const response = await apiRequest<InventoryItem[]>('/inventory/low-stock');
  return response.data;
}

export async function adjustInventoryStock(
  variantId: string,
  quantity: number,
  reason?: string,
  note?: string,
): Promise<{
  variantId: string;
  sku: string;
  stockOnHand: number;
  stockReserved: number;
  availableStock: number;
  status: 'IN_STOCK' | 'LOW_STOCK' | 'OUT_OF_STOCK';
}> {
  const response = await apiRequest<{
    variantId: string;
    sku: string;
    stockOnHand: number;
    stockReserved: number;
    availableStock: number;
    status: 'IN_STOCK' | 'LOW_STOCK' | 'OUT_OF_STOCK';
  }>(`/inventory/${variantId}/adjust`, {
    method: 'PATCH',
    body: JSON.stringify({ quantity, reason, note }),
  });
  return response.data;
}
