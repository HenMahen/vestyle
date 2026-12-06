import { apiRequest } from './api-client';
import type { ApiSuccessResponse } from '@/types/api.types';
import type {
  CategoryTreeItem,
  ProductImage,
  ProductItem,
  ProductQueryParams,
  ProductStatus,
  ProductVariant,
} from '@/types/product.types';

function toQueryString(params: ProductQueryParams): string {
  const qs = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== '' && value !== null) {
      qs.set(key, String(value));
    }
  }
  const str = qs.toString();
  return str ? `?${str}` : '';
}

export async function fetchCategories(): Promise<CategoryTreeItem[]> {
  const response = await apiRequest<CategoryTreeItem[]>('/categories');
  return response.data;
}

export async function fetchPublicProducts(
  params: ProductQueryParams = {},
): Promise<ApiSuccessResponse<ProductItem[]>> {
  return apiRequest<ProductItem[]>(`/products${toQueryString(params)}`);
}

export async function fetchPublicProductDetail(
  idOrSlug: string,
): Promise<ProductItem> {
  const response = await apiRequest<ProductItem>(
    `/products/${encodeURIComponent(idOrSlug)}`,
  );
  return response.data;
}

export async function fetchAdminProducts(
  params: ProductQueryParams = {},
): Promise<ApiSuccessResponse<ProductItem[]>> {
  return apiRequest<ProductItem[]>(`/admin/products${toQueryString(params)}`);
}

export async function fetchAdminProductDetail(
  id: string,
): Promise<ProductItem> {
  const response = await apiRequest<ProductItem>(`/admin/products/${id}`);
  return response.data;
}

export interface CreateProductInput {
  name: string;
  description: string;
  categoryId: string;
  subcategoryId: string;
  price: number;
  status?: ProductStatus;
  sku?: string;
  initialStock?: number;
}

export async function createProduct(
  input: CreateProductInput,
): Promise<ProductItem> {
  const response = await apiRequest<ProductItem>('/products', {
    method: 'POST',
    body: JSON.stringify(input),
  });
  return response.data;
}

export async function updateProduct(
  id: string,
  input: Partial<Omit<CreateProductInput, 'sku' | 'initialStock'>>,
): Promise<ProductItem> {
  const response = await apiRequest<ProductItem>(`/products/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(input),
  });
  return response.data;
}

export async function updateProductStatus(
  id: string,
  status: ProductStatus,
): Promise<{ id: string; status: ProductStatus }> {
  const response = await apiRequest<{ id: string; status: ProductStatus }>(
    `/products/${id}/status`,
    {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    },
  );
  return response.data;
}

export async function deleteOrArchiveProduct(
  id: string,
): Promise<{ id: string; status: ProductStatus; archived: boolean }> {
  const response = await apiRequest<{
    id: string;
    status: ProductStatus;
    archived: boolean;
  }>(`/products/${id}`, {
    method: 'DELETE',
  });
  return response.data;
}

export interface CreateVariantInput {
  sku?: string;
  size?: string;
  color?: string;
  price?: number;
  stockOnHand: number;
}

export async function createProductVariant(
  productId: string,
  input: CreateVariantInput,
): Promise<ProductVariant> {
  const response = await apiRequest<ProductVariant>(
    `/products/${productId}/variants`,
    {
      method: 'POST',
      body: JSON.stringify(input),
    },
  );
  return response.data;
}

export async function deleteProductVariant(
  productId: string,
  variantId: string,
): Promise<{ id: string; disabled: boolean }> {
  const response = await apiRequest<{ id: string; disabled: boolean }>(
    `/products/${productId}/variants/${variantId}`,
    {
      method: 'DELETE',
    },
  );
  return response.data;
}

export async function uploadProductImages(
  productId: string,
  files: File[],
): Promise<ProductImage[]> {
  const formData = new FormData();
  for (const file of files) {
    formData.append('files', file);
  }
  const response = await apiRequest<ProductImage[]>(
    `/products/${productId}/images`,
    {
      method: 'POST',
      body: formData,
    },
  );
  return response.data;
}

export async function setPrimaryProductImage(
  productId: string,
  imageId: string,
): Promise<ProductImage> {
  const response = await apiRequest<ProductImage>(
    `/products/${productId}/images/${imageId}/primary`,
    {
      method: 'PATCH',
    },
  );
  return response.data;
}

export async function deleteProductImage(
  productId: string,
  imageId: string,
): Promise<{ id: string }> {
  const response = await apiRequest<{ id: string }>(
    `/products/${productId}/images/${imageId}`,
    {
      method: 'DELETE',
    },
  );
  return response.data;
}
