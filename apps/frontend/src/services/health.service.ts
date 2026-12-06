import { apiRequest } from './api-client';
import type { HealthData } from '@/types/api.types';

export async function fetchHealthStatus(): Promise<HealthData> {
  const response = await apiRequest<HealthData>('/health', {
    method: 'GET',
  });
  return response.data;
}
