export type CutoutMode = 'original' | 'instant' | 'ai';

export interface ProcessedImageResult {
  file: File;
  previewUrl: string;
  mode: CutoutMode;
  width: number;
  height: number;
}

const MAX_DIMENSION = 1800;
const HD_WEBP_QUALITY = 0.94;

function toWebpFileName(originalName: string, suffix?: string): string {
  const cleanBase =
    originalName
      .replace(/\.[^.]+$/, '')
      .replace(/[^a-zA-Z0-9_-]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 64) || 'image';
  return suffix ? `${cleanBase}-${suffix}.webp` : `${cleanBase}.webp`;
}

function loadBitmapFromBlob(blob: Blob): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(blob);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('Failed to decode image file.'));
    };
    img.src = url;
  });
}

function canvasToWebpBlob(
  canvas: HTMLCanvasElement,
  quality = HD_WEBP_QUALITY,
): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) {
          resolve(blob);
        } else {
          reject(new Error('Browser failed to encode WebP image.'));
        }
      },
      'image/webp',
      quality,
    );
  });
}

function trimTransparentCanvas(
  source: HTMLCanvasElement,
  paddingPx = 12,
): HTMLCanvasElement {
  const ctx = source.getContext('2d', { willReadFrequently: true });
  if (!ctx) return source;
  const { width, height } = source;
  const data = ctx.getImageData(0, 0, width, height).data;

  let minX = width;
  let minY = height;
  let maxX = -1;
  let maxY = -1;

  for (let y = 0; y < height; y += 1) {
    const rowOffset = y * width * 4;
    for (let x = 0; x < width; x += 1) {
      const alpha = data[rowOffset + x * 4 + 3];
      if (alpha > 18) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }

  if (maxX < minX || maxY < minY) {
    return source;
  }

  const cropW = maxX - minX + 1;
  const cropH = maxY - minY + 1;
  const out = document.createElement('canvas');
  out.width = cropW + paddingPx * 2;
  out.height = cropH + paddingPx * 2;
  const outCtx = out.getContext('2d');
  if (!outCtx) return source;

  outCtx.drawImage(
    source,
    minX,
    minY,
    cropW,
    cropH,
    paddingPx,
    paddingPx,
    cropW,
    cropH,
  );
  return out;
}

function drawScaledToCanvas(
  img: HTMLImageElement,
  maxDim = MAX_DIMENSION,
): HTMLCanvasElement {
  const scale = Math.min(1, maxDim / Math.max(img.naturalWidth, img.naturalHeight));
  const w = Math.max(1, Math.round(img.naturalWidth * scale));
  const h = Math.max(1, Math.round(img.naturalHeight * scale));
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (ctx) {
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, 0, 0, w, h);
  }
  return canvas;
}

/**
 * Converts any uploaded image to an HD WebP file without altering background.
 */
export async function convertImageToWebp(
  file: File,
): Promise<ProcessedImageResult> {
  const img = await loadBitmapFromBlob(file);
  const canvas = drawScaledToCanvas(img);
  const blob = await canvasToWebpBlob(canvas, HD_WEBP_QUALITY);
  const webpFile = new File([blob], toWebpFileName(file.name), {
    type: 'image/webp',
  });
  return {
    file: webpFile,
    previewUrl: URL.createObjectURL(webpFile),
    mode: 'original',
    width: canvas.width,
    height: canvas.height,
  };
}

/**
 * Instant (<0.4s) smart border flood-fill + Sobel contour barrier background removal
 * tuned for white or uniform studio backdrops. Outputs a trimmed RGBA WebP file.
 */
export async function removeSolidBackgroundInstant(
  file: File,
  tolerance = 28,
): Promise<ProcessedImageResult> {
  const img = await loadBitmapFromBlob(file);
  const canvas = drawScaledToCanvas(img, 1600);
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) {
    return convertImageToWebp(file);
  }

  const { width: w, height: h } = canvas;
  const imgData = ctx.getImageData(0, 0, w, h);
  const px = imgData.data;
  const total = w * h;

  // Check if image already has substantial transparency (>15% transparent pixels)
  let alreadyTransparent = 0;
  for (let i = 0; i < total; i += 1) {
    if (px[i * 4 + 3] < 20) alreadyTransparent += 1;
  }
  if (alreadyTransparent / total > 0.15) {
    const trimmed = trimTransparentCanvas(canvas, 10);
    const blob = await canvasToWebpBlob(trimmed, HD_WEBP_QUALITY);
    const webpFile = new File([blob], toWebpFileName(file.name, 'cutout'), {
      type: 'image/webp',
    });
    return {
      file: webpFile,
      previewUrl: URL.createObjectURL(webpFile),
      mode: 'instant',
      width: trimmed.width,
      height: trimmed.height,
    };
  }

  // Sample 4 corner blocks (8x8) to estimate uniform studio backdrop color
  let sumR = 0;
  let sumG = 0;
  let sumB = 0;
  let sampleCount = 0;
  const sampleSize = Math.min(8, Math.floor(Math.min(w, h) / 6));
  const corners: Array<[number, number]> = [
    [0, 0],
    [w - sampleSize, 0],
    [0, h - sampleSize],
    [w - sampleSize, h - sampleSize],
  ];
  for (const [cx, cy] of corners) {
    for (let dy = 0; dy < sampleSize; dy += 1) {
      for (let dx = 0; dx < sampleSize; dx += 1) {
        const idx = ((cy + dy) * w + (cx + dx)) * 4;
        sumR += px[idx];
        sumG += px[idx + 1];
        sumB += px[idx + 2];
        sampleCount += 1;
      }
    }
  }
  const bgR = sumR / Math.max(1, sampleCount);
  const bgG = sumG / Math.max(1, sampleCount);
  const bgB = sumB / Math.max(1, sampleCount);

  // Build grayscale buffer + Sobel edge magnitude to protect white garments on white backdrops
  const luma = new Float32Array(total);
  for (let i = 0; i < total; i += 1) {
    const o = i * 4;
    luma[i] = 0.299 * px[o] + 0.587 * px[o + 1] + 0.114 * px[o + 2];
  }

  const isEdge = new Uint8Array(total);
  for (let y = 1; y < h - 1; y += 1) {
    const row = y * w;
    for (let x = 1; x < w - 1; x += 1) {
      const i = row + x;
      const gx =
        -luma[i - w - 1] +
        luma[i - w + 1] -
        2 * luma[i - 1] +
        2 * luma[i + 1] -
        luma[i + w - 1] +
        luma[i + w + 1];
      const gy =
        -luma[i - w - 1] -
        2 * luma[i - w] -
        luma[i - w + 1] +
        luma[i + w - 1] +
        2 * luma[i + w] +
        luma[i + w + 1];
      if (gx * gx + gy * gy > 1800) {
        isEdge[i] = 1;
      }
    }
  }

  const isNearBg = (idx: number): boolean => {
    if (isEdge[idx]) return false;
    const o = idx * 4;
    const dr = Math.abs(px[o] - bgR);
    const dg = Math.abs(px[o + 1] - bgG);
    const db = Math.abs(px[o + 2] - bgB);
    return Math.max(dr, dg, db) <= tolerance;
  };

  // Fast BFS flood-fill from image borders
  const bgMask = new Uint8Array(total);
  const queue = new Int32Array(total);
  let head = 0;
  let tail = 0;

  const enqueueIfBg = (idx: number) => {
    if (!bgMask[idx] && isNearBg(idx)) {
      bgMask[idx] = 1;
      queue[tail++] = idx;
    }
  };

  for (let x = 0; x < w; x += 1) {
    enqueueIfBg(x);
    enqueueIfBg((h - 1) * w + x);
  }
  for (let y = 0; y < h; y += 1) {
    enqueueIfBg(y * w);
    enqueueIfBg(y * w + (w - 1));
  }

  while (head < tail) {
    const cur = queue[head++];
    const x = cur % w;
    const y = (cur - x) / w;
    if (x > 0) enqueueIfBg(cur - 1);
    if (x < w - 1) enqueueIfBg(cur + 1);
    if (y > 0) enqueueIfBg(cur - w);
    if (y < h - 1) enqueueIfBg(cur + w);
  }

  // Soft 1-pixel anti-aliased edge feathering on boundary pixels touching background
  for (let y = 0; y < h; y += 1) {
    const row = y * w;
    for (let x = 0; x < w; x += 1) {
      const idx = row + x;
      const o = idx * 4;
      if (bgMask[idx]) {
        px[o + 3] = 0;
      } else {
        let bgNeighbors = 0;
        if (x > 0 && bgMask[idx - 1]) bgNeighbors += 1;
        if (x < w - 1 && bgMask[idx + 1]) bgNeighbors += 1;
        if (y > 0 && bgMask[idx - w]) bgNeighbors += 1;
        if (y < h - 1 && bgMask[idx + w]) bgNeighbors += 1;
        if (bgNeighbors > 0) {
          const dist = Math.max(
            Math.abs(px[o] - bgR),
            Math.abs(px[o + 1] - bgG),
            Math.abs(px[o + 2] - bgB),
          );
          if (dist <= tolerance * 1.45) {
            const factor = Math.max(0, Math.min(1, (dist - tolerance * 0.45) / tolerance));
            px[o + 3] = Math.round(px[o + 3] * factor);
          } else {
            px[o + 3] = Math.round(px[o + 3] * (1 - bgNeighbors * 0.14));
          }
        }
      }
    }
  }

  ctx.putImageData(imgData, 0, 0);
  const trimmed = trimTransparentCanvas(canvas, 12);
  const blob = await canvasToWebpBlob(trimmed, HD_WEBP_QUALITY);
  const webpFile = new File([blob], toWebpFileName(file.name, 'cutout'), {
    type: 'image/webp',
  });
  return {
    file: webpFile,
    previewUrl: URL.createObjectURL(webpFile),
    mode: 'instant',
    width: trimmed.width,
    height: trimmed.height,
  };
}

/**
 * Full neural AI background removal directly in the browser via @imgly/background-removal.
 * Dynamically imported on demand so the public storefront bundle stays lightweight.
 */
export async function removeBackgroundWithAI(
  file: File,
  onProgress?: (percent: number) => void,
): Promise<ProcessedImageResult> {
  onProgress?.(5);
  const { removeBackground } = await import('@imgly/background-removal');

  const pngBlob = await removeBackground(file, {
    output: { format: 'image/png', quality: 0.92 },
    progress: (_key: string, current: number, total: number) => {
      if (total > 0) {
        const pct = Math.min(92, Math.max(8, Math.round((current / total) * 85) + 8));
        onProgress?.(pct);
      }
    },
  });

  onProgress?.(95);
  const img = await loadBitmapFromBlob(pngBlob);
  const canvas = drawScaledToCanvas(img, MAX_DIMENSION);
  const trimmed = trimTransparentCanvas(canvas, 12);
  const webpBlob = await canvasToWebpBlob(trimmed, HD_WEBP_QUALITY);
  const webpFile = new File([webpBlob], toWebpFileName(file.name, 'ai-cutout'), {
    type: 'image/webp',
  });
  onProgress?.(100);

  return {
    file: webpFile,
    previewUrl: URL.createObjectURL(webpFile),
    mode: 'ai',
    width: trimmed.width,
    height: trimmed.height,
  };
}
