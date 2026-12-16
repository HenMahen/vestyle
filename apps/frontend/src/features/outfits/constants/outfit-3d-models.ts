export interface Outfit3DModelConfig {
  /** Public URL path under apps/frontend/public/models/ */
  glbUrl: string;
  /** Exact filename expected inside apps/frontend/public/models/ */
  fileName: string;
  /** Source 2D lookbook photo path to upload to Tripo3D / Meshy.ai */
  sourcePhotoPath: string;
  /** Default initial camera Y rotation in radians (0 faces +Z) */
  initialYaw?: number;
}

/**
 * Curated 3D .glb models for Try the Look Full Screen inspection.
 * Currently enabled for the first 2 flagship Looks.
 * Drop the generated .glb files from Tripo3D / Meshy.ai into apps/frontend/public/models/.
 */
export const OUTFIT_3D_MODELS: Record<string, Outfit3DModelConfig> = {
  'ivory-silk-look': {
    glbUrl: '/models/heather-knit-edit.glb',
    fileName: 'heather-knit-edit.glb',
    sourcePhotoPath: 'apps/frontend/public/images/catalog/outfit-ivory-silk-look.webp',
    initialYaw: 0,
  },
  'charcoal-tailoring': {
    glbUrl: '/models/midnight-oxford-edit.glb',
    fileName: 'midnight-oxford-edit.glb',
    sourcePhotoPath: 'apps/frontend/public/images/catalog/outfit-charcoal-tailoring.webp',
    initialYaw: 0,
  },
};

export function getOutfit3DModelConfig(
  slug: string,
): Outfit3DModelConfig | null {
  return OUTFIT_3D_MODELS[slug] ?? null;
}
