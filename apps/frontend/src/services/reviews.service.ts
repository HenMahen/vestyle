import { apiRequest } from './api-client';
import type { PaginationMeta } from '@/types/api.types';
import type { ReviewItem, ReviewReplyItem } from '@/types/admin-analytics.types';

export interface ProductReviewsMeta extends PaginationMeta {
  averageRating: number;
  totalReviews: number;
}

export async function fetchProductReviews(
  productId: string,
  params?: {
    page?: number;
    limit?: number;
    rating?: number;
    sortBy?: 'newest' | 'highest' | 'lowest';
  },
): Promise<{ data: ReviewItem[]; meta: ProductReviewsMeta }> {
  const qs = new URLSearchParams();
  if (params?.page) qs.set('page', String(params.page));
  if (params?.limit) qs.set('limit', String(params.limit));
  if (params?.rating) qs.set('rating', String(params.rating));
  if (params?.sortBy) qs.set('sortBy', params.sortBy);
  const query = qs.toString() ? `?${qs.toString()}` : '';
  const response = await apiRequest<ReviewItem[]>(
    `/products/${productId}/reviews${query}`,
  );
  const meta = (response.meta ?? {
    page: 1,
    limit: 10,
    totalItems: response.data.length,
    totalPages: 1,
    averageRating: 0,
    totalReviews: response.data.length,
  }) as ProductReviewsMeta;
  return { data: response.data, meta };
}

export async function fetchAdminReviews(params?: {
  page?: number;
  limit?: number;
  rating?: number;
  search?: string;
  unrepliedOnly?: boolean;
}): Promise<{ data: ReviewItem[]; meta: PaginationMeta }> {
  const qs = new URLSearchParams();
  if (params?.page) qs.set('page', String(params.page));
  if (params?.limit) qs.set('limit', String(params.limit));
  if (params?.rating) qs.set('rating', String(params.rating));
  if (params?.search?.trim()) qs.set('search', params.search.trim());
  if (params?.unrepliedOnly) qs.set('unrepliedOnly', 'true');
  const query = qs.toString() ? `?${qs.toString()}` : '';
  const response = await apiRequest<ReviewItem[]>(`/admin/reviews${query}`);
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

export async function createReview(input: {
  orderItemId: string;
  rating: number;
  comment: string;
}): Promise<ReviewItem> {
  const response = await apiRequest<ReviewItem>('/reviews', {
    method: 'POST',
    body: JSON.stringify(input),
  });
  return response.data;
}

export async function updateReview(
  reviewId: string,
  input: { rating?: number; comment?: string },
): Promise<ReviewItem> {
  const response = await apiRequest<ReviewItem>(`/reviews/${reviewId}`, {
    method: 'PATCH',
    body: JSON.stringify(input),
  });
  return response.data;
}

export async function deleteReview(reviewId: string): Promise<{ id: string }> {
  const response = await apiRequest<{ id: string }>(`/reviews/${reviewId}`, {
    method: 'DELETE',
  });
  return response.data;
}

export async function createAdminReply(
  reviewId: string,
  comment: string,
): Promise<ReviewReplyItem> {
  const response = await apiRequest<ReviewReplyItem>(
    `/reviews/${reviewId}/reply`,
    {
      method: 'POST',
      body: JSON.stringify({ comment }),
    },
  );
  return response.data;
}

export async function updateAdminReply(
  reviewId: string,
  comment: string,
): Promise<ReviewReplyItem> {
  const response = await apiRequest<ReviewReplyItem>(
    `/reviews/${reviewId}/reply`,
    {
      method: 'PATCH',
      body: JSON.stringify({ comment }),
    },
  );
  return response.data;
}

export async function deleteAdminReply(reviewId: string): Promise<void> {
  await apiRequest(`/reviews/${reviewId}/reply`, {
    method: 'DELETE',
  });
}
