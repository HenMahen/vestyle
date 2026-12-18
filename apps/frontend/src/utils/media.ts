import { getApiBaseUrl } from '@/services/api-client';

const BACKEND_ORIGIN = getApiBaseUrl().replace(/\/api\/v\d+$/i, '');
const CATALOG_ASSET_PATTERN = /\/catalog\/(?:outfit|prod)-[^/?#]+\.webp$/i;
const CATALOG_ASSET_VERSION = 'hd3';

export function resolveAssetUrl(path: string | null | undefined): string | null {
  if (!path) {
    return null;
  }
  if (/^https?:\/\//i.test(path)) {
    return path;
  }
  const normalized = path.startsWith('/') ? path : `/${path}`;
  const versioned = CATALOG_ASSET_PATTERN.test(normalized)
    ? `${normalized}?v=${CATALOG_ASSET_VERSION}`
    : normalized;
  return `${BACKEND_ORIGIN}${versioned}`;
}
