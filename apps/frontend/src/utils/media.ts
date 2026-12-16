import { getApiBaseUrl } from '@/services/api-client';

const BACKEND_ORIGIN = getApiBaseUrl().replace(/\/api\/v\d+$/i, '');
const OUTFIT_ASSET_PATTERN = /\/catalog\/outfit-[^/?#]+\.webp$/i;
const OUTFIT_ASSET_VERSION = 'hd2k';

export function resolveAssetUrl(path: string | null | undefined): string | null {
  if (!path) {
    return null;
  }
  if (/^https?:\/\//i.test(path)) {
    return path;
  }
  const normalized = path.startsWith('/') ? path : `/${path}`;
  const versioned = OUTFIT_ASSET_PATTERN.test(normalized)
    ? `${normalized}?v=${OUTFIT_ASSET_VERSION}`
    : normalized;
  return `${BACKEND_ORIGIN}${versioned}`;
}
