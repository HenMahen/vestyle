import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type MouseEvent as ReactMouseEvent,
} from 'react';
import { createPortal } from 'react-dom';
import { Link, useNavigate } from 'react-router-dom';
import { useAuthStore } from '@/stores/auth.store';
import { useMotionStore } from '@/stores/motion.store';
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
  'acetate-frames': { group: 'eyewear', eyebrow: 'Eyewear', isMannequin: true },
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
  'round-wire-optical-frames': {
    group: 'eyewear',
    eyebrow: 'Eyewear',
    isMannequin: true,
  },
  'sand-wool-cap': { group: 'headwear', eyebrow: 'Headwear', isMannequin: true },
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
  'espresso-calf-tote': { group: 'bags', eyebrow: 'Bags', isMannequin: false },
  'olive-leather-tote': { group: 'bags', eyebrow: 'Bags', isMannequin: false },
  'navy-crossbody-bag': { group: 'bags', eyebrow: 'Bags', isMannequin: false },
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
  'matte-black-square-glasses': {
    group: 'eyewear',
    eyebrow: 'Eyewear',
    isMannequin: true,
  },
  'gloss-black-optical-glasses': {
    group: 'eyewear',
    eyebrow: 'Eyewear',
    isMannequin: true,
  },
  'noir-leather-dress-watch': {
    group: 'watches',
    eyebrow: 'Watches',
    isMannequin: false,
  },
  'black-nylon-messenger-sling': {
    group: 'bags',
    eyebrow: 'Bags',
    isMannequin: false,
  },
  'black-slouchy-leather-shoulder-bag': {
    group: 'bags',
    eyebrow: 'Bags',
    isMannequin: false,
  },
  'silver-buckle-black-leather-belt': {
    group: 'bags',
    eyebrow: 'Leather Goods',
    isMannequin: false,
  },
  'natural-canvas-everyday-tote': {
    group: 'bags',
    eyebrow: 'Bags',
    isMannequin: false,
  },
  'black-buckled-mini-shoulder-bag': {
    group: 'bags',
    eyebrow: 'Bags',
    isMannequin: false,
  },
  'oversized-black-soft-messenger-tote': {
    group: 'bags',
    eyebrow: 'Bags',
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
  const wishlistItems = useWishlistStore((state) => state.items);
  const toggleWishlist = useWishlistStore((state) => state.toggleItem);
  const triggerWishlistLove = useMotionStore(
    (state) => state.triggerWishlistLove,
  );
  const pushToast = useToastStore((state) => state.pushToast);

  const [activeGroup, setActiveGroup] = useState<AccessoryGroup>('all');
  const [focusedIndex, setFocusedIndex] = useState<number | null>(null);
  const [activeAngleIdx, setActiveAngleIdx] = useState(0);
  const [selectedColor, setSelectedColor] = useState<string | null>(null);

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
      return;
    }
    const firstAvailable =
      focusedProduct.variants.find((v) => v.availableStock > 0) ??
      focusedProduct.variants[0];
    setSelectedColor(firstAvailable?.color ?? null);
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

  // Lock page scroll + handle Escape/Arrow navigation inside viewport-centered modal
  useEffect(() => {
    if (focusedIndex === null) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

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
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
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

  function handleWishlistToggle(
    product: ProductItem,
    event?: ReactMouseEvent<HTMLButtonElement>,
  ) {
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
    if (result.saved) {
      const pImg = product.images.find((i) => i.isPrimary) ?? product.images[0];
      triggerWishlistLove({
        imageUrl: resolveAssetUrl(pImg?.url),
        productName: product.name,
        sourceEl: event?.currentTarget ?? null,
      });
    } else {
      pushToast('Removed from wishlist.', 'info');
    }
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

  // Unified Zero-Scroll Viewport-Centered Modal (Matches Tops & Bottoms Focus View 1:1)
  const focusModal =
    focusedProduct && focusedMeta && focusedIndex !== null ? (
      <div
        role="presentation"
        onClick={() => setFocusedIndex(null)}
        className="motion-backdrop-in fixed inset-0 z-[100] flex items-center justify-center bg-black/45 p-3 backdrop-blur-[4px] sm:p-6"
      >
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="accessory-focus-title"
          onClick={(e) => e.stopPropagation()}
          className="stage-focus-enter relative flex max-h-[92vh] w-full max-w-[780px] flex-col justify-between overflow-hidden rounded-[28px] border border-outline bg-gradient-to-b from-[#FAF9F7] via-[#FFFFFF] to-[#F7F6F4] px-5 py-5 shadow-[0_28px_80px_rgba(16,16,20,0.28)] sm:px-8 sm:py-6"
        >
          {/* Focus Header Bar */}
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <span className="rounded-full border border-outline bg-white/90 px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-on-surface">
                {focusedProduct.category.name} · {focusedMeta.eyebrow}
              </span>
              <span className="text-[11px] font-medium tabular-nums text-on-surface-variant">
                {String(focusedIndex + 1).padStart(2, '0')} /{' '}
                {String(filteredItems.length).padStart(2, '0')}
              </span>
            </div>

            <button
              type="button"
              onClick={() => setFocusedIndex(null)}
              aria-label="Exit focused accessory view"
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

          {/* Center Expanded Accessory + Floating Prev/Next Arrows */}
          <div className="relative my-2 flex h-[280px] shrink-0 items-center justify-center py-2 sm:h-[345px]">
            <button
              type="button"
              disabled={filteredItems.length <= 1}
              onClick={() => stepFocus(-1)}
              aria-label="Previous accessory"
              className="press-scale absolute left-0 top-1/2 z-20 inline-flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-outline bg-white/95 text-on-surface shadow-sm hover:border-on-surface disabled:opacity-30 sm:h-11 sm:w-11"
            >
              <span
                className="material-symbols-outlined text-[20px]"
                aria-hidden="true"
              >
                arrow_back
              </span>
            </button>

            <div className="relative flex flex-col items-center justify-center">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -bottom-2 left-1/2 h-5 w-48 -translate-x-1/2 rounded-full bg-[radial-gradient(ellipse_at_center,rgba(20,20,24,0.14)_0%,transparent_72%)]"
              />

              {focusedImageUrl ? (
                <img
                  key={`${focusedProduct.id}-${activeAngleIdx}`}
                  src={focusedImageUrl}
                  alt={focusedProduct.name}
                  width={560}
                  height={560}
                  draggable={false}
                  className="rail-garment-shadow-active relative z-10 h-[250px] w-auto max-w-[290px] object-contain sm:h-[315px] sm:max-w-[350px]"
                />
              ) : null}
            </div>

            <button
              type="button"
              disabled={filteredItems.length <= 1}
              onClick={() => stepFocus(1)}
              aria-label="Next accessory"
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

          {/* Bottom Focus Control Dock: Angle Tabs, Color Info, Title/Price, See Availability + Full Details */}
          <div className="mx-auto flex w-full max-w-[560px] flex-col items-center gap-2.5 text-center">
            <div className="flex flex-wrap items-center justify-center gap-2.5">
              {focusedImages.length >= 2 ? (
                <div
                  role="tablist"
                  aria-label="Accessory viewing angle"
                  className="inline-flex items-center rounded-full border border-outline bg-white/95 p-0.5 shadow-xs"
                >
                  {focusedImages.slice(0, 4).map((img, idx) => {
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
              <h2
                id="accessory-focus-title"
                className="font-headline text-[21px] font-semibold tracking-[-0.02em] text-on-surface sm:text-[24px]"
              >
                {focusedProduct.name}
              </h2>
              <p className="mt-0.5 text-[15px] font-medium tabular-nums text-on-surface-variant">
                {formatIDR(focusedProduct.price)}
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => {
                  const p = focusedProduct;
                  setFocusedIndex(null);
                  onQuickView(p);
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
                to={`/products/${focusedProduct.slug}`}
                onClick={() => setFocusedIndex(null)}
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
      </div>
    ) : null;

  return (
    <div className="flex flex-col gap-6">
      {/* Accessory Type Filter Pills */}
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

      {/* Warm limestone recessed architectural alcoves gallery */}
      {filteredItems.length === 0 ? (
        <div className="rounded-2xl bg-surface p-12 text-center">
          <p className="font-headline text-[20px] font-semibold text-on-surface">
            No accessories in this category
          </p>
          <button
            type="button"
            onClick={() => setActiveGroup('all')}
            className="mt-4 inline-flex min-h-11 items-center rounded-full bg-primary px-5 py-2 text-[12px] font-medium text-on-primary hover:bg-secondary"
          >
            Show All Pieces
          </button>
        </div>
      ) : (
        <div className="boutique-wall-stage relative overflow-hidden rounded-[28px] border border-[#E5E1D8] px-4 py-7 sm:px-8 sm:py-9 lg:px-10 lg:py-10">
          {/* Top gallery header */}
          <div className="mb-8 flex flex-wrap items-center justify-between gap-2 border-b border-[#DED9CE] pb-4">
            <span className="text-[11px] font-semibold uppercase tracking-[0.16em] text-on-surface">
              VESTYLE Atelier Alcoves
            </span>
            <span className="text-[11px] tracking-[0.04em] text-on-surface-variant">
              {filteredItems.length}{' '}
              {filteredItems.length === 1 ? 'piece' : 'pieces'} · Click any alcove to inspect
            </span>
          </div>

          {/* 3D Recessed Plaster Alcove Gallery Grid */}
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 sm:gap-5 lg:grid-cols-5 lg:gap-6">
            {filteredItems.map(({ product, meta }, index) => {
              const primaryImage =
                product.images.find((i) => i.isPrimary) ?? product.images[0];
              const imageUrl = resolveAssetUrl(primaryImage?.url);
              const isSaved = wishlistItems.some(
                (item) => item.productId === product.id,
              );
              const primaryColor = product.variants[0]?.color ?? null;

              return (
                <article
                  key={product.id}
                  className="mannequin-slot group flex flex-col"
                >
                  {/* Carved 3D Architectural Shadowbox Niche with Stone Plinth */}
                  <div className="alcove-niche-3d relative flex aspect-[4/5] w-full flex-col justify-between overflow-hidden rounded-2xl border border-[#D4CFC4] transition-colors duration-300 group-hover:border-[#AEA79A]">
                    {/* Top-left wishlist heart */}
                    <button
                      type="button"
                      onClick={(e) => handleWishlistToggle(product, e)}
                      aria-label={
                        isSaved
                          ? `Remove ${product.name} from wishlist`
                          : `Save ${product.name} to wishlist`
                      }
                      aria-pressed={isSaved}
                      className={`press-scale absolute top-2 left-2 z-20 inline-flex h-11 w-11 items-center justify-center rounded-full border border-[#D8D3C9] bg-white/95 shadow-xs transition-opacity duration-150 hover:border-on-surface focus-visible:opacity-100 ${
                        isSaved
                          ? 'text-[#BE2447] opacity-100'
                          : 'text-on-surface opacity-100 md:opacity-0 md:group-hover:opacity-100'
                      }`}
                    >
                      <span
                        className="material-symbols-outlined text-[18px]"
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

                    {/* Top-right category eyebrow */}
                    <span className="pointer-events-none absolute top-3 right-3 z-10 rounded-full border border-[#D4CFC4] bg-white/90 px-2 py-0.5 text-[9px] font-semibold uppercase tracking-[0.11em] text-on-surface-variant">
                      {meta.eyebrow}
                    </span>

                    {/* Clickable display interior */}
                    <button
                      type="button"
                      onClick={() => setFocusedIndex(index)}
                      aria-label={`Inspect ${product.name} in alcove`}
                      className="relative z-10 flex flex-1 w-full items-end justify-center rounded-xl bg-transparent px-4 pt-9 pb-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2"
                    >
                      {/* Grounded Contact Shadow on Plinth Surface */}
                      <div
                        aria-hidden="true"
                        className="shoe-sole-shadow pointer-events-none absolute bottom-0.5 left-1/2 h-3.5 w-[60%] -translate-x-1/2 rounded-full"
                      />
                      {imageUrl ? (
                        <img
                          src={imageUrl}
                          alt={product.name}
                          width={460}
                          height={460}
                          loading="lazy"
                          className={`mannequin-bust relative z-10 max-h-[88%] w-auto max-w-[90%] object-contain object-bottom ${
                            meta.isMannequin ? 'scale-[1.02]' : 'scale-[0.92]'
                          }`}
                        />
                      ) : (
                        <span className="font-headline text-[14px] font-semibold tracking-[0.16em] text-on-surface-variant">
                          VESTYLE
                        </span>
                      )}
                    </button>

                    {/* 3D Projecting Travertine Pedestal Plinth */}
                    <div aria-hidden="true" className="w-full shrink-0">
                      <div className="alcove-plinth-top" />
                      <div className="alcove-plinth-front" />
                    </div>
                  </div>

                  {/* Clean Editorial Caption Underneath Alcove */}
                  <div className="mt-3 flex items-start justify-between gap-2 px-1">
                    <div className="min-w-0">
                      <h3 className="truncate font-title text-[13px] font-semibold text-on-surface sm:text-[14px]">
                        <button
                          type="button"
                          onClick={() => setFocusedIndex(index)}
                          className="max-w-full truncate text-left transition-colors duration-150 hover:text-accent"
                        >
                          {product.name}
                        </button>
                      </h3>
                      <p className="mt-0.5 text-[12px] font-medium tabular-nums text-on-surface-variant">
                        {formatIDR(product.price)}
                      </p>
                    </div>

                    {primaryColor ? (
                      <span
                        title={primaryColor}
                        aria-label={`Color: ${primaryColor}`}
                        style={{ backgroundColor: resolveColorHex(primaryColor) }}
                        className="mt-1 h-2.5 w-2.5 shrink-0 rounded-full border border-black/20"
                      />
                    ) : null}
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      )}

      {focusModal && typeof document !== 'undefined'
        ? createPortal(focusModal, document.body)
        : focusModal}
    </div>
  );
}
