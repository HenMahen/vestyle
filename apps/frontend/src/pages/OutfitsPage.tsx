import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type MouseEvent as ReactMouseEvent,
  type PointerEvent as ReactPointerEvent,
  type WheelEvent as ReactWheelEvent,
} from 'react';
import { createPortal } from 'react-dom';
import { useQuery } from '@tanstack/react-query';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { fetchPublicOutfits } from '@/services/outfits.service';
import { useAuthStore } from '@/stores/auth.store';
import { useCartStore } from '@/stores/cart.store';
import { useMotionStore } from '@/stores/motion.store';
import { useToastStore } from '@/stores/toast.store';
import type { GenderTag, OutfitDetail } from '@/types/admin-analytics.types';
import { formatIDR } from '@/utils/currency';
import { resolveAssetUrl } from '@/utils/media';

function getCyclicOffset(index: number, activeIndex: number, total: number): number {
  if (total <= 1) return 0;
  let delta = (index - activeIndex) % total;
  if (delta < 0) delta += total;
  const half = Math.floor(total / 2);
  if (delta > half) {
    delta -= total;
  }
  return delta;
}

function getStageTransform(
  offset: number,
  stageWidth: number,
  dragShiftPx: number,
): {
  transform: string;
  opacity: number;
  filter: string;
  zIndex: number;
  pointerEvents: 'auto' | 'none';
  shadowOpacity: number;
  shadowScale: number;
} {
  // Responsive horizontal spacing that adapts smoothly from mobile to wide desktop
  const nearX = Math.max(150, Math.min(258, stageWidth * 0.255));
  const farX = Math.max(270, Math.min(440, stageWidth * 0.445));
  const wingX = Math.max(380, Math.min(590, stageWidth * 0.6));

  const abs = Math.abs(offset);
  const sign = offset < 0 ? -1 : offset > 0 ? 1 : 0;

  // Dampen interactive drag shift smoothly across depth planes
  const dragX = dragShiftPx * (abs === 0 ? 0.55 : abs === 1 ? 0.38 : 0.22);

  if (abs === 0) {
    return {
      transform: `translate3d(calc(-50% + ${dragX}px), 0px, 95px) scale(1.03) rotateY(0deg)`,
      opacity: 1,
      filter: 'blur(0px) contrast(1.02) saturate(1.02)',
      zIndex: 40,
      pointerEvents: 'auto',
      shadowOpacity: 1,
      shadowScale: 1,
    };
  }

  if (abs === 1) {
    const x = sign * nearX + dragX;
    return {
      transform: `translate3d(calc(-50% + ${x}px), -26px, -110px) scale(0.75) rotateY(${sign * -6}deg)`,
      opacity: 0.9,
      filter: 'blur(1.1px) saturate(0.94)',
      zIndex: 25,
      pointerEvents: 'auto',
      shadowOpacity: 0.52,
      shadowScale: 0.82,
    };
  }

  if (abs === 2) {
    const x = sign * farX + dragX;
    return {
      transform: `translate3d(calc(-50% + ${x}px), -54px, -250px) scale(0.55) rotateY(${sign * -10}deg)`,
      opacity: stageWidth < 640 ? 0 : 0.42,
      filter: 'blur(2.6px) saturate(0.84)',
      zIndex: 12,
      pointerEvents: stageWidth < 640 ? 'none' : 'auto',
      shadowOpacity: stageWidth < 640 ? 0 : 0.24,
      shadowScale: 0.68,
    };
  }

  // Off-stage wing staging so wrapping looks stay completely invisible behind wings
  const x = sign * wingX;
  return {
    transform: `translate3d(calc(-50% + ${x}px), -74px, -360px) scale(0.42) rotateY(${sign * -14}deg)`,
    opacity: 0,
    filter: 'blur(4px)',
    zIndex: 1,
    pointerEvents: 'none',
    shadowOpacity: 0,
    shadowScale: 0.5,
  };
}

export function OutfitsPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const user = useAuthStore((state) => state.user);
  const addItemToCart = useCartStore((state) => state.addItem);
  const triggerFlyToBag = useMotionStore((state) => state.triggerFlyToBag);
  const pushToast = useToastStore((state) => state.pushToast);

  const [genderFilter, setGenderFilter] = useState<'ALL' | GenderTag>('ALL');
  const [activeIndex, setActiveIndex] = useState(0);
  const [isAutoPlaying, setIsAutoPlaying] = useState(false);
  const [isFullScreen, setIsFullScreen] = useState(false);
  const [focusZoom, setFocusZoom] = useState(1);
  const [focusPan, setFocusPan] = useState({ x: 0, y: 0 });
  const [focusTilt, setFocusTilt] = useState({ rx: 0, ry: 0 });
  const [stageWidth, setStageWidth] = useState(960);
  const [dragShiftPx, setDragShiftPx] = useState(0);
  const [hoveredLookId, setHoveredLookId] = useState<string | null>(null);
  const [selectedVariantByProduct, setSelectedVariantByProduct] = useState<
    Record<string, string>
  >({});
  const [selectedProductIds, setSelectedProductIds] = useState<string[]>([]);

  const stageRef = useRef<HTMLDivElement | null>(null);
  const prevOffsetsRef = useRef<Record<string, number>>({});
  const dragOriginRef = useRef<{ x: number; pointerId: number } | null>(null);
  const didSwipeRef = useRef(false);
  const focusDragRef = useRef<{
    pointerId: number | null;
    startX: number;
    startY: number;
    originPanX: number;
    originPanY: number;
    moved: boolean;
  }>({
    pointerId: null,
    startX: 0,
    startY: 0,
    originPanX: 0,
    originPanY: 0,
    moved: false,
  });

  const outfitsQuery = useQuery({
    queryKey: ['public-outfits', genderFilter],
    queryFn: () =>
      fetchPublicOutfits(
        genderFilter === 'ALL' ? undefined : { genderTag: genderFilter },
      ),
  });

  const outfits = useMemo(
    () => outfitsQuery.data ?? [],
    [outfitsQuery.data],
  );

  const requestedLookId = searchParams.get('lookId');

  useEffect(() => {
    if (outfits.length === 0) return;
    if (requestedLookId) {
      const idx = outfits.findIndex(
        (o) => o.id === requestedLookId || o.slug === requestedLookId,
      );
      if (idx >= 0) {
        setActiveIndex(idx);
        return;
      }
    }
    setActiveIndex(0);
  }, [outfits, requestedLookId]);

  // Measure the 3D runway stage responsively so flanking models always sit with ideal spacing
  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const updateWidth = () => {
      const next = el.clientWidth;
      if (next > 0) setStageWidth(next);
    };
    updateWidth();
    const observer = new ResizeObserver(updateWidth);
    observer.observe(el);
    return () => observer.disconnect();
  }, [outfits.length]);

  const safeIndex =
    outfits.length > 0 ? Math.min(activeIndex, outfits.length - 1) : 0;
  const activeOutfit: OutfitDetail | null = outfits[safeIndex] ?? null;

  const selectLookIndex = useCallback(
    (nextIndex: number) => {
      if (outfits.length === 0) return;
      const wrapped = (nextIndex + outfits.length) % outfits.length;
      setActiveIndex(wrapped);
      const target = outfits[wrapped];
      if (target) {
        setSearchParams({ lookId: target.id }, { replace: true });
      }
    },
    [outfits, setSearchParams],
  );

  // Reset zoom & pan cleanly whenever switching look or opening/closing in-page spotlight
  useEffect(() => {
    setFocusZoom(1);
    setFocusPan({ x: 0, y: 0 });
    setFocusTilt({ rx: 0, ry: 0 });
  }, [activeIndex, isFullScreen]);

  // Lock page scroll while in-page blurred Full Screen spotlight is open
  useEffect(() => {
    if (!isFullScreen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [isFullScreen]);

  // Keyboard ArrowLeft / ArrowRight + Escape navigation
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      const tag = (event.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA') return;
      if (event.key === 'Escape' && isFullScreen) {
        event.preventDefault();
        setIsFullScreen(false);
        return;
      }
      if (outfits.length <= 1) return;
      if (event.key === 'ArrowLeft') {
        event.preventDefault();
        selectLookIndex(safeIndex - 1);
      } else if (event.key === 'ArrowRight') {
        event.preventDefault();
        selectLookIndex(safeIndex + 1);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [outfits.length, safeIndex, selectLookIndex, isFullScreen]);

  // Optional smooth auto-play slideshow controlled by the play/pause button
  useEffect(() => {
    if (!isAutoPlaying || isFullScreen || outfits.length <= 1) return;
    const timer = window.setInterval(() => {
      selectLookIndex(safeIndex + 1);
    }, 4200);
    return () => window.clearInterval(timer);
  }, [isAutoPlaying, isFullScreen, outfits.length, safeIndex, selectLookIndex]);

  useEffect(() => {
    if (!activeOutfit) return;
    const defaults: Record<string, string> = {};
    const purchasableIds: string[] = [];

    for (const product of activeOutfit.products) {
      const firstInStock = product.variants.find((v) => v.availableStock > 0);
      const fallback = product.variants[0];
      if (firstInStock) {
        defaults[product.id] = firstInStock.id;
        purchasableIds.push(product.id);
      } else if (fallback) {
        defaults[product.id] = fallback.id;
      }
    }

    setSelectedVariantByProduct(defaults);
    setSelectedProductIds(purchasableIds);
  }, [activeOutfit]);

  // Compute cyclic offsets in fixed DOM order and detect hidden back-wraps so models never fly across center
  const offsetMap = useMemo(() => {
    const next: Record<string, { offset: number; wrappedAcrossBack: boolean }> = {};
    for (let i = 0; i < outfits.length; i += 1) {
      const look = outfits[i];
      const offset = getCyclicOffset(i, safeIndex, outfits.length);
      const prev = prevOffsetsRef.current[look.id];
      const wrappedAcrossBack =
        prev !== undefined && Math.abs(offset - prev) > 2;
      next[look.id] = { offset, wrappedAcrossBack };
    }
    return next;
  }, [outfits, safeIndex]);

  useEffect(() => {
    const nextSnapshot: Record<string, number> = {};
    for (const look of outfits) {
      const entry = offsetMap[look.id];
      if (entry) nextSnapshot[look.id] = entry.offset;
    }
    prevOffsetsRef.current = nextSnapshot;
  }, [outfits, offsetMap]);

  const selectedTotal = useMemo(() => {
    if (!activeOutfit) return 0;
    return activeOutfit.products.reduce((sum, product) => {
      if (!selectedProductIds.includes(product.id) || !product.inStock) {
        return sum;
      }
      const chosenId = selectedVariantByProduct[product.id];
      const chosen = product.variants.find((v) => v.id === chosenId);
      return sum + (chosen ? chosen.price : product.price);
    }, 0);
  }, [activeOutfit, selectedProductIds, selectedVariantByProduct]);

  const selectedCount = useMemo(() => {
    if (!activeOutfit) return 0;
    return activeOutfit.products.filter(
      (p) => p.inStock && selectedProductIds.includes(p.id),
    ).length;
  }, [activeOutfit, selectedProductIds]);

  function handlePointerDown(event: React.PointerEvent<HTMLDivElement>) {
    if ((event.target as HTMLElement).closest('button[data-stage-ctrl="true"]')) {
      return;
    }
    if (outfits.length <= 1 || event.button !== 0) return;
    dragOriginRef.current = { x: event.clientX, pointerId: event.pointerId };
    didSwipeRef.current = false;
  }

  function handlePointerMove(event: React.PointerEvent<HTMLDivElement>) {
    const origin = dragOriginRef.current;
    if (!origin || origin.pointerId !== event.pointerId) return;
    const deltaX = event.clientX - origin.x;
    if (Math.abs(deltaX) > 10) {
      didSwipeRef.current = true;
      setDragShiftPx(Math.max(-140, Math.min(140, deltaX)));
    }
  }

  function handlePointerEnd(event: React.PointerEvent<HTMLDivElement>) {
    const origin = dragOriginRef.current;
    if (!origin || origin.pointerId !== event.pointerId) return;
    const deltaX = event.clientX - origin.x;
    dragOriginRef.current = null;
    setDragShiftPx(0);
    if (deltaX <= -52) {
      selectLookIndex(safeIndex + 1);
    } else if (deltaX >= 52) {
      selectLookIndex(safeIndex - 1);
    }
    window.setTimeout(() => {
      didSwipeRef.current = false;
    }, 60);
  }

  function handleAddSinglePiece(
    productId: string,
    event?: ReactMouseEvent<HTMLButtonElement>,
  ) {
    if (!activeOutfit) return;
    if (!user) {
      pushToast('Sign in as a customer to add items to your bag.', 'info');
      navigate('/login', { state: { from: '/outfits' } });
      return;
    }
    if (user.role !== 'CUSTOMER') {
      pushToast('Shopping bag is available for customer accounts only.', 'error');
      return;
    }

    const product = activeOutfit.products.find((p) => p.id === productId);
    if (!product || !product.inStock) return;
    const variantId = selectedVariantByProduct[product.id];
    const variant = product.variants.find(
      (v) => v.id === variantId && v.availableStock > 0,
    );
    if (!variant) {
      pushToast('Selected variant is currently out of stock.', 'error');
      return;
    }

    const res = addItemToCart({
      productId: product.id,
      variantId: variant.id,
      quantity: 1,
      maxStock: variant.availableStock,
      currentPrice: variant.price,
    });

    if (res.ok) {
      triggerFlyToBag({
        imageUrl: resolveAssetUrl(product.primaryImageUrl),
        productName: product.name,
        price: variant.price,
        sourceEl: event?.currentTarget ?? null,
      });
    } else {
      pushToast(res.reason || 'Unable to add item.', 'info');
    }
  }

  function handleAddLookToCart(event: ReactMouseEvent<HTMLButtonElement>) {
    if (!activeOutfit) return;
    if (!user) {
      pushToast('Sign in as a customer to add look pieces to your bag.', 'info');
      navigate('/login', { state: { from: '/outfits' } });
      return;
    }
    if (user.role !== 'CUSTOMER') {
      pushToast('Shopping bag is available for customer accounts only.', 'error');
      return;
    }

    const chosenProducts = activeOutfit.products.filter(
      (p) => p.inStock && selectedProductIds.includes(p.id),
    );
    if (chosenProducts.length === 0) {
      pushToast('Select at least one in-stock item from this look.', 'error');
      return;
    }

    let addedCount = 0;
    for (const product of chosenProducts) {
      const variantId = selectedVariantByProduct[product.id];
      const variant = product.variants.find(
        (v) => v.id === variantId && v.availableStock > 0,
      );
      if (!variant) continue;

      const res = addItemToCart({
        productId: product.id,
        variantId: variant.id,
        quantity: 1,
        maxStock: variant.availableStock,
        currentPrice: variant.price,
      });
      if (res.ok) {
        addedCount += 1;
      }
    }

    if (addedCount > 0) {
      triggerFlyToBag({
        imageUrl:
          resolveAssetUrl(activeOutfit.coverImageUrl) ??
          resolveAssetUrl(chosenProducts[0]?.primaryImageUrl),
        productName: `${activeOutfit.name} (${addedCount} pieces)`,
        price: selectedTotal,
        sourceEl: event.currentTarget,
      });
    } else {
      pushToast(
        'Selected variants are already at maximum stock in your bag.',
        'info',
      );
    }
  }

  function handleFocusWheel(event: ReactWheelEvent<HTMLDivElement>) {
    event.preventDefault();
    const step = event.deltaY < 0 ? 0.2 : -0.2;
    setFocusZoom((z) => {
      const next = Math.max(1, Math.min(2.6, Number((z + step).toFixed(2))));
      if (next === 1) setFocusPan({ x: 0, y: 0 });
      return next;
    });
  }

  function handleFocusPointerDown(event: ReactPointerEvent<HTMLDivElement>) {
    if ((event.target as HTMLElement).closest('button')) return;
    focusDragRef.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      originPanX: focusPan.x,
      originPanY: focusPan.y,
      moved: false,
    };
    event.currentTarget.setPointerCapture(event.pointerId);
  }

  function handleFocusPointerMove(event: ReactPointerEvent<HTMLDivElement>) {
    if (focusDragRef.current.pointerId !== event.pointerId) return;
    const dx = event.clientX - focusDragRef.current.startX;
    const dy = event.clientY - focusDragRef.current.startY;
    if (Math.hypot(dx, dy) > 6) {
      focusDragRef.current.moved = true;
    }
    if (focusZoom > 1) {
      const limit = 340 * (focusZoom - 1);
      setFocusPan({
        x: Math.max(-limit, Math.min(limit, focusDragRef.current.originPanX + dx)),
        y: Math.max(-limit, Math.min(limit, focusDragRef.current.originPanY + dy)),
      });
    } else if (focusDragRef.current.moved) {
      setFocusTilt({
        ry: Math.max(-14, Math.min(14, dx * 0.08)),
        rx: Math.max(-7, Math.min(7, -dy * 0.05)),
      });
    }
  }

  function handleFocusPointerUp(event: ReactPointerEvent<HTMLDivElement>) {
    if (focusDragRef.current.pointerId === event.pointerId) {
      focusDragRef.current.pointerId = null;
      if (focusZoom === 1) {
        setFocusTilt({ rx: 0, ry: 0 });
      }
      window.setTimeout(() => {
        focusDragRef.current.moved = false;
      }, 60);
    }
  }

  return (
    <div className="bg-surface-container-lowest">
      {outfitsQuery.isLoading ? (
        <div
          role="status"
          aria-label="Loading curated looks"
          className="mx-auto grid max-w-[1440px] grid-cols-1 gap-8 px-4 py-10 sm:px-8 lg:grid-cols-12 lg:px-12"
        >
          <div className="flex flex-col gap-5 lg:col-span-8">
            <div className="boutique-shimmer h-10 w-52 rounded-xl" />
            <div className="flex h-[480px] items-end justify-center gap-8 rounded-[28px] bg-[#FAF9F7] p-8">
              <div className="boutique-shimmer hidden h-[330px] w-[140px] rounded-3xl sm:block" />
              <div className="boutique-shimmer h-[410px] w-[190px] rounded-3xl" />
              <div className="boutique-shimmer hidden h-[330px] w-[140px] rounded-3xl sm:block" />
            </div>
          </div>
          <div className="flex flex-col gap-4 rounded-2xl border border-outline/80 p-6 lg:col-span-4">
            <div className="boutique-shimmer h-5 w-32 rounded-full" />
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="flex items-center gap-3">
                <div className="boutique-shimmer h-16 w-14 rounded-xl" />
                <div className="flex-1 space-y-2">
                  <div className="boutique-shimmer h-3.5 w-3/4 rounded-full" />
                  <div className="boutique-shimmer h-3 w-1/3 rounded-full" />
                </div>
              </div>
            ))}
            <div className="boutique-shimmer mt-auto h-12 w-full rounded-full" />
          </div>
        </div>
      ) : outfitsQuery.isError ? (
        <div className="mx-auto max-w-xl px-4 py-16">
          <div
            role="alert"
            className="rounded-2xl border border-error/25 bg-surface-container-lowest p-8 text-center"
          >
            <p className="text-[14px] text-error">
              Unable to load outfit collections right now.
            </p>
            <button
              type="button"
              onClick={() => void outfitsQuery.refetch()}
              className="mt-4 inline-flex min-h-11 items-center rounded-full bg-primary px-6 py-2.5 text-[13px] font-medium text-on-primary hover:bg-secondary"
            >
              Retry
            </button>
          </div>
        </div>
      ) : !activeOutfit ? (
        <div className="mx-auto max-w-2xl px-4 py-16 text-center">
          <div className="rounded-2xl bg-surface p-12">
            <h1 className="font-display text-[32px] font-semibold tracking-[-0.03em] text-on-surface">
              Try the Look.
            </h1>
            <p className="mt-3 text-[14px] text-on-surface-variant">
              No curated outfits match this filter right now. Try switching the
              gender filter or browse individual pieces in the catalog.
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              {genderFilter !== 'ALL' ? (
                <button
                  type="button"
                  onClick={() => setGenderFilter('ALL')}
                  className="inline-flex min-h-11 items-center rounded-full border border-outline bg-surface-container-lowest px-6 py-2.5 text-[13px] font-medium text-on-surface hover:border-on-surface"
                >
                  Show All Looks
                </button>
              ) : null}
              <Link
                to="/"
                className="inline-flex min-h-11 items-center rounded-full bg-primary px-6 py-2.5 text-[13px] font-medium text-on-primary hover:bg-secondary"
              >
                Explore Catalog
              </Link>
            </div>
          </div>
        </div>
      ) : (
        /* Pure-White Seamless "Try the Look." Runway Split Stage (Blurs Behind In-Page Spotlight!) */
        <div
          className={`mx-auto grid min-h-[calc(100vh-5rem)] w-full max-w-[1480px] grid-cols-1 bg-surface-container-lowest transition-[filter,opacity,transform] duration-400 ease-[cubic-bezier(0.22,1,0.36,1)] lg:grid-cols-[1fr_376px] ${
            isFullScreen
              ? 'pointer-events-none scale-[0.985] opacity-40 blur-[10px]'
              : 'scale-100 opacity-100 blur-0'
          }`}
        >
          {/* LEFT STAGE: Editorial Title + Commanding HD Model Runway + Minimal Stepper */}
          <section
            aria-labelledby="try-look-heading"
            className="flex flex-col justify-between overflow-hidden bg-surface-container-lowest px-4 pt-6 pb-5 sm:px-8 lg:px-10"
          >
            {/* Top Row: Clean Editorial Headline + Pill Gender Toggle + In-Page Full Screen Trigger */}
            <div className="relative z-20 flex flex-wrap items-center justify-between gap-4">
              <h1
                id="try-look-heading"
                className="font-display text-[34px] font-semibold leading-[1.06] tracking-[-0.03em] text-on-surface md:text-[42px]"
              >
                Try the Look.
              </h1>

              <div className="flex flex-wrap items-center gap-2">
                <div
                  role="group"
                  aria-label="Filter outfits by gender"
                  className="flex items-center gap-1 rounded-full bg-surface-container-low p-1"
                >
                  {(['ALL', 'MEN', 'WOMEN'] as const).map((option) => (
                    <button
                      key={option}
                      type="button"
                      aria-pressed={genderFilter === option}
                      onClick={() => setGenderFilter(option)}
                      className={`min-h-8 rounded-full px-3.5 py-1 text-[12px] font-medium transition-colors duration-150 ${
                        genderFilter === option
                          ? 'bg-primary text-on-primary shadow-xs'
                          : 'text-on-surface-variant hover:text-on-surface'
                      }`}
                    >
                      {option === 'ALL'
                        ? 'All'
                        : option === 'MEN'
                          ? 'Men'
                          : 'Women'}
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={() => setIsFullScreen(true)}
                  aria-label={`Spotlight ${activeOutfit.name} in full screen`}
                  className="press-scale inline-flex min-h-10 items-center gap-1.5 rounded-full border border-outline bg-surface-container-lowest px-4 py-1.5 text-[12px] font-semibold text-on-surface shadow-xs hover:border-on-surface hover:bg-primary hover:text-on-primary"
                >
                  <span
                    className="material-symbols-outlined text-[17px]"
                    aria-hidden="true"
                  >
                    open_in_full
                  </span>
                  <span>Full Screen</span>
                </button>
              </div>
            </div>

            {/* Center Commanding HD Model Runway Lineup (Fixed DOM Order + GPU translate3d) */}
            <div
              ref={stageRef}
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerEnd}
              onPointerCancel={handlePointerEnd}
              className="look-stage-3d relative my-2 h-[500px] w-full select-none overflow-hidden touch-pan-y sm:h-[585px] lg:h-[635px] xl:h-[675px] cursor-grab active:cursor-grabbing"
            >
              {/* Soft Studio Horizon Glow so models feel grounded in depth */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-[radial-gradient(ellipse_62%_75%_at_50%_100%,rgba(20,20,24,0.038)_0%,rgba(20,20,24,0)_74%)]"
              />

              {/* Outer Left & Right Stage Arrows (Clear of Side Models! Subtle Transparent -> Vivid on Hover) */}
              {outfits.length > 1 ? (
                <>
                  <button
                    type="button"
                    data-stage-ctrl="true"
                    onClick={() => selectLookIndex(safeIndex - 1)}
                    aria-label="Previous look"
                    className="press-scale absolute left-2 top-[46%] z-40 inline-flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-outline/70 bg-white/60 text-on-surface opacity-55 shadow-xs backdrop-blur-md transition-[opacity,background-color,color,border-color,transform,box-shadow] duration-200 hover:scale-105 hover:border-on-surface hover:bg-[#141416] hover:text-white hover:opacity-100 hover:shadow-lg sm:left-4 md:opacity-28 lg:left-5"
                  >
                    <span
                      className="material-symbols-outlined text-[22px]"
                      aria-hidden="true"
                    >
                      chevron_left
                    </span>
                  </button>

                  <button
                    type="button"
                    data-stage-ctrl="true"
                    onClick={() => selectLookIndex(safeIndex + 1)}
                    aria-label="Next look"
                    className="press-scale absolute right-2 top-[46%] z-40 inline-flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-outline/70 bg-white/60 text-on-surface opacity-55 shadow-xs backdrop-blur-md transition-[opacity,background-color,color,border-color,transform,box-shadow] duration-200 hover:scale-105 hover:border-on-surface hover:bg-[#141416] hover:text-white hover:opacity-100 hover:shadow-lg sm:right-4 md:opacity-28 lg:right-5"
                  >
                    <span
                      className="material-symbols-outlined text-[22px]"
                      aria-hidden="true"
                    >
                      chevron_right
                    </span>
                  </button>

                  {/* Floating Play / Pause Pill Centered Below the Model (Ghost Transparent -> Crystal Clear on Hover) */}
                  <button
                    type="button"
                    data-stage-ctrl="true"
                    onClick={() => setIsAutoPlaying((prev) => !prev)}
                    aria-label={
                      isAutoPlaying ? 'Pause look rotation' : 'Auto-play looks'
                    }
                    aria-pressed={isAutoPlaying}
                    className={`press-scale absolute bottom-3 left-1/2 z-40 inline-flex min-h-9 -translate-x-1/2 items-center gap-1.5 rounded-full border px-4 py-1.5 text-[11px] font-semibold uppercase tracking-[0.12em] backdrop-blur-md transition-[opacity,background-color,color,border-color,transform,box-shadow] duration-200 hover:scale-105 hover:border-[#141416] hover:bg-[#141416] hover:text-white hover:opacity-100 hover:shadow-lg ${
                      isAutoPlaying
                        ? 'border-[#141416]/40 bg-[#141416]/75 text-white opacity-75 md:opacity-45'
                        : 'border-outline/70 bg-white/55 text-on-surface opacity-60 md:opacity-22'
                    }`}
                  >
                    <span
                      className="material-symbols-outlined text-[17px]"
                      aria-hidden="true"
                    >
                      {isAutoPlaying ? 'pause' : 'play_arrow'}
                    </span>
                    <span>{isAutoPlaying ? 'Pause' : 'Play'}</span>
                  </button>
                </>
              ) : null}

              {outfits.map((look, index) => {
                const entry = offsetMap[look.id] ?? {
                  offset: 0,
                  wrappedAcrossBack: false,
                };
                const { offset, wrappedAcrossBack } = entry;
                const distance = Math.abs(offset);
                const isCenter = distance === 0;
                const isHoveredSide =
                  !isCenter && distance <= 2 && hoveredLookId === look.id;

                const pose = getStageTransform(
                  offset,
                  stageWidth,
                  dragShiftPx,
                );

                const effectiveFilter = isHoveredSide
                  ? 'blur(0.25px) saturate(1)'
                  : pose.filter;
                const effectiveOpacity = isHoveredSide
                  ? Math.min(0.98, pose.opacity + 0.14)
                  : pose.opacity;

                const coverUrl =
                  resolveAssetUrl(look.coverImageUrl) ??
                  resolveAssetUrl(look.products[0]?.primaryImageUrl);

                return (
                  <button
                    key={look.id}
                    type="button"
                    tabIndex={distance <= 2 ? 0 : -1}
                    aria-hidden={distance > 2}
                    onMouseEnter={() => {
                      if (!isCenter && distance <= 2) setHoveredLookId(look.id);
                    }}
                    onMouseLeave={() => {
                      if (hoveredLookId === look.id) setHoveredLookId(null);
                    }}
                    onClick={() => {
                      if (didSwipeRef.current) return;
                      if (isCenter) {
                        setIsFullScreen(true);
                      } else {
                        selectLookIndex(index);
                      }
                    }}
                    aria-label={
                      isCenter
                        ? `Open ${look.name} in full screen`
                        : `${String(index + 1).padStart(2, '0')} ${look.name}`
                    }
                    aria-pressed={isCenter}
                    style={{
                      transform: pose.transform,
                      opacity: effectiveOpacity,
                      filter: effectiveFilter,
                      zIndex: pose.zIndex,
                      pointerEvents: pose.pointerEvents,
                      transitionDuration:
                        dragShiftPx !== 0 ? '0ms' : undefined,
                    }}
                    className={`look-figure-3d ${
                      isCenter ? 'cursor-zoom-in' : 'is-side cursor-pointer'
                    } ${
                      wrappedAcrossBack ? 'no-wrap-transition' : ''
                    } flex h-[92%] aspect-[2/3] flex-col items-center justify-end bg-transparent focus-visible:rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent`}
                  >
                    <div className="relative flex h-full w-full items-end justify-center">
                      {/* Grounded 3D Studio Contact Shadow Beneath Shoes */}
                      <span
                        aria-hidden="true"
                        style={{
                          opacity: pose.shadowOpacity,
                          transform: `translateX(-50%) scale(${pose.shadowScale})`,
                        }}
                        className="look-floor-shadow pointer-events-none absolute bottom-[2.2%] left-1/2 h-7 w-[54%] rounded-full"
                      />

                      {coverUrl ? (
                        <img
                          src={coverUrl}
                          alt={look.name}
                          width={1440}
                          height={2160}
                          draggable={false}
                          loading={distance <= 2 ? 'eager' : 'lazy'}
                          decoding="async"
                          fetchPriority={isCenter ? 'high' : 'auto'}
                          className="look-model-img relative z-10 h-full w-full object-contain object-bottom"
                        />
                      ) : (
                        <div className="flex h-full w-full flex-col items-center justify-center rounded-2xl bg-surface-container-low px-5 text-center">
                          <span className="font-headline text-[20px] font-semibold tracking-[0.16em] text-on-surface-variant">
                            VESTYLE
                          </span>
                          <span className="mt-2 text-[14px] font-medium text-on-surface">
                            {look.name}
                          </span>
                        </div>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Bottom Ultra-Clean Editorial Stepper Bar */}
            <div className="relative z-20 flex items-center justify-center gap-4 pt-2">
              <div className="flex items-center gap-3.5 overflow-x-auto px-2">
                {outfits.map((look, index) => {
                  const isCurrent = index === safeIndex;
                  return (
                    <button
                      key={look.id}
                      type="button"
                      onClick={() => selectLookIndex(index)}
                      className="flex min-h-9 flex-col justify-center gap-1.5 text-left"
                    >
                      <span
                        className={`block h-[2px] rounded-full transition-[width,background-color] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                          isCurrent
                            ? 'w-24 bg-on-surface'
                            : 'w-7 bg-outline/80 hover:bg-on-surface-variant'
                        }`}
                      />
                      <span
                        className={`text-[11px] font-medium tabular-nums whitespace-nowrap transition-colors duration-200 ${
                          isCurrent
                            ? 'text-on-surface'
                            : 'text-on-surface-variant/75 hover:text-on-surface'
                        }`}
                      >
                        {String(index + 1).padStart(2, '0')}
                        {isCurrent ? `  ${look.name}` : ''}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </section>

          {/* RIGHT SIDEBAR: Clean "In this look" Panel */}
          <aside
            aria-labelledby="in-this-look-title"
            className="flex flex-col justify-between border-t border-outline/80 bg-surface-container-lowest lg:border-t-0 lg:border-l"
          >
            <div key={activeOutfit.id} className="motion-page-enter flex flex-col gap-2 p-6">
              <div className="flex items-center justify-between gap-2 border-b border-outline/70 pb-4">
                <div>
                  <h2
                    id="in-this-look-title"
                    className="font-title text-[18px] font-semibold tracking-[-0.015em] text-on-surface"
                  >
                    In this look
                  </h2>
                  <p className="mt-0.5 text-[12px] text-on-surface-variant">
                    {activeOutfit.name}
                  </p>
                </div>
                <span className="rounded-full bg-surface-container-low px-3 py-1 text-[11px] font-medium text-on-surface-variant">
                  {activeOutfit.genderTag === 'MEN' ? 'Men' : 'Women'}
                </span>
              </div>

              <ul className="flex flex-col divide-y divide-outline/70">
                {activeOutfit.products.map((product, index) => {
                  const isChecked =
                    product.inStock && selectedProductIds.includes(product.id);
                  const chosenVariantId =
                    selectedVariantByProduct[product.id] ?? '';
                  const chosenVariant =
                    product.variants.find((v) => v.id === chosenVariantId) ??
                    product.variants[0];
                  const imgUrl = resolveAssetUrl(product.primaryImageUrl);

                  return (
                    <li
                      key={product.id}
                      className="flex flex-col gap-3 py-4"
                    >
                      <div className="flex items-center gap-3.5">
                        <input
                          type="checkbox"
                          disabled={!product.inStock}
                          checked={isChecked}
                          onChange={() => {
                            setSelectedProductIds((prev) =>
                              prev.includes(product.id)
                                ? prev.filter((id) => id !== product.id)
                                : [...prev, product.id],
                            );
                          }}
                          aria-label={`Include ${product.name}`}
                          className="h-4 w-4 rounded accent-primary disabled:opacity-40"
                        />

                        <Link
                          to={`/products/${product.slug}`}
                          className="relative h-20 w-18 shrink-0 overflow-hidden rounded-xl bg-surface-container-low"
                        >
                          <span className="absolute right-1.5 top-1.5 z-10 inline-flex h-5 w-5 items-center justify-center rounded-full bg-surface-container-lowest/95 text-[10px] font-semibold tabular-nums text-on-surface shadow-xs">
                            {index + 1}
                          </span>
                          {imgUrl ? (
                            <img
                              src={imgUrl}
                              alt={product.name}
                              width={72}
                              height={80}
                              className="h-full w-full object-cover"
                            />
                          ) : null}
                        </Link>

                        <div className="min-w-0 flex-1">
                          <span className="block text-[10px] font-medium uppercase tracking-[0.08em] text-on-surface-variant">
                            {product.subcategoryName}
                          </span>
                          <Link
                            to={`/products/${product.slug}`}
                            className="mt-0.5 block truncate text-[14px] font-medium text-on-surface transition-colors duration-150 hover:text-accent"
                          >
                            {product.name}
                          </Link>
                          <span className="mt-0.5 block text-[13px] font-medium tabular-nums text-on-surface-variant">
                            {formatIDR(
                              chosenVariant
                                ? chosenVariant.price
                                : product.price,
                            )}
                          </span>
                        </div>

                        <button
                          type="button"
                          disabled={!product.inStock}
                          onClick={(e) => handleAddSinglePiece(product.id, e)}
                          aria-label={`Add ${product.name} to bag`}
                          className="press-scale inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-on-surface-variant transition-colors duration-150 hover:bg-surface-container-low hover:text-on-surface disabled:opacity-35"
                        >
                          <span
                            className="material-symbols-outlined text-[20px]"
                            aria-hidden="true"
                          >
                            add
                          </span>
                        </button>
                      </div>

                      {!product.inStock ? (
                        <span className="ml-7 inline-block w-fit rounded-full bg-surface-container-low px-2.5 py-0.5 text-[11px] font-medium text-error">
                          Sold Out
                        </span>
                      ) : (
                        <div className="ml-7">
                          <label
                            htmlFor={`look-variant-${product.id}`}
                            className="sr-only"
                          >
                            Select variant for {product.name}
                          </label>
                          <select
                            id={`look-variant-${product.id}`}
                            value={chosenVariantId}
                            onChange={(e) =>
                              setSelectedVariantByProduct((prev) => ({
                                ...prev,
                                [product.id]: e.target.value,
                              }))
                            }
                            className="min-h-9 w-full rounded-xl bg-surface-container-low px-3 py-1.5 text-[12px] font-medium text-on-surface focus:outline-none focus:ring-2 focus:ring-accent"
                          >
                            {product.variants.map((variant) => (
                              <option
                                key={variant.id}
                                value={variant.id}
                                disabled={variant.availableStock <= 0}
                              >
                                {variant.color || 'Default'} /{' '}
                                {variant.size || 'One Size'} (
                                {variant.availableStock > 0
                                  ? `${variant.availableStock} left`
                                  : 'Sold Out'}
                                ) · {formatIDR(variant.price)}
                              </option>
                            ))}
                          </select>
                        </div>
                      )}
                    </li>
                  );
                })}
              </ul>
            </div>

            {/* Pinned Bottom Action Bar */}
            <div className="flex flex-col gap-4 border-t border-outline/80 bg-surface-container-lowest p-6">
              <div className="flex items-end justify-between gap-3">
                <div className="flex flex-col">
                  <span className="text-[13px] font-semibold text-on-surface">
                    Complete the look
                  </span>
                  <span className="text-[12px] tabular-nums text-on-surface-variant">
                    {selectedCount} piece{selectedCount === 1 ? '' : 's'}{' '}
                    selected
                  </span>
                </div>
                <span className="font-headline text-[20px] font-semibold tabular-nums text-on-surface">
                  {formatIDR(selectedTotal)}
                </span>
              </div>

              <button
                type="button"
                disabled={selectedCount === 0}
                onClick={handleAddLookToCart}
                className="press-scale inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-primary px-6 py-3 text-[13px] font-medium text-on-primary hover:bg-secondary disabled:opacity-40"
              >
                <span>Add full look to bag</span>
                <span
                  className="material-symbols-outlined text-[18px]"
                  aria-hidden="true"
                >
                  arrow_forward
                </span>
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* In-Page Blurred Spotlight Full Screen Mode (Stays on Page, Blurs Everything Behind Active Model!) */}
      {isFullScreen && activeOutfit && typeof document !== 'undefined'
        ? createPortal(
            <div
              role="dialog"
              aria-modal="true"
              aria-label={`Full screen spotlight: ${activeOutfit.name}`}
              onClick={() => setIsFullScreen(false)}
              className="motion-backdrop-in fixed inset-0 z-[105] flex flex-col justify-between overflow-hidden bg-white/52 backdrop-blur-[14px]"
            >
              {/* Top Floating Bar */}
              <div
                onClick={(e) => e.stopPropagation()}
                className="relative z-30 flex items-center justify-between gap-3 px-4 py-4 sm:px-8"
              >
                <span className="rounded-full border border-outline/80 bg-white/88 px-4 py-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-on-surface shadow-xs backdrop-blur-md">
                  {String(safeIndex + 1).padStart(2, '0')} /{' '}
                  {String(outfits.length).padStart(2, '0')} · {activeOutfit.name}
                </span>

                <button
                  type="button"
                  onClick={() => setIsFullScreen(false)}
                  aria-label="Exit full screen spotlight"
                  className="press-scale inline-flex min-h-10 items-center gap-1.5 rounded-full bg-[#141416] px-4 py-1.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-white shadow-sm hover:bg-[#27272A]"
                >
                  <span>Close</span>
                  <span
                    className="material-symbols-outlined text-[17px]"
                    aria-hidden="true"
                  >
                    close_fullscreen
                  </span>
                </button>
              </div>

              {/* Center Spotlighted Enlarged 2K HD Model (Zero Drop-Shadow Contour Tracing!) */}
              <div
                onClick={(e) => {
                  if (focusDragRef.current.moved) {
                    e.stopPropagation();
                  }
                }}
                onWheel={handleFocusWheel}
                onPointerDown={handleFocusPointerDown}
                onPointerMove={handleFocusPointerMove}
                onPointerUp={handleFocusPointerUp}
                onPointerCancel={handleFocusPointerUp}
                style={{ perspective: '1300px' }}
                className="relative z-10 flex flex-1 select-none items-center justify-center overflow-hidden px-4 touch-none cursor-grab active:cursor-grabbing"
              >
                <div
                  onClick={(e) => e.stopPropagation()}
                  onDoubleClick={() => {
                    setFocusZoom((z) => {
                      if (z > 1.1) {
                        setFocusPan({ x: 0, y: 0 });
                        return 1;
                      }
                      return 1.85;
                    });
                  }}
                  className="stage-focus-enter relative flex h-[82vh] max-h-[880px] items-end justify-center"
                >
                  <div
                    style={{
                      transform: `translate3d(${focusPan.x}px, ${focusPan.y}px, 0) scale(${focusZoom}) rotateY(${focusTilt.ry}deg) rotateX(${focusTilt.rx}deg)`,
                      transition:
                        focusDragRef.current.pointerId !== null
                          ? 'none'
                          : 'transform 320ms cubic-bezier(0.22, 1, 0.36, 1)',
                    }}
                    className="relative flex h-full items-end justify-center will-change-transform"
                  >
                    {/* Grounded Floor Shadow Strictly Under Shoes (Never Traces Body Alpha!) */}
                    <span
                      aria-hidden="true"
                      className="look-floor-shadow pointer-events-none absolute bottom-[1.5%] left-1/2 h-8 w-52 -translate-x-1/2 rounded-full opacity-90"
                    />

                    {resolveAssetUrl(activeOutfit.coverImageUrl) ??
                    resolveAssetUrl(activeOutfit.products[0]?.primaryImageUrl) ? (
                      <img
                        key={activeOutfit.id}
                        src={
                          resolveAssetUrl(activeOutfit.coverImageUrl) ??
                          resolveAssetUrl(activeOutfit.products[0]?.primaryImageUrl) ??
                          ''
                        }
                        alt={activeOutfit.name}
                        width={1440}
                        height={2160}
                        draggable={false}
                        className="look-model-img relative z-10 h-full w-auto max-w-[88vw] object-contain object-bottom"
                      />
                    ) : null}
                  </div>
                </div>

                {/* Outer Prev / Next Arrows Inside Spotlight */}
                {outfits.length > 1 ? (
                  <>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        selectLookIndex(safeIndex - 1);
                      }}
                      aria-label="Previous look"
                      className="press-scale absolute left-4 top-1/2 z-30 inline-flex h-12 w-12 -translate-y-1/2 items-center justify-center rounded-full border border-outline/80 bg-white/70 text-on-surface opacity-55 shadow-sm backdrop-blur-md transition-[opacity,background-color,color,transform] duration-200 hover:scale-105 hover:bg-[#141416] hover:text-white hover:opacity-100 sm:left-7"
                    >
                      <span
                        className="material-symbols-outlined text-[22px]"
                        aria-hidden="true"
                      >
                        chevron_left
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        selectLookIndex(safeIndex + 1);
                      }}
                      aria-label="Next look"
                      className="press-scale absolute right-4 top-1/2 z-30 inline-flex h-12 w-12 -translate-y-1/2 items-center justify-center rounded-full border border-outline/80 bg-white/70 text-on-surface opacity-55 shadow-sm backdrop-blur-md transition-[opacity,background-color,color,transform] duration-200 hover:scale-105 hover:bg-[#141416] hover:text-white hover:opacity-100 sm:right-7"
                    >
                      <span
                        className="material-symbols-outlined text-[22px]"
                        aria-hidden="true"
                      >
                        chevron_right
                      </span>
                    </button>
                  </>
                ) : null}
              </div>

              {/* Bottom Minimal Floating Zoom & Add-Look Bar */}
              <div
                onClick={(e) => e.stopPropagation()}
                className="relative z-30 flex flex-wrap items-center justify-between gap-3 px-4 py-4 sm:px-8"
              >
                <div className="flex items-center gap-3">
                  <div className="inline-flex items-center gap-1 rounded-full border border-outline/80 bg-white/90 p-1 shadow-xs backdrop-blur-md">
                    <button
                      type="button"
                      onClick={() =>
                        setFocusZoom((z) => {
                          const next = Math.max(1, Number((z - 0.25).toFixed(2)));
                          if (next === 1) setFocusPan({ x: 0, y: 0 });
                          return next;
                        })
                      }
                      aria-label="Zoom out"
                      className="inline-flex h-8 w-8 items-center justify-center rounded-full text-on-surface hover:bg-surface-container-low"
                    >
                      <span
                        className="material-symbols-outlined text-[18px]"
                        aria-hidden="true"
                      >
                        remove
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setFocusZoom(1);
                        setFocusPan({ x: 0, y: 0 });
                        setFocusTilt({ rx: 0, ry: 0 });
                      }}
                      className="min-w-[54px] rounded-full px-2.5 py-1 text-[11px] font-semibold tabular-nums text-on-surface hover:bg-surface-container-low"
                    >
                      {Math.round(focusZoom * 100)}%
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        setFocusZoom((z) =>
                          Math.min(2.6, Number((z + 0.25).toFixed(2))),
                        )
                      }
                      aria-label="Zoom in"
                      className="inline-flex h-8 w-8 items-center justify-center rounded-full text-on-surface hover:bg-surface-container-low"
                    >
                      <span
                        className="material-symbols-outlined text-[18px]"
                        aria-hidden="true"
                      >
                        add
                      </span>
                    </button>
                  </div>

                  <span className="hidden text-[11px] text-on-surface-variant sm:inline">
                    Scroll to zoom · Drag to pan · Click outside to close
                  </span>
                </div>

                <button
                  type="button"
                  disabled={selectedCount === 0}
                  onClick={handleAddLookToCart}
                  className="press-scale inline-flex min-h-10 items-center gap-2 rounded-full bg-[#141416] px-5 py-2 text-[12px] font-semibold text-white shadow-md hover:bg-[#27272A] disabled:opacity-40"
                >
                  <span
                    className="material-symbols-outlined text-[17px]"
                    aria-hidden="true"
                  >
                    shopping_bag
                  </span>
                  <span>
                    Add Look ({selectedCount}) · {formatIDR(selectedTotal)}
                  </span>
                </button>
              </div>
            </div>,
            document.body,
          )
        : null}
    </div>
  );
}
