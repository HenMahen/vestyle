import { useState } from 'react';
import type { CutoutMode } from '@/utils/image-cutout';

export type StudioPreviewKind =
  | 'tops'
  | 'bottoms'
  | 'accessories'
  | 'shoes'
  | 'outfit';

interface AdminImageStudioPreviewProps {
  imageUrl: string | null;
  kind: StudioPreviewKind;
  label?: string;
  accessoryHint?: string;
  cutoutMode: CutoutMode;
  isProcessing: boolean;
  aiProgress: number | null;
  canRunCutout: boolean;
  onSelectCutoutMode: (mode: CutoutMode) => void;
}

function PreviewTopHanger() {
  return (
    <svg
      width={108}
      height={50}
      viewBox="0 0 120 54"
      fill="none"
      aria-hidden="true"
      className="relative z-20 -mb-3 shrink-0"
    >
      <path
        d="M60 3.5 C64.2 3.5 67 6.3 67 10.2 C67 13.6 64.6 15.6 61.5 17.5 C60.4 18.2 60 19.3 60 21.5 L60 25"
        stroke="#8C9099"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      <path
        d="M60 25 C69 25.5 98 38 113 45.2 C115.6 46.5 114.8 50.8 111.5 50.8 L8.5 50.8 C5.2 50.8 4.4 46.5 7 45.2 C22 38 51 25.5 60 25 Z"
        fill="#4A372B"
      />
      <path
        d="M60 27.6 C68 28.2 96 40.4 110.5 46.6"
        stroke="rgba(255,244,230,0.22)"
        strokeWidth="1.2"
        strokeLinecap="round"
      />
    </svg>
  );
}

function PreviewBottomClipHanger() {
  return (
    <svg
      width={116}
      height={46}
      viewBox="0 0 128 48"
      fill="none"
      aria-hidden="true"
      className="relative z-20 -mb-1.5 shrink-0"
    >
      <path
        d="M64 3 C68.2 3 71 5.6 71 9.4 C71 12.6 68.6 14.5 65.5 16.4 C64.4 17 64 18.2 64 20.5 L64 26"
        stroke="#8C9099"
        strokeWidth="2.3"
        strokeLinecap="round"
      />
      <rect x="10" y="25" width="108" height="8" rx="3" fill="#4A372B" />
      <rect x="20" y="31" width="9" height="14" rx="1.8" fill="#A0A5B0" />
      <rect x="99" y="31" width="9" height="14" rx="1.8" fill="#A0A5B0" />
    </svg>
  );
}

const KIND_BADGE: Record<StudioPreviewKind, string> = {
  tops: '3D Hanging Rail Preview',
  bottoms: '3D Clip Hanger Preview',
  accessories: '3D Recessed Plaster Alcove Preview',
  shoes: '3D Sculpted Walnut Shelf Preview',
  outfit: 'Try the Look 3D Stage Preview',
};

export function AdminImageStudioPreview({
  imageUrl,
  kind,
  label,
  accessoryHint,
  cutoutMode,
  isProcessing,
  aiProgress,
  canRunCutout,
  onSelectCutoutMode,
}: AdminImageStudioPreviewProps) {
  const [angled3d, setAngled3d] = useState(false);

  return (
    <div className="border border-outline bg-surface-container-lowest">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-outline bg-surface px-3.5 py-2.5">
        <div className="flex items-center gap-2">
          <span className="h-2 w-2 rounded-full bg-primary" aria-hidden="true" />
          <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-on-surface">
            {KIND_BADGE[kind]}
          </span>
        </div>

        {(kind === 'tops' || kind === 'bottoms') && imageUrl ? (
          <button
            type="button"
            onClick={() => setAngled3d((prev) => !prev)}
            className="border border-outline bg-surface-container-lowest px-2.5 py-1 text-[10px] font-medium uppercase tracking-[0.06em] text-on-surface-variant transition-colors hover:border-on-surface hover:text-on-surface"
          >
            {angled3d ? 'Front View' : 'Test 3D Angle'}
          </button>
        ) : accessoryHint ? (
          <span className="bg-surface-container-low px-2 py-0.5 text-[10px] font-medium uppercase tracking-[0.06em] text-on-surface-variant">
            {accessoryHint}
          </span>
        ) : null}
      </div>

      {/* Contextual Stage */}
      <div
        className={`relative flex min-h-[260px] w-full flex-col items-center justify-center overflow-hidden p-4 ${
          kind === 'shoes' || kind === 'accessories'
            ? 'boutique-wall-stage text-on-surface'
            : kind === 'outfit'
              ? 'bg-white'
              : 'bg-[radial-gradient(circle_at_50%_20%,#FFFFFF_0%,#F6F6F7_100%)]'
        }`}
      >
        {/* Brushed Chrome Hanging Rail Bar for Tops & Bottoms */}
        {(kind === 'tops' || kind === 'bottoms') && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-4 top-6 h-[7px] rounded-full bg-[linear-gradient(180deg,#E6E8EC_0%,#B7BBC4_48%,#8C919B_100%)] shadow-[0_2px_6px_rgba(16,18,24,0.16)]"
          />
        )}

        {!imageUrl ? (
          <div className="flex flex-col items-center gap-2 text-center">
            <span
              className="material-symbols-outlined text-[30px] text-on-surface-variant/60"
              aria-hidden="true"
            >
              {kind === 'outfit'
                ? 'accessibility_new'
                : kind === 'shoes'
                  ? 'footprint'
                  : 'checkroom'}
            </span>
            <p className="max-w-[230px] text-[12px] text-on-surface-variant">
              Upload a photo above to preview it live in{' '}
              <span className="font-medium text-on-surface">
                {KIND_BADGE[kind]}
              </span>
              .
            </p>
          </div>
        ) : (
          <div className="relative flex w-full flex-col items-center justify-center">
            {kind === 'tops' ? (
              <div
                className="flex flex-col items-center pt-1"
                style={{ perspective: '900px' }}
              >
                <PreviewTopHanger />
                <img
                  src={imageUrl}
                  alt={label || 'Top 3D preview'}
                  width={210}
                  height={210}
                  style={{
                    transform: angled3d
                      ? 'rotateY(-30deg) scale(0.95)'
                      : 'rotateY(0deg) scale(1)',
                  }}
                  className="max-h-[210px] w-auto max-w-[210px] object-contain drop-shadow-[0_14px_16px_rgba(16,18,24,0.16)] transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]"
                />
              </div>
            ) : kind === 'bottoms' ? (
              <div
                className="flex flex-col items-center pt-1"
                style={{ perspective: '900px' }}
              >
                <PreviewBottomClipHanger />
                <img
                  src={imageUrl}
                  alt={label || 'Bottom 3D preview'}
                  width={190}
                  height={215}
                  style={{
                    transform: angled3d
                      ? 'rotateY(-22deg) scale(0.95)'
                      : 'rotateY(0deg) scale(1)',
                  }}
                  className="max-h-[215px] w-auto max-w-[190px] object-contain drop-shadow-[0_14px_16px_rgba(16,18,24,0.16)] transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]"
                />
              </div>
            ) : kind === 'shoes' ? (
              <div className="shoe-bay-hover relative flex w-full max-w-[260px] flex-col items-center pt-2 pb-1">
                <div className="relative z-10 -mb-[10px] flex h-[168px] w-full items-end justify-center pb-1">
                  <div
                    aria-hidden="true"
                    className="shoe-sole-shadow pointer-events-none absolute bottom-1 left-1/2 h-3.5 w-[70%] -translate-x-1/2 rounded-full"
                  />
                  <img
                    src={imageUrl}
                    alt={label || 'Shoe 3D walnut shelf preview'}
                    width={210}
                    height={155}
                    className="shoe-item-3d relative z-10 max-h-[155px] w-auto max-w-[210px] object-contain object-bottom"
                  />
                </div>
                <div aria-hidden="true" className="shoe-shelf-plank-wrap">
                  <div className="shoe-shelf-top-plane" />
                  <div className="shoe-shelf-front-edge" />
                </div>
              </div>
            ) : kind === 'accessories' ? (
              <div className="alcove-niche-3d mannequin-slot relative flex h-[230px] w-[195px] flex-col justify-between overflow-hidden rounded-2xl border border-[#D4CFC4]">
                <div className="relative z-10 flex flex-1 items-end justify-center px-4 pt-6 pb-1">
                  <div
                    aria-hidden="true"
                    className="shoe-sole-shadow pointer-events-none absolute bottom-0.5 left-1/2 h-3 w-[60%] -translate-x-1/2 rounded-full"
                  />
                  <img
                    src={imageUrl}
                    alt={label || 'Accessory 3D alcove preview'}
                    width={160}
                    height={168}
                    className="mannequin-bust relative z-10 max-h-[168px] w-auto max-w-[160px] object-contain object-bottom"
                  />
                </div>
                <div aria-hidden="true" className="w-full shrink-0">
                  <div className="alcove-plinth-top" />
                  <div className="alcove-plinth-front" />
                </div>
              </div>
            ) : kind === 'outfit' ? (
              <div className="relative flex h-[285px] w-full flex-col items-center justify-end pb-3">
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute bottom-2 left-1/2 h-5 w-36 -translate-x-1/2 rounded-full bg-[radial-gradient(ellipse_at_center,rgba(16,18,24,0.22)_0%,rgba(16,18,24,0.08)_46%,rgba(16,18,24,0)_74%)]"
                />
                <img
                  src={imageUrl}
                  alt={label || 'Outfit 3D stage preview'}
                  width={220}
                  height={268}
                  className="relative z-10 max-h-[268px] w-auto max-w-[220px] object-contain object-bottom"
                />
              </div>
            ) : (
              <div className="flex h-[220px] w-full items-center justify-center">
                <img
                  src={imageUrl}
                  alt={label || 'Product studio preview'}
                  width={215}
                  height={205}
                  className="max-h-[205px] w-auto max-w-[215px] object-contain"
                />
              </div>
            )}
          </div>
        )}

        {isProcessing ? (
          <div className="absolute inset-0 z-30 flex flex-col items-center justify-center gap-2 bg-surface-container-lowest/92 px-6 text-center">
            <span className="text-[12px] font-semibold uppercase tracking-[0.08em] text-on-surface">
              {aiProgress !== null
                ? `AI Removing Background... ${aiProgress}%`
                : 'Processing WebP Cutout...'}
            </span>
            {aiProgress !== null ? (
              <div className="h-1.5 w-44 overflow-hidden bg-surface-container">
                <div
                  className="h-full bg-primary transition-[width] duration-200"
                  style={{ width: `${aiProgress}%` }}
                />
              </div>
            ) : null}
          </div>
        ) : null}
      </div>

      {/* Hybrid Cutout Controls */}
      {canRunCutout && imageUrl ? (
        <div className="flex flex-col gap-2 border-t border-outline bg-surface px-3.5 py-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[10px] font-semibold uppercase tracking-[0.08em] text-on-surface-variant">
              Background Cutout &amp; WebP
            </span>
            <span className="text-[10px] text-on-surface-variant">
              Auto-exported to .webp
            </span>
          </div>

          <div className="grid grid-cols-3 gap-1.5">
            {(
              [
                {
                  id: 'instant',
                  label: 'Instant Cutout',
                  hint: 'Fast, solid/white bg',
                },
                {
                  id: 'ai',
                  label: 'AI Cutout',
                  hint: 'Any messy background',
                },
                {
                  id: 'original',
                  label: 'Original',
                  hint: 'Keep backdrop (.webp)',
                },
              ] as const
            ).map((opt) => {
              const active = cutoutMode === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  disabled={isProcessing}
                  onClick={() => onSelectCutoutMode(opt.id)}
                  title={opt.hint}
                  className={`min-h-9 border px-2 py-1.5 text-[11px] font-medium transition-colors disabled:opacity-50 ${
                    active
                      ? 'border-primary bg-primary text-on-primary'
                      : 'border-outline bg-surface-container-lowest text-on-surface hover:border-on-surface'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>
      ) : null}
    </div>
  );
}
