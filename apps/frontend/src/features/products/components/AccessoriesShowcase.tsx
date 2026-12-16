import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuthStore } from '@/stores/auth.store';
import { useCartStore } from '@/stores/cart.store';
import { useToastStore } from '@/stores/toast.store';
import { useWishlistStore } from '@/stores/wishlist.store';
import type { ProductItem } from '@/types/product.types';
import { resolveColorHex } from '@/utils/color-swatch';
import { formatIDR } from '@/utils/currency';
import { resolveAssetUrl } from '@/utils/media';

interface AccessoriesShowcaseProps {
  products: ProductItem[];
  onQuickView: (product: ProductItem) => void;
}

type AccessoryGroup = 'all' | 'eyewear' | 'headwear' | 'watches' | 'bags';

interface AccessoryClassification {
  group: Exclude<AccessoryGroup, 'all'>;
  eyebrow: string;
  isMannequin: boolean;
}

const SLUG_CLASSIFICATION: Record<string, AccessoryClassification> = {
  // Head & Neck Worn (Displayed on Sculpted Matte-White Mannequin Bust)
  'acetate-frames': {
    group: 'eyewear',
    eyebrow: 'Eyewear',
    isMannequin: true,
  },
  'optical-and-scarf': {
    group: 'eyewear',
    eyebrow: 'Eyewear & Silk',
    isMannequin: true,
  },
  'tortoise-aviators': {
    group: 'eyewear',
    eyebrow: 'Eyewear',
    isMannequin: true,
  },
  'sand-wool-cap': {
    group: 'headwear',
    eyebrow: 'Headwear',
    isMannequin: true,
  },
  'espresso-beanie': {
    group: 'headwear',
    eyebrow: 'Headwear',
    isMannequin: true,
  },
  'navy-twill-hat': {
    group: 'headwear',
    eyebrow: 'Headwear',
    isMannequin: true,
  },
  'black-wool-beret': {
    group: 'headwear',
    eyebrow: 'Headwear',
    isMannequin: true,
  },
  'ivory-studio-cap': {
    group: 'headwear',
    eyebrow: 'Headwear',
    isMannequin: true,
  },
  'navy-silk-scarf': {
    group: 'headwear',
    eyebrow: 'Neckwear',
    isMannequin: true,
  },
  // Non-Head Worn (Direct Minimal Studio Display)
  'atelier-steel-watch': {
    group: 'watches',
    eyebrow: 'Watches',
    isMannequin: false,
  },
  'espresso-timepiece': {
    group: 'watches',
    eyebrow: 'Watches',
    isMannequin: false,
  },
  'noir-ceramic-watch': {
    group: 'watches',
    eyebrow: 'Watches',
    isMannequin: false,
  },
  'champagne-mesh-watch': {
    group: 'watches',
    eyebrow: 'Watches',
    isMannequin: false,
  },
  'steel-chrono-dress-watch': {
    group: 'watches',
    eyebrow: 'Watches',
    isMannequin: false,
  },
  'espresso-calf-tote': {
    group: 'bags',
    eyebrow: 'Bags',
    isMannequin: false,
  },
  'olive-leather-tote': {
    group: 'bags',
    eyebrow: 'Bags',
    isMannequin: false,
  },
  'navy-crossbody-bag': {
    group: 'bags',
    eyebrow: 'Bags',
    isMannequin: false,
  },
  'sand-canvas-weekender': {
    group: 'bags',
    eyebrow: 'Bags',
    isMannequin: false,
  },
  'quilted-chain-shoulder-bag': {
    group: 'bags',
    eyebrow: 'Bags',
    isMannequin: false,
  },
  'monogram-leather-shopper-tote': {
    group: 'bags',
    eyebrow: 'Bags',
    isMannequin: false,
  },
  'matte-black-crossbody-sling': {
    group: 'bags',
    eyebrow: 'Bags',
    isMannequin: false,
  },
  'cream-mini-shoulder-bag': {
    group: 'bags',
    eyebrow: 'Bags',
    isMannequin: false,
  },
  'round-wire-optical-frames': {
    group: 'eyewear',
    eyebrow: 'Eyewear',
    isMannequin: true,
  },
  'mini-black-flap-crossbody': {
    group: 'bags',
    eyebrow: 'Bags',
    isMannequin: false,
  },
  'structured-black-top-handle-bag': {
    group: 'bags',
    eyebrow: 'Bags',
    isMannequin: false,
  },
  'black-leather-keychain-belt': {
    group: 'bags',
    eyebrow: 'Leather Goods',
    isMannequin: false,
  },
};

function classifyAccessory(product: ProductItem): AccessoryClassification {
  const mapped = SLUG_CLASSIFICATION[product.slug];
  if (mapped) return mapped;

  const text = `${product.name} ${product.slug}`.toLowerCase();
  if (
    text.includes('frame') ||
    text.includes('aviator') ||
    text.includes('glass') ||
    text.includes('optical') ||
    text.includes('eyewear') ||
    text.includes('kacamata')
  ) {
    return { group: 'eyewear', eyebrow: 'Eyewear', isMannequin: true };
  }
  if (
    text.includes('cap') ||
    text.includes('hat') ||
    text.includes('beanie') ||
    text.includes('beret') ||
    text.includes('scarf') ||
    text.includes('topi') ||
    text.includes('syal')
  ) {
    return { group: 'headwear', eyebrow: 'Headwear', isMannequin: true };
  }
  if (
    text.includes('watch') ||
    text.includes('timepiece') ||
    text.includes('chrono') ||
    text.includes('jam')
  ) {
    return { group: 'watches', eyebrow: 'Watches', isMannequin: false };
  }
  if (
    text.includes('belt') ||
    text.includes('sabuk') ||
    text.includes('wallet') ||
    text.includes('dompet')
  ) {
    return { group: 'bags', eyebrow: 'Leather Goods', isMannequin: false };
  }
  return { group: 'bags', eyebrow: 'Bags', isMannequin: false };
}

const PREFERRED_ORDER: string[] = [
  'acetate-frames',
  'sand-wool-cap',
  'espresso-beanie',
  'optical-and-scarf',
  'tortoise-aviators',
  'navy-twill-hat',
  'black-wool-beret',
  'ivory-studio-cap',
  'round-wire-optical-frames',
  'navy-silk-scarf',
  'atelier-steel-watch',
  'espresso-timepiece',
  'noir-ceramic-watch',
  'champagne-mesh-watch',
  'steel-chrono-dress-watch',
  'espresso-calf-tote',
  'olive-leather-tote',
  'navy-crossbody-bag',
  'sand-canvas-weekender',
  'quilted-chain-shoulder-bag',
  'monogram-leather-shopper-tote',
  'matte-black-crossbody-sling',
  'cream-mini-shoulder-bag',
  'mini-black-flap-crossbody',
  'structured-black-top-handle-bag',
  'black-leather-keychain-belt',
];

export function AccessoriesShowcase({
  products,
  onQuickView,
}: AccessoriesShowcaseProps) {
  const navigate = useNavigate();
  const user = useAuthStore((state) => state.user);
  const addItemToCart = useCartStore((state) => state.addItem);
  const wishlistItems = useWishlistStore((state) => state.items);
  const toggleWishlist = useWishlistStore((state) => state.toggleItem);
  const pushToast = useToastStore((state) => state.pushToast);

  const [activeGroup, setActiveGroup] = useState<AccessoryGroup>('all');
  const [focusedIndex, setFocusedIndex] = useState<number | null>(null);
  const [activeAngleIdx, setActiveAngleIdx] = useState(0);
  const [selectedColor, setSelectedColor] = useState<string | null>(null);
  const [selectedSize, setSelectedSize] = useState<string | null>(null);

  const stageTopRef = useRef<HTMLDivElement | null>(null);

  const sortedItems = useMemo(() => {
    const orderMap = new Map(PREFERRED_ORDER.map((slug, idx) => [slug, idx]));
    return [...products]
      .sort((a, b) => {
        const ia = orderMap.get(a.slug) ?? 999;
        const ib = orderMap.get(b.slug) ?? 999;
        return ia - ib;
      })
      .map((product) => ({
        product,
        meta: classifyAccessory(product),
      }));
  }, [products]);

  const counts = useMemo(() => {
    const map: Record<AccessoryGroup, number> = {
      all: sortedItems.length,
      eyewear: 0,
      headwear: 0,
      watches: 0,
      bags: 0,
    };
    for (const item of sortedItems) {
      map[item.meta.group] += 1;
    }
    return map;
  }, [sortedItems]);

  const filteredItems = useMemo(() => {
    if (activeGroup === 'all') return sortedItems;
    return sortedItems.filter((item) => item.meta.group === activeGroup);
  }, [sortedItems, activeGroup]);

  useEffect(() => {
    setFocusedIndex(null);
  }, [activeGroup, products.length]);

  const focusedEntry =
    focusedIndex !== null ? (filteredItems[focusedIndex] ?? null) : null;
  const focusedProduct = focusedEntry?.product ?? null;
  const focusedMeta = focusedEntry?.meta ?? null;

  useEffect(() => {
    setActiveAngleIdx(0);
    if (!focusedProduct) {
      setSelectedColor(null);
      setSelectedSize(null);
      return;
    }
    const firstAvailable =
      focusedProduct.variants.find((v) => v.availableStock > 0) ??
      focusedProduct.variants[0];
    setSelectedColor(firstAvailable?.color ?? null);
    setSelectedSize(firstAvailable?.size ?? null);
  }, [focusedProduct]);

  const stepFocus = useCallback(
    (delta: number) => {
      if (filteredItems.length === 0) return;
      setFocusedIndex((prev) => {
        if (prev === null) return 0;
        return (prev + delta + filteredItems.length) % filteredItems.length;
      });
    },
    [filteredItems.length],
  );

  useEffect(() => {
    if (focusedIndex === null) return;
    function onKeyDown(event: KeyboardEvent) {
      if (
        event.target instanceof HTMLInputElement ||
        event.target instanceof HTMLTextAreaElement ||
        event.target instanceof HTMLSelectElement
      ) {
        return;
      }
      if (event.key === 'Escape') {
        setFocusedIndex(null);
      } else if (event.key === 'ArrowRight') {
        stepFocus(1);
      } else if (event.key === 'ArrowLeft') {
        stepFocus(-1);
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [focusedIndex, stepFocus]);

  const focusedImages = useMemo(() => {
    if (!focusedProduct) return [];
    const imgs = [...focusedProduct.images];
    imgs.sort((a, b) => Number(b.isPrimary) - Number(a.isPrimary));
    return imgs;
  }, [focusedProduct]);

  const focusedColors = useMemo(() => {
    if (!focusedProduct) return [];
    return Array.from(
      new Set(
        focusedProduct.variants
          .map((v) => v.color)
          .filter((c): c is string => Boolean(c)),
      ),
    );
  }, [focusedProduct]);

  const focusedSizes = useMemo(() => {
    if (!focusedProduct) return [];
    const matching = selectedColor
      ? focusedProduct.variants.filter((v) => v.color === selectedColor)
      : focusedProduct.variants;
    return Array.from(
      new Set(
        matching.map((v) => v.size).filter((s): s is string => Boolean(s)),
      ),
    );
  }, [focusedProduct, selectedColor]);

  const activeVariant = useMemo(() => {
    if (!focusedProduct) return null;
    return (
      focusedProduct.variants.find(
        (v) =>
          (v.color ?? null) === (selectedColor ?? null) &&
          (v.size ?? null) === (selectedSize ?? null),
      ) ??
      focusedProduct.variants.find(
        (v) => (v.color ?? null) === (selectedColor ?? null),
      ) ??
      focusedProduct.variants[0] ??
      null
    );
  }, [focusedProduct, selectedColor, selectedSize]);

  function handleWishlistToggle(product: ProductItem) {
    if (!user) {
      pushToast('Sign in to save items to your wishlist.', 'info');
      navigate('/login');
      return;
    }
    if (user.role !== 'CUSTOMER') {
      pushToast('Wishlist is available for customer accounts only.', 'error');
      return;
    }
    const result = toggleWishlist(product.id);
    pushToast(
      result.saved
        ? `Saved "${product.name}" to wishlist.`
        : 'Removed from wishlist.',
      result.saved ? 'success' : 'info',
    );
  }

  function handleAddFocusedToBag() {
    if (!focusedProduct || !activeVariant) return;
    if (!user) {
      pushToast('Sign in to add items to your bag.', 'info');
      navigate('/login');
      return;
    }
    if (user.role !== 'CUSTOMER') {
      pushToast('Shopping bag is available for customer accounts only.', 'error');
      return;
    }
    const res = addItemToCart({
      productId: focusedProduct.id,
      variantId: activeVariant.id,
      quantity: 1,
      maxStock: activeVariant.availableStock,
      currentPrice: activeVariant.price,
    });
    if (!res.ok) {
      pushToast(res.reason || 'Unable to add item.', 'error');
    } else {
      pushToast(`Added "${focusedProduct.name}" to bag.`, 'success');
    }
  }

  function openFocusAt(index: number) {
    setFocusedIndex(index);
    stageTopRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }

  const tabs: Array<{ key: AccessoryGroup; label: string }> = [
    { key: 'all', label: `All Pieces (${counts.all})` },
    { key: 'eyewear', label: `Eyewear (${counts.eyewear})` },
    { key: 'headwear', label: `Headwear (${counts.headwear})` },
    { key: 'watches', label: `Watches (${counts.watches})` },
    { key: 'bags', label: `Bags (${counts.bags})` },
  ];

  const focusedImageUrl = resolveAssetUrl(
    focusedImages[activeAngleIdx]?.url ?? focusedImages[0]?.url,
  );
  const focusedAvailableStock = activeVariant?.availableStock ?? 0;
  const focusedDisplayPrice = activeVariant
    ? activeVariant.price
    : (focusedProduct?.price ?? 0);
  const focusedIsSaved = focusedProduct
    ? wishlistItems.some((item) => item.productId === focusedProduct.id)
    : false;

  return (
    <div className="flex flex-col gap-6">
      {/* Accessory Type Filter Pills Above Dark Stage */}
      <div
        role="tablist"
        aria-label="Filter accessories by type"
        className="flex flex-wrap items-center justify-center gap-2"
      >
        {tabs.map((tab) => {
          const isActive = activeGroup === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => setActiveGroup(tab.key)}
              className={`press-scale min-h-10 rounded-full border px-4 py-1.5 text-[12px] font-medium uppercase tracking-[0.06em] transition-colors duration-150 ${
                isActive
                  ? 'border-on-surface bg-on-surface text-on-primary'
                  : 'border-outline bg-surface-container-lowest text-on-surface-variant hover:border-on-surface hover:text-on-surface'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* =====================================================================
          DARK ARCHITECTURAL SPOTLIGHT ALCOVES STAGE (#0E0E11)
         ===================================================================== */}
      {filteredItems.length === 0 ? (
        <div className="rounded-2xl bg-surface p-12 text-center">
          <p className="font-headline text-[20px] font-semibold text-on-surface">
            No accessories in this category
          </p>
          <button
            type="button"
            onClick={() => setActiveGroup('all')}
            className="mt-4 inline-flex min-h-10 items-center rounded-full bg-primary px-5 py-2 text-[12px] font-medium text-on-primary hover:bg-secondary"
          >
            Show All Pieces
          </button>
        </div>
      ) : (
        <div
          ref={stageTopRef}
          className="dark-stage-wall relative min-h-[620px] overflow-hidden rounded-[28px] border border-white/10 px-4 py-7 text-white shadow-[0_24px_64px_rgba(10,10,14,0.28)] sm:px-8 sm:py-9 lg:px-10 lg:py-10"
        >
          {/* Subtle Architectural Top Gallery Strip */}
          <div className="mb-8 flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-4">
            <div className="flex items-center gap-2.5">
              <span
                aria-hidden="true"
                className="h-2 w-2 rounded-full bg-[#FFF0D4] shadow-[0_0_10px_#FFF0D4]"
              />
              <span className="text-[11px] font-semibold uppercase tracking-[0.18em] text-white/80">
                VESTYLE Atelier Alcoves · Overhead Spotlight
              </span>
            </div>
            <span className="text-[11px] tracking-[0.06em] text-white/50">
              {filteredItems.length} {filteredItems.length === 1 ? 'piece' : 'pieces'} · Click any alcove to zoom in
            </span>
          </div>

          {/* Recessed Dark Stone Alcove Gallery Grid */}
          <div
            aria-hidden={focusedProduct !== null}
            className={`grid grid-cols-2 gap-4 transition-[filter,opacity,transform] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] sm:grid-cols-3 sm:gap-5 lg:grid-cols-5 lg:gap-6 ${
              focusedProduct !== null
                ? 'pointer-events-none scale-[0.96] opacity-15 blur-[10px]'
                : 'scale-100 opacity-100 blur-0'
            }`}
          >
            {filteredItems.map(({ product, meta }, index) => {
              const primaryImage =
                product.images.find((i) => i.isPrimary) ?? product.images[0];
              const imageUrl = resolveAssetUrl(primaryImage?.url);
              const isSaved = wishlistItems.some(
                (item) => item.productId === product.id,
              );

              return (
                <article
                  key={product.id}
                  className="mannequin-slot group flex flex-col"
                >
                  {/* Recessed Architectural Stone Niche with Overhead Pinpoint Spotlight */}
                  <div className="alcove-niche relative flex aspect-[4/5] w-full flex-col justify-between overflow-hidden rounded-2xl border border-white/10 transition-colors duration-300 group-hover:border-white/25">
                    {/* Top-Left Subtle Wishlist Heart */}
                    <button
                      type="button"
                      tabIndex={focusedProduct ? -1 : 0}
                      onClick={() => handleWishlistToggle(product)}
                      aria-label={
                        isSaved
                          ? `Remove ${product.name} from wishlist`
                          : `Save ${product.name} to wishlist`
                      }
                      aria-pressed={isSaved}
                      className={`absolute top-2.5 left-2.5 z-20 inline-flex h-8 w-8 items-center justify-center rounded-full border border-white/15 bg-black/55 backdrop-blur-sm transition-opacity duration-150 hover:border-white/45 focus-visible:opacity-100 ${
                        isSaved
                          ? 'text-[#FF8585] opacity-100'
                          : 'text-white/80 opacity-0 group-hover:opacity-100'
                      }`}
                    >
                      <span
                        className="material-symbols-outlined text-[15px]"
                        aria-hidden="true"
                        style={
                          isSaved
                            ? { fontVariationSettings: "'FILL' 1" }
                            : undefined
                        }
                      >
                        favorite
                      </span>
                    </button>

                    {/* Top-Right Subtle Eyebrow Badge */}
                    <span className="pointer-events-none absolute top-3 right-3 z-10 rounded-full border border-white/12 bg-black/45 px-2 py-0.5 text-[9px] font-medium uppercase tracking-[0.12em] text-white/65">
                      {meta.eyebrow}
                    </span>

                    {/* Clickable Spotlight Display Area */}
                    <button
                      type="button"
                      tabIndex={focusedProduct ? -1 : 0}
                      onClick={() => openFocusAt(index)}
                      aria-label={`Inspect ${product.name} in spotlight alcove`}
                      className="relative z-10 flex flex-1 w-full items-end justify-center bg-transparent px-4 pt-9 pb-2 focus:outline-none"
                    >
                      {imageUrl ? (
                        <img
                          src={imageUrl}
                          alt={product.name}
                          width={460}
                          height={460}
                          loading="lazy"
                          className={`mannequin-bust alcove-item-shadow max-h-[88%] w-auto max-w-[92%] object-contain object-bottom ${
                            meta.isMannequin ? 'scale-[1.03]' : 'scale-[0.93]'
                          }`}
                        />
                      ) : (
                        <span className="font-headline text-[14px] font-semibold tracking-[0.16em] text-white/45">
                          VESTYLE
                        </span>
                      )}
                    </button>

                    {/* Recessed Dark Stone Pedestal Plinth */}
                    <div
                      aria-hidden="true"
                      className="alcove-plinth h-4 w-full shrink-0 border-t border-white/10"
                    />
                  </div>

                  {/* Minimalist Caption Below Alcove */}
                  <div className="mt-3 flex flex-col gap-0.5 px-1 text-center">
                    <h3 className="truncate font-title text-[13px] font-medium text-white/95 sm:text-[14px]">
                      <button
                        type="button"
                        tabIndex={focusedProduct ? -1 : 0}
                        onClick={() => openFocusAt(index)}
                        className="max-w-full truncate transition-colors duration-150 hover:text-[#FFE2B5]"
                      >
                        {product.name}
                      </button>
                    </h3>
                    <p className="text-[12px] font-medium tabular-nums text-white/55">
                      {formatIDR(product.price)}
                    </p>
                  </div>
                </article>
              );
            })}
          </div>

          {/* =================================================================
              ZOOM FOCUS MODE OVERLAY (Hero Backlit Alcove + Purchase Panel)
             ================================================================= */}
          {focusedProduct && focusedMeta && focusedIndex !== null ? (
            <div
              role="dialog"
              aria-modal="false"
              aria-label={`Spotlight alcove inspection: ${focusedProduct.name}`}
              className="stage-focus-enter absolute inset-0 z-30 flex flex-col justify-between overflow-y-auto bg-[#0E0E11]/84 p-5 backdrop-blur-[5px] sm:p-8 lg:p-10"
            >
              {/* Focus Top Bar */}
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <span className="rounded-full border border-[#FFF0D4]/30 bg-[#FFF0D4]/10 px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.16em] text-[#FFF0D4]">
                    {focusedMeta.eyebrow}
                    {focusedMeta.isMannequin ? ' · Mannequin' : ' · Studio'}
                  </span>
                  <span className="text-[11px] font-medium tabular-nums text-white/55">
                    {String(focusedIndex + 1).padStart(2, '0')} /{' '}
                    {String(filteredItems.length).padStart(2, '0')}
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => stepFocus(-1)}
                    aria-label="Previous accessory"
                    className="press-scale inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/15 bg-white/5 text-white hover:border-white/45 hover:bg-white/10"
                  >
                    <span
                      className="material-symbols-outlined text-[18px]"
                      aria-hidden="true"
                    >
                      arrow_back
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => stepFocus(1)}
                    aria-label="Next accessory"
                    className="press-scale inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/15 bg-white/5 text-white hover:border-white/45 hover:bg-white/10"
                  >
                    <span
                      className="material-symbols-outlined text-[18px]"
                      aria-hidden="true"
                    >
                      arrow_forward
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setFocusedIndex(null)}
                    aria-label="Close accessory spotlight"
                    className="press-scale inline-flex min-h-9 items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-4 py-1.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-white hover:border-white/50 hover:bg-white/15"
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
              </div>

              {/* Split Focus View: Left Hero Backlit Alcove + Right Variant/Bag Card */}
              <div className="my-auto grid grid-cols-1 items-center gap-8 py-6 lg:grid-cols-12">
                {/* Left: Enlarged Backlit Spotlight Alcove */}
                <div className="flex flex-col items-center justify-center lg:col-span-7">
                  <div className="alcove-hero-niche relative flex h-[320px] w-full max-w-[440px] flex-col justify-between overflow-hidden rounded-[24px] border border-white/15 sm:h-[380px]">
                    {/* Overhead Pinpoint Fixture Strip */}
                    <div
                      aria-hidden="true"
                      className="mx-auto h-1 w-32 rounded-b-full bg-gradient-to-r from-transparent via-[#FFF4DC] to-transparent shadow-[0_6px_28px_6px_rgba(255,236,204,0.42)]"
                    />

                    <div className="relative z-10 flex flex-1 items-end justify-center px-6 pt-5 pb-3">
                      {focusedImageUrl ? (
                        <img
                          key={`${focusedProduct.id}-${activeAngleIdx}`}
                          src={focusedImageUrl}
                          alt={focusedProduct.name}
                          className="alcove-item-shadow max-h-[260px] w-auto max-w-[88%] object-contain object-bottom sm:max-h-[310px]"
                        />
                      ) : null}
                    </div>

                    <div
                      aria-hidden="true"
                      className="alcove-plinth h-6 w-full shrink-0 border-t border-white/15"
                    />
                  </div>

                  {/* Angle Toggle (Shown Only When Accessory Has >= 2 Photos) */}
                  {focusedImages.length >= 2 ? (
                    <div
                      role="tablist"
                      aria-label="Accessory viewing angle"
                      className="mt-4 inline-flex items-center rounded-full border border-white/15 bg-black/50 p-0.5"
                    >
                      {focusedImages.slice(0, 4).map((img, idx) => (
                        <button
                          key={img.id}
                          type="button"
                          role="tab"
                          aria-selected={activeAngleIdx === idx}
                          onClick={() => setActiveAngleIdx(idx)}
                          className={`min-h-8 rounded-full px-3.5 py-1 text-[10px] font-semibold uppercase tracking-[0.12em] transition-colors ${
                            activeAngleIdx === idx
                              ? 'bg-white text-[#141416]'
                              : 'text-white/65 hover:text-white'
                          }`}
                        >
                          {idx === 0 ? 'Front' : idx === 1 ? 'Detail' : `View ${idx + 1}`}
                        </button>
                      ))}
                    </div>
                  ) : null}
                </div>

                {/* Right: Dark Translucent Specs & Purchase Panel */}
                <div className="flex flex-col gap-4 rounded-2xl border border-white/12 bg-[#16161B]/92 p-5 shadow-2xl sm:p-6 lg:col-span-5">
                  <div>
                    <span className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[#FFF0D4]">
                      VESTYLE · {focusedMeta.eyebrow}
                    </span>
                    <h2 className="mt-1 font-headline text-[22px] font-semibold leading-[1.2] tracking-[-0.02em] text-white sm:text-[26px]">
                      {focusedProduct.name}
                    </h2>
                    <p className="mt-1.5 text-[18px] font-semibold tabular-nums text-white/95">
                      {formatIDR(focusedDisplayPrice)}
                    </p>
                    <p className="mt-2.5 line-clamp-3 text-[13px] leading-[1.6] text-white/65">
                      {focusedProduct.description}
                    </p>
                  </div>

                  {/* Color Selection */}
                  {focusedColors.length > 0 ? (
                    <div className="flex flex-col gap-2 border-t border-white/10 pt-3.5">
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="uppercase tracking-[0.12em] text-white/55">
                          Finish / Color
                        </span>
                        <span className="font-medium text-white">
                          {selectedColor}
                        </span>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        {focusedColors.map((color) => {
                          const active = color === selectedColor;
                          return (
                            <button
                              key={color}
                              type="button"
                              onClick={() => {
                                setSelectedColor(color);
                                const match = focusedProduct.variants.find(
                                  (v) => v.color === color && v.size === selectedSize,
                                );
                                if (!match) {
                                  const first = focusedProduct.variants.find(
                                    (v) => v.color === color,
                                  );
                                  setSelectedSize(first?.size ?? null);
                                }
                              }}
                              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-medium transition-colors ${
                                active
                                  ? 'border-white bg-white/15 text-white'
                                  : 'border-white/15 bg-transparent text-white/70 hover:border-white/40'
                              }`}
                            >
                              <span
                                style={{ backgroundColor: resolveColorHex(color) }}
                                className="h-2.5 w-2.5 rounded-full border border-white/30"
                                aria-hidden="true"
                              />
                              <span>{color}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  ) : null}

                  {/* Size Selector Chips */}
                  {focusedSizes.length > 0 ? (
                    <div className="flex flex-col gap-2 border-t border-white/10 pt-3.5">
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="uppercase tracking-[0.12em] text-white/55">
                          Size
                        </span>
                        <span className="font-medium tabular-nums text-white/80">
                          {focusedAvailableStock <= 0
                            ? 'Sold Out'
                            : focusedAvailableStock < 5
                              ? `Low Stock (${focusedAvailableStock} left)`
                              : `In Stock (${focusedAvailableStock} ready)`}
                        </span>
                      </div>

                      <div className="flex flex-wrap gap-2">
                        {focusedSizes.map((size) => {
                          const variantForSize = focusedProduct.variants.find(
                            (v) =>
                              (v.color ?? null) === (selectedColor ?? null) &&
                              v.size === size,
                          );
                          const isSelected = size === selectedSize;
                          const out = (variantForSize?.availableStock ?? 0) === 0;
                          return (
                            <button
                              key={size}
                              type="button"
                              onClick={() => setSelectedSize(size)}
                              className={`min-h-9 rounded-lg border px-3.5 py-1.5 text-[12px] font-medium transition-colors ${
                                isSelected
                                  ? 'border-white bg-white text-[#141416]'
                                  : 'border-white/15 bg-white/5 text-white/85 hover:border-white/45'
                              } ${out ? 'opacity-45 line-through' : ''}`}
                            >
                              {size}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  ) : null}

                  {/* Actions */}
                  <div className="mt-1 flex flex-col gap-2.5 border-t border-white/10 pt-4">
                    <div className="flex items-stretch gap-2">
                      <button
                        type="button"
                        disabled={!activeVariant || focusedAvailableStock <= 0}
                        onClick={handleAddFocusedToBag}
                        className="press-scale inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-full bg-white px-5 py-2.5 text-[12px] font-semibold uppercase tracking-[0.1em] text-[#141416] hover:bg-[#EAECEF] disabled:opacity-40"
                      >
                        <span
                          className="material-symbols-outlined text-[17px]"
                          aria-hidden="true"
                        >
                          shopping_bag
                        </span>
                        <span>
                          {focusedAvailableStock <= 0 ? 'Sold Out' : 'Add to Bag'}
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleWishlistToggle(focusedProduct)}
                        aria-label={
                          focusedIsSaved
                            ? 'Remove from wishlist'
                            : 'Save to wishlist'
                        }
                        aria-pressed={focusedIsSaved}
                        className={`press-scale inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full border ${
                          focusedIsSaved
                            ? 'border-[#FF8585]/60 bg-[#FF8585]/15 text-[#FF8585]'
                            : 'border-white/20 bg-white/5 text-white hover:border-white/50'
                        }`}
                      >
                        <span
                          className="material-symbols-outlined text-[19px]"
                          aria-hidden="true"
                          style={
                            focusedIsSaved
                              ? { fontVariationSettings: "'FILL' 1" }
                              : undefined
                          }
                        >
                          favorite
                        </span>
                      </button>
                    </div>

                    <div className="flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => onQuickView(focusedProduct)}
                        className="inline-flex min-h-9 flex-1 items-center justify-center rounded-full border border-white/15 bg-transparent px-4 py-1.5 text-[11px] font-medium text-white/80 transition-colors hover:border-white/45 hover:text-white"
                      >
                        Quick View Modal
                      </button>
                      <Link
                        to={`/products/${focusedProduct.slug}`}
                        className="inline-flex min-h-9 flex-1 items-center justify-center gap-1 rounded-full border border-white/15 bg-transparent px-4 py-1.5 text-[11px] font-medium text-white/80 transition-colors hover:border-white/45 hover:text-white"
                      >
                        <span>Full Product Page</span>
                        <span
                          className="material-symbols-outlined text-[14px]"
                          aria-hidden="true"
                        >
                          arrow_forward
                        </span>
                      </Link>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          ) : null}
        </div>
      )}
    </div>
  );
}
