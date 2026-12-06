import { getApiBaseUrl } from '@/services/api-client';

const BACKEND_ORIGIN = getApiBaseUrl().replace(/\/api\/v\d+$/i, '');

export function resolveAssetUrl(path: string | null | undefined): string | null {
  if (!path) {
    return null;
  }
  if (/^https?:\/\//i.test(path)) {
    return path;
  }
  const normalized = path.startsWith('/') ? path : `/${path}`;
  return `${BACKEND_ORIGIN}${normalized}`;
}
