import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link } from 'react-router-dom';
import type { ProductItem } from '@/types/product.types';
import { resolveColorHex } from '@/utils/color-swatch';
import { formatIDR } from '@/utils/currency';
import { resolveAssetUrl } from '@/utils/media';

interface TopsHangingRailProps {
  products: ProductItem[];
  onQuickView: (product: ProductItem) => void;
}

interface RailGarmentStyle {
  cutoutSrc: string;
  /** Height in px when centered on desktop */
  heightPx: number;
  /** Pulls garment top upward to nestle naturally onto the wooden hanger shoulders */
  collarPullPx: number;
  /** Hanger width proportional to shoulder span */
  hangerWidthPx: number;
}

const RAIL_CUTOUT_MAP: Record<string, RailGarmentStyle> = {
  'navy-wool-blazer': {
    cutoutSrc: '/images/rail/tops/navy-wool-blazer.webp',
    heightPx: 300,
    collarPullPx: 14,
    hangerWidthPx: 108,
  },
  'raw-silk-shirt': {
    cutoutSrc: '/images/rail/tops/raw-silk-shirt.webp',
    heightPx: 295,
    collarPullPx: 14,
    hangerWidthPx: 104,
  },
  'espresso-cardigan': {
    cutoutSrc: '/images/rail/tops/espresso-cardigan.webp',
    heightPx: 295,
    collarPullPx: 16,
    hangerWidthPx: 106,
  },
  'houndstooth-off-shoulder-dress': {
    cutoutSrc: '/images/rail/tops/houndstooth-off-shoulder-dress.webp',
    heightPx: 332,
    collarPullPx: 12,
    hangerWidthPx: 112,
  },
  'tailored-black-wool-overcoat': {
    cutoutSrc: '/images/rail/tops/tailored-black-wool-overcoat.webp',
    heightPx: 356,
    collarPullPx: 14,
    hangerWidthPx: 108,
  },
  'ivory-ribbed-turtleneck': {
    cutoutSrc: '/images/rail/tops/ivory-ribbed-turtleneck.webp',
    heightPx: 274,
    collarPullPx: 16,
    hangerWidthPx: 94,
  },
  'asymmetric-tie-waist-top': {
    cutoutSrc: '/images/rail/tops/asymmetric-tie-waist-top.webp',
    heightPx: 310,
    collarPullPx: 12,
    hangerWidthPx: 98,
  },
  'washed-charcoal-zip-blouson': {
    cutoutSrc: '/images/rail/tops/washed-charcoal-zip-blouson.webp',
    heightPx: 288,
    collarPullPx: 14,
    hangerWidthPx: 114,
  },
  'off-shoulder-cream-knit-top': {
    cutoutSrc: '/images/rail/tops/off-shoulder-cream-knit-top.webp',
    heightPx: 266,
    collarPullPx: 12,
    hangerWidthPx: 104,
  },
  'navy-half-zip-knit-polo': {
    cutoutSrc: '/images/rail/tops/navy-half-zip-knit-polo.webp',
    heightPx: 286,
    collarPullPx: 14,
    hangerWidthPx: 108,
  },
  'heather-off-shoulder-knit': {
    cutoutSrc: '/images/rail/tops/heather-off-shoulder-knit.webp',
    heightPx: 294,
    collarPullPx: 14,
    hangerWidthPx: 112,
  },
  'midnight-navy-oxford-shirt': {
    cutoutSrc: '/images/rail/tops/midnight-navy-oxford-shirt.webp',
    heightPx: 298,
    collarPullPx: 14,
    hangerWidthPx: 106,
  },
  'sky-blue-poplin-knit-shirt': {
    cutoutSrc: '/images/rail/tops/sky-blue-poplin-knit-shirt.webp',
    heightPx: 300,
    collarPullPx: 14,
    hangerWidthPx: 112,
  },
  'matte-black-harrington-jacket': {
    cutoutSrc: '/images/rail/tops/matte-black-harrington-jacket.webp',
    heightPx: 292,
    collarPullPx: 14,
    hangerWidthPx: 114,
  },
};

function BoutiqueHanger({
  widthPx,
  isCentered,
}: {
  widthPx: number;
  isCentered: boolean;
}) {
  return (
    <svg
      width={widthPx}
      height={54}
      viewBox="0 0 120 54"
      fill="none"
      aria-hidden="true"
      className="pointer-events-none relative z-20 shrink-0 overflow-visible"
    >
      <defs>
        <linearGradient id="rail-wood-grad" x1="0" y1="24" x2="0" y2="52" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#6D4B34" />
          <stop offset="48%" stopColor="#4F3422" />
          <stop offset="100%" stopColor="#321F13" />
        </linearGradient>
        <linearGradient id="rail-hook-grad" x1="52" y1="0" x2="68" y2="26" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#E4E7EC" />
          <stop offset="45%" stopColor="#9DA4B0" />
          <stop offset="100%" stopColor="#5D6470" />
        </linearGradient>
      </defs>

      {/* Brushed Chrome Hook Looping Directly Over the Rail Bar */}
      <path
        d="M60 27 L60 20 C60 15.5 67.5 14 67.5 8.5 C67.5 4.2 64.2 1.8 60 1.8 C55.9 1.8 53 4.3 53 7.6"
        stroke="url(#rail-hook-grad)"
        strokeWidth="2.8"
        strokeLinecap="round"
      />
      {/* Metallic Hook Collar Ferrule */}
      <rect x="57.8" y="22.5" width="4.4" height="5.5" rx="1.5" fill="#8B929E" />

      {/* Sculpted Dark Walnut Wooden Hanger Arms */}
      <path
        d="M60 27 C52 27.5 22 40.5 7 47 C4.2 48.2 4.6 52 8 52 L112 52 C115.4 52 115.8 48.2 113 47 C98 40.5 68 27.5 60 27 Z"
        fill="url(#rail-wood-grad)"
        opacity={isCentered ? 1 : 0.94}
      />
      {/* Subtle Top Specular Edge on Wood */}
      <path
        d="M60 28.4 C52 29 24 41.2 9.5 47.4"
        stroke="rgba(255,244,230,0.28)"
        strokeWidth="1.2"
        strokeLinecap="round"
      />
      <path
        d="M60 28.4 C68 29 96 41.2 110.5 47.4"
        stroke="rgba(255,244,230,0.18)"
        strokeWidth="1.2"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function TopsHangingRail({
  products,
  onQuickView,
}: TopsHangingRailProps) {
  const initialIndex = useMemo(() => {
    if (products.length <= 1) return 0;
    return Math.floor(products.length / 2);
  }, [products.length]);

  const [activeIndex, setActiveIndex] = useState(initialIndex);
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);
  const [isFocused, setIsFocused] = useState(false);
  const [activeAngleIdx, setActiveAngleIdx] = useState(0);
  const [selectedColor, setSelectedColor] = useState<string | null>(null);
  const [dragOffsetPx, setDragOffsetPx] = useState(0);
  const [isDragging, setIsDragging] = useState(false);

  const stageRef = useRef<HTMLDivElement | null>(null);
  const dragStateRef = useRef<{
    pointerId: number | null;
    startX: number;
    lastX: number;
    moved: boolean;
  }>({ pointerId: null, startX: 0, lastX: 0, moved: false });
  const wheelCooldownRef = useRef<number>(0);

  // Clamp activeIndex cleanly when category/gender filters narrow products
  useEffect(() => {
    setActiveIndex((prev) => {
      if (products.length === 0) return 0;
      if (prev >= products.length) {
        return Math.floor(products.length / 2);
      }
      return prev;
    });
    setIsFocused(false);
  }, [products.length]);

  const stepBy = useCallback(
    (delta: number) => {
      if (products.length === 0) return;
      setActiveIndex((prev) =>
        Math.max(0, Math.min(products.length - 1, prev + delta)),
      );
      setActiveAngleIdx(0);
    },
    [products.length],
  );

  // Reset angle and sync default color whenever active garment changes
  useEffect(() => {
    setActiveAngleIdx(0);
    const current = products[Math.min(activeIndex, products.length - 1)];
    if (!current) {
      setSelectedColor(null);
      return;
    }
    const firstColor =
      current.variants.find((v) => v.availableStock > 0)?.color ??
      current.variants[0]?.color ??
      null;
    setSelectedColor(firstColor);
  }, [activeIndex, products]);

  // Lock body scroll while Stage 2 viewport focus modal is open
  useEffect(() => {
    if (!isFocused) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [isFocused]);

  // Keyboard arrow navigation & Escape to exit focused view
  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (
        event.target instanceof HTMLInputElement ||
        event.target instanceof HTMLTextAreaElement ||
        event.target instanceof HTMLSelectElement
      ) {
        return;
      }
      if (event.key === 'Escape' && isFocused) {
        setIsFocused(false);
        return;
      }
      if (event.key === 'ArrowRight') {
        stepBy(1);
      } else if (event.key === 'ArrowLeft') {
        stepBy(-1);
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [stepBy, isFocused]);

  const clampedActive =
    products.length > 0 ? Math.min(activeIndex, products.length - 1) : 0;
  const activeProduct = products[clampedActive] ?? null;

  // Ordered images for focused garment (primary first) so FRONT | BACK toggle works cleanly when >= 2 images exist
  const focusedOrderedImages = useMemo(() => {
    if (!activeProduct) return [];
    const imgs = [...activeProduct.images];
    imgs.sort((a, b) => Number(b.isPrimary) - Number(a.isPrimary));
    return imgs;
  }, [activeProduct]);

  const focusedColors = useMemo(() => {
    if (!activeProduct) return [];
    return Array.from(
      new Set(
        activeProduct.variants
          .map((v) => v.color)
          .filter((c): c is string => Boolean(c)),
      ),
    );
  }, [activeProduct]);

  if (!activeProduct) {
    return null;
  }

  // Continuous virtual index while dragging so garments rotate smoothly into 0deg as they pass center
  const dragSlotDelta = -dragOffsetPx / 130;
  const virtualIndex = Math.max(
    -0.45,
    Math.min(products.length - 0.55, clampedActive + dragSlotDelta),
  );

  function handlePointerDown(event: React.PointerEvent<HTMLDivElement>) {
    if ((event.target as HTMLElement).closest('a, button[data-rail-ui="true"]')) {
      return;
    }
    dragStateRef.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      lastX: event.clientX,
      moved: false,
    };
    setIsDragging(true);
    event.currentTarget.setPointerCapture(event.pointerId);
  }

  function handlePointerMove(event: React.PointerEvent<HTMLDivElement>) {
    if (!isDragging || dragStateRef.current.pointerId !== event.pointerId) {
      return;
    }
    const dx = event.clientX - dragStateRef.current.startX;
    dragStateRef.current.lastX = event.clientX;
    if (Math.abs(dx) > 6) {
      dragStateRef.current.moved = true;
    }
    setDragOffsetPx(dx);
  }

  function finishDrag(event: React.PointerEvent<HTMLDivElement>) {
    if (!isDragging || dragStateRef.current.pointerId !== event.pointerId) {
      return;
    }
    const dx = dragStateRef.current.lastX - dragStateRef.current.startX;
    dragStateRef.current.pointerId = null;
    setIsDragging(false);

    if (Math.abs(dx) > 36) {
      const steps = Math.round(-dx / 120) || (dx < 0 ? 1 : -1);
      setActiveIndex((prev) =>
        Math.max(0, Math.min(products.length - 1, prev + steps)),
      );
    }
    setDragOffsetPx(0);
  }

  function handleWheel(event: React.WheelEvent<HTMLDivElement>) {
    // Respond to horizontal trackpad swipe or Shift+Wheel
    const horizontalDelta =
      Math.abs(event.deltaX) > Math.abs(event.deltaY)
        ? event.deltaX
        : event.shiftKey
          ? event.deltaY
          : 0;
    if (Math.abs(horizontalDelta) < 18) return;

    event.preventDefault();
    const now = Date.now();
    if (now - wheelCooldownRef.current < 220) return;
    wheelCooldownRef.current = now;
    stepBy(horizontalDelta > 0 ? 1 : -1);
  }

  const progressRatio =
    products.length > 1 ? clampedActive / (products.length - 1) : 1;

  const focusedStyleMeta = RAIL_CUTOUT_MAP[activeProduct.slug];
  const focusedGarmentSrc =
    activeAngleIdx === 0
      ? (focusedStyleMeta?.cutoutSrc ??
        resolveAssetUrl(focusedOrderedImages[0]?.url))
      : resolveAssetUrl(focusedOrderedImages[activeAngleIdx]?.url);

  return (
    <div className="relative w-full">
      {/* Interactive 3D Boutique Clothing Rail Stage */}
      <div
        ref={stageRef}
        onPointerDown={(event) => {
          if (isFocused) return;
          handlePointerDown(event);
        }}
        onPointerMove={handlePointerMove}
        onPointerUp={finishDrag}
        onPointerCancel={finishDrag}
        onWheel={(event) => {
          if (isFocused) return;
          handleWheel(event);
        }}
        role="region"
        aria-label="Interactive 3D hanging tops rail. Drag horizontally or click any piece to inspect."
        className={`relative mx-auto w-full overflow-hidden rounded-[28px] bg-gradient-to-b from-[#FAF9F7] via-[#FFFFFF] to-[#F7F6F4] pt-10 pb-8 select-none touch-pan-y sm:pt-12 sm:pb-10 ${
          isFocused
            ? 'cursor-default'
            : isDragging
              ? 'cursor-grabbing'
              : 'cursor-grab'
        }`}
      >
        {/* Background Rail Layer (Blurs Smoothly During Stage 2 Focus Inspection) */}
        <div
          aria-hidden={isFocused}
          className={`transition-[filter,opacity,transform] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
            isFocused
              ? 'pointer-events-none scale-[0.97] opacity-20 blur-[10px]'
              : 'scale-100 opacity-100 blur-0'
          }`}
        >
          {/* Subtle Studio Edge Fade for Infinite-Feel Rail Horizons */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 left-0 z-40 w-10 bg-gradient-to-r from-[#FAF9F7] to-transparent sm:w-20"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 right-0 z-40 w-10 bg-gradient-to-l from-[#FAF9F7] to-transparent sm:w-20"
          />

          {/* Cylindrical 3D Brushed Metallic Clothing Rod with Machined End-Caps */}
          <div
            aria-hidden="true"
            className="pointer-events-none relative z-10 mx-auto flex max-w-[1340px] items-center px-3 sm:px-8"
          >
            <div className="h-6 w-3.5 shrink-0 rounded-full bg-gradient-to-b from-[#ECEEF2] via-[#B4BBC6] to-[#747B87] shadow-[0_3px_8px_rgba(20,20,24,0.22)]" />
            <div className="rail-rod-3d h-[9px] flex-1" />
            <div className="h-6 w-3.5 shrink-0 rounded-full bg-gradient-to-b from-[#ECEEF2] via-[#B4BBC6] to-[#747B87] shadow-[0_3px_8px_rgba(20,20,24,0.22)]" />
          </div>

          {/* 3D Perspective Hanging Garment Arena */}
          <div
            className="relative mx-auto -mt-[11px] h-[390px] w-full max-w-[1380px] sm:h-[430px]"
            style={{ perspective: '1350px' }}
          >
            {/* Grounded Soft Studio Floor Shadow Below Active Garment */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute bottom-3 left-1/2 h-7 w-[220px] -translate-x-1/2 rounded-full bg-[radial-gradient(ellipse_at_center,rgba(20,20,24,0.12)_0%,transparent_72%)] sm:w-[270px]"
            />

            {products.map((product, index) => {
              const d = index - virtualIndex;
              const absD = Math.abs(d);
              if (absD > 5.4) return null;

              const isCentered = index === clampedActive && !isDragging;
              const isHovered = hoveredIndex === index && !isDragging;

              const sign = d < 0 ? -1 : 1;
              const spreadT = Math.min(absD, 1);
              const extraSlots = Math.max(0, absD - 1);
              const translateX = sign * (spreadT * 192 + extraSlots * 104);

              const baseRotateY = Math.max(-54, Math.min(54, -d * 52));
              const rotateY =
                isHovered && !isCentered ? baseRotateY * 0.42 : baseRotateY;

              const swayDeg = isHovered && !isCentered ? (d > 0 ? -1.4 : 1.4) : 0;

              const scale = isCentered
                ? 1.05
                : Math.max(0.84, 0.94 - absD * 0.025) + (isHovered ? 0.035 : 0);

              const opacity = Math.max(0.32, 1 - Math.max(0, absD - 3.2) * 0.34);
              const zIndex = isCentered
                ? 35
                : isHovered
                  ? 32
                  : Math.max(1, 28 - Math.round(absD * 4));

              const styleMeta = RAIL_CUTOUT_MAP[product.slug];
              const fallbackUrl = resolveAssetUrl(
                (product.images.find((i) => i.isPrimary) ?? product.images[0])
                  ?.url,
              );
              const garmentSrc = styleMeta?.cutoutSrc ?? fallbackUrl;
              const garmentHeight = styleMeta?.heightPx ?? 295;
              const collarPull = styleMeta?.collarPullPx ?? 14;
              const hangerWidth = styleMeta?.hangerWidthPx ?? 106;

              return (
                <div
                  key={product.id}
                  onMouseEnter={() => setHoveredIndex(index)}
                  onMouseLeave={() =>
                    setHoveredIndex((curr) => (curr === index ? null : curr))
                  }
                  style={{
                    zIndex,
                    opacity,
                    transformOrigin: '50% 6px',
                    transform: `translate3d(calc(-50% + ${translateX}px), 0px, 0px) rotateY(${rotateY}deg) rotateZ(${swayDeg}deg) scale(${scale})`,
                    transition: isDragging
                      ? 'none'
                      : 'transform 520ms cubic-bezier(0.22, 1, 0.36, 1), opacity 320ms ease-out',
                  }}
                  className="rail-3d-slot absolute top-0 left-1/2 flex flex-col items-center"
                >
                  <button
                    type="button"
                    tabIndex={isFocused ? -1 : 0}
                    onClick={() => {
                      if (dragStateRef.current.moved) return;
                      if (index === clampedActive) {
                        setIsFocused(true);
                      } else {
                        setActiveIndex(index);
                      }
                    }}
                    aria-label={
                      isCentered
                        ? `Inspect ${product.name} in focus mode`
                        : `Slide ${product.name} to center`
                    }
                    aria-pressed={isCentered}
                    className="group relative flex flex-col items-center rounded-xl bg-transparent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-4"
                  >
                    <BoutiqueHanger
                      widthPx={hangerWidth}
                      isCentered={isCentered}
                    />

                    <span
                      className={`pointer-events-none absolute top-[44px] right-[-6px] z-30 rounded-[4px] border border-[#E6E4DF] bg-white/95 px-2 py-0.5 text-[10px] font-semibold tracking-[0.02em] tabular-nums text-[#141416] shadow-[0_4px_12px_rgba(20,20,24,0.1)] transition-[opacity,transform] duration-300 ${
                        isCentered || isHovered
                          ? 'translate-y-0 opacity-100'
                          : 'translate-y-1 opacity-0'
                      }`}
                    >
                      {formatIDR(product.price)}
                    </span>

                    {garmentSrc ? (
                      <img
                        src={garmentSrc}
                        alt={product.name}
                        width={480}
                        height={600}
                        draggable={false}
                        loading={absD <= 2.5 ? 'eager' : 'lazy'}
                        style={{
                          height: `${garmentHeight}px`,
                          marginTop: `-${collarPull}px`,
                        }}
                        className={`pointer-events-none relative z-10 w-auto max-w-[270px] object-contain transition-[filter] duration-500 ${
                          isCentered
                            ? 'rail-garment-shadow-active'
                            : 'rail-garment-shadow-side'
                        }`}
                      />
                    ) : (
                      <div className="flex h-[260px] w-[180px] items-center justify-center rounded-xl bg-surface-container-low text-[12px] text-on-surface-variant">
                        {product.name}
                      </div>
                    )}
                  </button>
                </div>
              );
            })}
          </div>

          {/* Stage 1 Minimal Editorial Readout & Controls */}
          <div className="relative z-40 mx-auto mt-1 flex max-w-[540px] flex-col items-center px-4 text-center">
            <span className="text-[11px] font-medium uppercase tracking-[0.14em] text-on-surface-variant">
              {activeProduct.category.name} ·{' '}
              {String(clampedActive + 1).padStart(2, '0')} /{' '}
              {String(products.length).padStart(2, '0')}
            </span>

            <h2 className="mt-1 max-w-full truncate font-headline text-[21px] font-semibold tracking-[-0.02em] text-on-surface sm:text-[24px]">
              {activeProduct.name}
            </h2>

            <p className="mt-0.5 text-[15px] font-medium tabular-nums text-on-surface-variant">
              {formatIDR(activeProduct.price)}
            </p>

            <div className="mt-4 flex flex-wrap items-center justify-center gap-2.5">
              <button
                type="button"
                data-rail-ui="true"
                onClick={() => setIsFocused(true)}
                className="press-scale inline-flex min-h-10 items-center gap-1.5 rounded-full bg-primary px-6 py-2 text-[12px] font-semibold uppercase tracking-[0.08em] text-on-primary hover:bg-secondary"
              >
                <span>Inspect Garment</span>
                <span
                  className="material-symbols-outlined text-[16px]"
                  aria-hidden="true"
                >
                  zoom_in
                </span>
              </button>

              <button
                type="button"
                data-rail-ui="true"
                onClick={() => onQuickView(activeProduct)}
                className="press-scale inline-flex min-h-10 items-center gap-1.5 rounded-full border border-outline bg-surface-container-lowest px-5 py-2 text-[12px] font-medium text-on-surface hover:border-on-surface"
              >
                <span>See Availability</span>
                <span
                  className="material-symbols-outlined text-[16px]"
                  aria-hidden="true"
                >
                  add
                </span>
              </button>
            </div>

            {/* Minimal Hairline Scrubber Bar & Interactive Hint */}
            <div className="mt-6 flex w-full max-w-[260px] flex-col items-center gap-2">
              <div className="relative h-[2px] w-full overflow-hidden rounded-full bg-outline">
                <div
                  className="absolute inset-y-0 left-0 rounded-full bg-on-surface transition-[width] duration-300 ease-out"
                  style={{
                    width: `${Math.max(12, Math.round(progressRatio * 100))}%`,
                  }}
                />
              </div>

              <div className="flex items-center gap-3 text-[11px] text-on-surface-variant">
                <button
                  type="button"
                  data-rail-ui="true"
                  disabled={clampedActive === 0}
                  onClick={() => stepBy(-1)}
                  aria-label="Slide rail left"
                  className="inline-flex h-7 w-7 items-center justify-center rounded-full text-on-surface transition-colors hover:bg-surface-container-low disabled:opacity-30"
                >
                  <span
                    className="material-symbols-outlined text-[16px]"
                    aria-hidden="true"
                  >
                    chevron_left
                  </span>
                </button>
                <span>Click centered piece to inspect</span>
                <button
                  type="button"
                  data-rail-ui="true"
                  disabled={clampedActive === products.length - 1}
                  onClick={() => stepBy(1)}
                  aria-label="Slide rail right"
                  className="inline-flex h-7 w-7 items-center justify-center rounded-full text-on-surface transition-colors hover:bg-surface-container-low disabled:opacity-30"
                >
                  <span
                    className="material-symbols-outlined text-[16px]"
                    aria-hidden="true"
                  >
                    chevron_right
                  </span>
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* STAGE 2: Zero-Scroll Viewport-Centered Focused Garment Modal */}
        {isFocused && typeof document !== 'undefined'
          ? createPortal(
              <div
                role="presentation"
                onClick={() => setIsFocused(false)}
                className="motion-backdrop-in fixed inset-0 z-[100] flex items-center justify-center bg-black/45 p-3 backdrop-blur-[4px] sm:p-6"
              >
                <div
                  role="dialog"
                  aria-modal="true"
                  aria-label={`Focused inspection: ${activeProduct.name}`}
                  onClick={(e) => e.stopPropagation()}
                  className="stage-focus-enter relative flex max-h-[92vh] w-full max-w-[780px] flex-col justify-between overflow-hidden rounded-[28px] border border-outline bg-gradient-to-b from-[#FAF9F7] via-[#FFFFFF] to-[#F7F6F4] px-5 py-5 shadow-[0_28px_80px_rgba(16,16,20,0.28)] sm:px-8 sm:py-6"
                >
                  {/* Focus Header Bar */}
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                      <span className="rounded-full border border-outline bg-white/90 px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-on-surface">
                        {activeProduct.category.name} · Tops
                      </span>
                      <span className="text-[11px] font-medium tabular-nums text-on-surface-variant">
                        {String(clampedActive + 1).padStart(2, '0')} /{' '}
                        {String(products.length).padStart(2, '0')}
                      </span>
                    </div>

                    <button
                      type="button"
                      data-rail-ui="true"
                      onClick={() => setIsFocused(false)}
                      aria-label="Exit focused garment view"
                      className="press-scale inline-flex min-h-9 items-center gap-1.5 rounded-full border border-outline bg-white/95 px-4 py-1.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-on-surface shadow-xs hover:border-on-surface"
                    >
                      <span>Close</span>
                      <span
                        className="material-symbols-outlined text-[16px]"
                        aria-hidden="true"
                      >
                        close
                      </span>
                    </button>
                  </div>

                  {/* Center Expanded Front-Facing Garment + Floating Prev/Next Arrows */}
                  <div className="relative my-2 flex h-[315px] shrink-0 items-center justify-center py-1 sm:h-[375px]">
                    <button
                      type="button"
                      data-rail-ui="true"
                      disabled={clampedActive === 0}
                      onClick={() => stepBy(-1)}
                      aria-label="Previous top"
                      className="press-scale absolute left-0 top-1/2 z-20 inline-flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-outline bg-white/95 text-on-surface shadow-sm hover:border-on-surface disabled:opacity-30 sm:h-11 sm:w-11"
                    >
                      <span
                        className="material-symbols-outlined text-[20px]"
                        aria-hidden="true"
                      >
                        arrow_back
                      </span>
                    </button>

                    <div className="relative flex flex-col items-center">
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute -bottom-2 left-1/2 h-5 w-48 -translate-x-1/2 rounded-full bg-[radial-gradient(ellipse_at_center,rgba(20,20,24,0.14)_0%,transparent_72%)]"
                      />

                      {activeAngleIdx === 0 ? (
                        <BoutiqueHanger
                          widthPx={Math.round(
                            (focusedStyleMeta?.hangerWidthPx ?? 108) * 1.08,
                          )}
                          isCentered
                        />
                      ) : null}

                      {focusedGarmentSrc ? (
                        <img
                          key={`${activeProduct.id}-${activeAngleIdx}`}
                          src={focusedGarmentSrc}
                          alt={`${activeProduct.name}${activeAngleIdx === 1 ? ' back view' : ''}`}
                          width={540}
                          height={660}
                          draggable={false}
                          style={{
                            marginTop:
                              activeAngleIdx === 0
                                ? `-${Math.round((focusedStyleMeta?.collarPullPx ?? 14) * 1.05)}px`
                                : '0px',
                          }}
                          className="rail-garment-shadow-active relative z-10 h-[270px] w-auto max-w-[270px] object-contain sm:h-[330px] sm:max-w-[320px]"
                        />
                      ) : null}
                    </div>

                    <button
                      type="button"
                      data-rail-ui="true"
                      disabled={clampedActive === products.length - 1}
                      onClick={() => stepBy(1)}
                      aria-label="Next top"
                      className="press-scale absolute right-0 top-1/2 z-20 inline-flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-outline bg-white/95 text-on-surface shadow-sm hover:border-on-surface disabled:opacity-30 sm:h-11 sm:w-11"
                    >
                      <span
                        className="material-symbols-outlined text-[20px]"
                        aria-hidden="true"
                      >
                        arrow_forward
                      </span>
                    </button>
                  </div>

                  {/* Bottom Focus Control Dock: FRONT/BACK Toggle, Color Info, Title/Price, SEE AVAILABILITY */}
                  <div className="mx-auto flex w-full max-w-[560px] flex-col items-center gap-2.5 text-center">
                    <div className="flex flex-wrap items-center justify-center gap-2.5">
                      {focusedOrderedImages.length >= 2 ? (
                        <div
                          role="tablist"
                          aria-label="Garment view angle"
                          className="inline-flex items-center rounded-full border border-outline bg-white/95 p-0.5 shadow-xs"
                        >
                          {focusedOrderedImages.slice(0, 4).map((img, idx) => {
                            const label =
                              idx === 0
                                ? 'Front'
                                : idx === 1
                                  ? 'Back'
                                  : `View ${idx + 1}`;
                            const active = activeAngleIdx === idx;
                            return (
                              <button
                                key={img.id}
                                type="button"
                                role="tab"
                                aria-selected={active}
                                data-rail-ui="true"
                                onClick={() => setActiveAngleIdx(idx)}
                                className={`min-h-8 rounded-full px-3.5 py-1 text-[10px] font-semibold uppercase tracking-[0.12em] transition-colors ${
                                  active
                                    ? 'bg-primary text-on-primary'
                                    : 'text-on-surface-variant hover:text-on-surface'
                                }`}
                              >
                                {label}
                              </button>
                            );
                          })}
                        </div>
                      ) : null}

                      {/* Read-only Color Info when 1 color; selectable only if multiple colors exist */}
                      {focusedColors.length === 1 ? (
                        <div className="inline-flex items-center gap-1.5 rounded-full border border-outline bg-white/95 px-3 py-1 text-[11px] font-medium text-on-surface shadow-xs">
                          <span className="text-on-surface-variant">Color:</span>
                          <span
                            style={{
                              backgroundColor: resolveColorHex(focusedColors[0]),
                            }}
                            className="h-2.5 w-2.5 rounded-full border border-black/15"
                            aria-hidden="true"
                          />
                          <span>{focusedColors[0]}</span>
                        </div>
                      ) : focusedColors.length > 1 ? (
                        <div
                          className="inline-flex flex-wrap items-center gap-1.5 rounded-full border border-outline bg-white/95 px-2.5 py-1 shadow-xs"
                          aria-label="Available colors"
                        >
                          {focusedColors.map((color) => {
                            const active = selectedColor === color;
                            return (
                              <button
                                key={color}
                                type="button"
                                data-rail-ui="true"
                                onClick={() => setSelectedColor(color)}
                                className={`inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[11px] font-medium transition-colors ${
                                  active
                                    ? 'bg-surface-container-low text-on-surface'
                                    : 'text-on-surface-variant hover:text-on-surface'
                                }`}
                              >
                                <span
                                  style={{
                                    backgroundColor: resolveColorHex(color),
                                  }}
                                  className="h-2.5 w-2.5 rounded-full border border-black/15"
                                  aria-hidden="true"
                                />
                                <span>{color}</span>
                              </button>
                            );
                          })}
                        </div>
                      ) : null}
                    </div>

                    <div>
                      <h2 className="font-headline text-[21px] font-semibold tracking-[-0.02em] text-on-surface sm:text-[24px]">
                        {activeProduct.name}
                      </h2>
                      <p className="mt-0.5 text-[15px] font-medium tabular-nums text-on-surface-variant">
                        {formatIDR(activeProduct.price)}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
                      <button
                        type="button"
                        data-rail-ui="true"
                        onClick={() => {
                          setIsFocused(false);
                          onQuickView(activeProduct);
                        }}
                        className="press-scale inline-flex min-h-11 items-center gap-2 rounded-full bg-[#141416] px-7 py-2.5 text-[12px] font-semibold uppercase tracking-[0.12em] text-white shadow-md hover:bg-[#27272A]"
                      >
                        <span>See Availability</span>
                        <span
                          className="material-symbols-outlined text-[16px]"
                          aria-hidden="true"
                        >
                          shopping_bag
                        </span>
                      </button>

                      <Link
                        to={`/products/${activeProduct.slug}`}
                        data-rail-ui="true"
                        onClick={() => setIsFocused(false)}
                        className="press-scale inline-flex min-h-11 items-center gap-1.5 rounded-full border border-outline bg-white/95 px-5 py-2.5 text-[12px] font-medium text-on-surface hover:border-on-surface"
                      >
                        <span>Full Details</span>
                        <span
                          className="material-symbols-outlined text-[16px]"
                          aria-hidden="true"
                        >
                          arrow_forward
                        </span>
                      </Link>
                    </div>
                  </div>
                </div>
              </div>,
              document.body,
            )
          : null}
      </div>
    </div>
  );
}
