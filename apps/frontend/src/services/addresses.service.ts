import { apiRequest } from './api-client';
import type { AddressItem, CreateAddressInput } from '@/types/customer.types';

export async function fetchMyAddresses(): Promise<AddressItem[]> {
  const response = await apiRequest<AddressItem[]>('/addresses');
  return response.data;
}

export async function createAddress(
  input: CreateAddressInput,
): Promise<AddressItem> {
  const response = await apiRequest<AddressItem>('/addresses', {
    method: 'POST',
    body: JSON.stringify(input),
  });
  return response.data;
}

export async function updateAddress(
  id: string,
  input: Partial<CreateAddressInput>,
): Promise<AddressItem> {
  const response = await apiRequest<AddressItem>(`/addresses/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(input),
  });
  return response.data;
}

export async function setDefaultAddress(id: string): Promise<AddressItem> {
  const response = await apiRequest<AddressItem>(`/addresses/${id}/default`, {
    method: 'PATCH',
  });
  return response.data;
}

export async function deleteAddress(id: string): Promise<{ id: string }> {
  const response = await apiRequest<{ id: string }>(`/addresses/${id}`, {
    method: 'DELETE',
  });
  return response.data;
}
