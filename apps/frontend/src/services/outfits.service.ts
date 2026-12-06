import { apiRequest } from './api-client';
import type { GenderTag, OutfitDetail } from '@/types/admin-analytics.types';
import type { ProductStatus } from '@/types/product.types';

export async function fetchPublicOutfits(params?: {
  genderTag?: GenderTag;
}): Promise<OutfitDetail[]> {
  const qs = params?.genderTag ? `?genderTag=${params.genderTag}` : '';
  const response = await apiRequest<OutfitDetail[]>(`/outfits${qs}`);
  return response.data;
}

export async function fetchPublicOutfit(idOrSlug: string): Promise<OutfitDetail> {
  const response = await apiRequest<OutfitDetail>(`/outfits/${idOrSlug}`);
  return response.data;
}

export async function fetchAdminOutfits(params?: {
  genderTag?: GenderTag;
  status?: ProductStatus;
}): Promise<OutfitDetail[]> {
  const qs = new URLSearchParams();
  if (params?.genderTag) qs.set('genderTag', params.genderTag);
  if (params?.status) qs.set('status', params.status);
  const query = qs.toString() ? `?${qs.toString()}` : '';
  const response = await apiRequest<OutfitDetail[]>(`/admin/outfits${query}`);
  return response.data;
}

export async function createOutfit(input: {
  name: string;
  description?: string;
  genderTag: GenderTag;
  status?: ProductStatus;
  productIds: string[];
}): Promise<OutfitDetail> {
  const response = await apiRequest<OutfitDetail>('/outfits', {
    method: 'POST',
    body: JSON.stringify(input),
  });
  return response.data;
}

export async function updateOutfit(
  id: string,
  input: {
    name?: string;
    description?: string;
    genderTag?: GenderTag;
    status?: ProductStatus;
    productIds?: string[];
  },
): Promise<OutfitDetail> {
  const response = await apiRequest<OutfitDetail>(`/outfits/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(input),
  });
  return response.data;
}

export async function uploadOutfitCoverImage(
  id: string,
  file: File,
): Promise<OutfitDetail> {
  const formData = new FormData();
  formData.append('file', file);
  const response = await apiRequest<OutfitDetail>(`/outfits/${id}/cover-image`, {
    method: 'POST',
    body: formData,
  });
  return response.data;
}

export async function deleteOutfit(id: string): Promise<{ id: string }> {
  const response = await apiRequest<{ id: string }>(`/outfits/${id}`, {
    method: 'DELETE',
  });
  return response.data;
}
