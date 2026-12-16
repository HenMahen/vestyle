import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type MouseEvent as ReactMouseEvent,
  type ReactNode,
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

export type ShoesSortValue =
  | 'createdAt:DESC'
  | 'price:ASC'
  | 'price:DESC'
  | 'name:ASC'
  | 'popularity:DESC';

interface ShoesShowcaseProps {
  products: ProductItem[];
  categorySlug: 'all' | 'men' | 'women';
  onCategoryChange: (next: 'all' | 'men' | 'women') => void;
  sortOption: ShoesSortValue;
  sortLabels: Record<ShoesSortValue, string>;
  onSortChange: (next: ShoesSortValue) => void;
  showAdvancedFilters: boolean;
  onToggleAdvancedFilters: () => void;
  filterPanel?: ReactNode;
  onQuickView: (product: ProductItem) => void;
}

const NEW_COLLECTION_SHOE_SLUGS = new Set([
  'slouchy-knee-high-boot',
  'pointed-knee-high-boot',
  'ivory-cross-strap-sandal',
  'chunky-black-leather-derby',
  'cream-low-top-court-sneaker',
  'crisp-white-leather-sneaker',
  'chunky-lace-up-platform-boot',
  'pointed-ivory-stiletto-pump',
]);

function chunkProducts<T>(items: T[], size: number): T[][] {
  const rows: T[][] = [];
  for (let i = 0; i < items.length; i += size) {
    rows.push(items.slice(i, i + size));
  }
  return rows;
}

export function ShoesShowcase({
  products,
  categorySlug,
  onCategoryChange,
  sortOption,
  sortLabels,
  onSortChange,
  showAdvancedFilters,
  onToggleAdvancedFilters,
  filterPanel,
  onQuickView,
}: ShoesShowcaseProps) {
  const navigate = useNavigate();
  const user = useAuthStore((state) => state.user);
  const wishlistItems = useWishlistStore((state) => state.items);
  const toggleWishlist = useWishlistStore((state) => state.toggleItem);
  const triggerWishlistLove = useMotionStore(
    (state) => state.triggerWishlistLove,
  );
  const pushToast = useToastStore((state) => state.pushToast);

  const [sortOpen, setSortOpen] = useState(false);
  const [focusedIndex, setFocusedIndex] = useState<number | null>(null);
  const [activeAngleIdx, setActiveAngleIdx] = useState(0);
  const [selectedColor, setSelectedColor] = useState<string | null>(null);

  const sortRef = useRef<HTMLDivElement | null>(null);

  // Close sort dropdown on Escape or outside click
  useEffect(() => {
    if (!sortOpen) return;
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') setSortOpen(false);
    }
    function onClickOutside(event: MouseEvent) {
      if (sortRef.current && !sortRef.current.contains(event.target as Node)) {
        setSortOpen(false);
      }
    }
    window.addEventListener('keydown', onKeyDown);
    document.addEventListener('mousedown', onClickOutside);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('mousedown', onClickOutside);
    };
  }, [sortOpen]);

  useEffect(() => {
    if (focusedIndex !== null && focusedIndex >= products.length) {
      setFocusedIndex(null);
    }
  }, [products.length, focusedIndex]);

  const focusedProduct =
    focusedIndex !== null ? (products[focusedIndex] ?? null) : null;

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
      if (products.length === 0) return;
      setFocusedIndex((prev) => {
        if (prev === null) return 0;
        return (prev + delta + products.length) % products.length;
      });
    },
    [products.length],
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

  const desktopShelfRows = useMemo(() => chunkProducts(products, 5), [products]);

  const headingTitle =
    categorySlug === 'men'
      ? 'Men Shoes'
      : categorySlug === 'women'
        ? 'Women Shoes'
        : 'All Shoes';

  const genderCrumb =
    categorySlug === 'men'
      ? 'Men'
      : categorySlug === 'women'
        ? 'Women'
        : 'All';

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

  const focusedImageUrl = resolveAssetUrl(
    focusedImages[activeAngleIdx]?.url ?? focusedImages[0]?.url,
  );

  // Unified Zero-Scroll Viewport-Centered Modal (Matches Tops & Bottoms Focus View 1:1)
  const focusModal =
    focusedProduct && focusedIndex !== null ? (
      <div
        role="presentation"
        onClick={() => setFocusedIndex(null)}
        className="motion-backdrop-in fixed inset-0 z-[100] flex items-center justify-center bg-black/45 p-3 backdrop-blur-[4px] sm:p-6"
      >
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="shoe-focus-title"
          onClick={(e) => e.stopPropagation()}
          className="stage-focus-enter relative flex max-h-[92vh] w-full max-w-[780px] flex-col justify-between overflow-hidden rounded-[28px] border border-outline bg-gradient-to-b from-[#FAF9F7] via-[#FFFFFF] to-[#F7F6F4] px-5 py-5 shadow-[0_28px_80px_rgba(16,16,20,0.28)] sm:px-8 sm:py-6"
        >
          {/* Focus Header Bar */}
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <span className="rounded-full border border-outline bg-white/90 px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-on-surface">
                {focusedProduct.category.name} · Shoes
              </span>
              <span className="text-[11px] font-medium tabular-nums text-on-surface-variant">
                {String(focusedIndex + 1).padStart(2, '0')} /{' '}
                {String(products.length).padStart(2, '0')}
              </span>
            </div>

            <button
              type="button"
              onClick={() => setFocusedIndex(null)}
              aria-label="Exit focused shoe view"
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

          {/* Center Expanded Shoe + Floating Prev/Next Arrows */}
          <div className="relative my-2 flex flex-1 items-center justify-center py-2">
            <button
              type="button"
              disabled={products.length <= 1}
              onClick={() => stepFocus(-1)}
              aria-label="Previous shoe"
              className="press-scale absolute left-0 z-20 inline-flex h-10 w-10 items-center justify-center rounded-full border border-outline bg-white/95 text-on-surface shadow-sm hover:border-on-surface disabled:opacity-30 sm:h-11 sm:w-11"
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
                  draggable={false}
                  className="rail-garment-shadow-active relative z-10 h-[240px] w-auto max-w-[290px] object-contain sm:h-[310px] sm:max-w-[360px]"
                />
              ) : null}
            </div>

            <button
              type="button"
              disabled={products.length <= 1}
              onClick={() => stepFocus(1)}
              aria-label="Next shoe"
              className="press-scale absolute right-0 z-20 inline-flex h-10 w-10 items-center justify-center rounded-full border border-outline bg-white/95 text-on-surface shadow-sm hover:border-on-surface disabled:opacity-30 sm:h-11 sm:w-11"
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
                  aria-label="Shoe viewing angle"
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
                id="shoe-focus-title"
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
    <div className="flex flex-col">
      {/* Editorial Header Row */}
      <div className="flex flex-wrap items-baseline justify-between gap-3">
        <h1
          id="category-showcase-heading"
          className="font-display text-[28px] font-bold tracking-[-0.03em] text-on-surface sm:text-[34px]"
        >
          {headingTitle}
        </h1>

        <nav
          aria-label="Breadcrumb"
          className="flex items-center gap-2 text-[12px] text-on-surface-variant"
        >
          <Link
            to="/"
            className="transition-colors duration-150 hover:text-on-surface"
          >
            Home
          </Link>
          <span aria-hidden="true" className="text-outline-variant">
            &rsaquo;
          </span>
          <span>{genderCrumb}</span>
          <span aria-hidden="true" className="text-outline-variant">
            &rsaquo;
          </span>
          <span className="font-medium text-on-surface">Shoes</span>
        </nav>
      </div>

      {/* Action Toolbar (Strictly z-10 so sticky z-50 Navbar NEVER overlaps!) */}
      <div className="relative z-10 mt-5 mb-6 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={onToggleAdvancedFilters}
            aria-expanded={showAdvancedFilters}
            className="press-scale inline-flex min-h-10 items-center gap-1.5 rounded-lg bg-[#141416] px-4 py-2 text-[12px] font-medium tracking-[0.02em] text-white hover:bg-[#27272A]"
          >
            <span aria-hidden="true" className="text-[14px] leading-none">
              {showAdvancedFilters ? '−' : '+'}
            </span>
            <span>Filter</span>
          </button>

          <div
            role="group"
            aria-label="Filter shoes by gender"
            className="flex items-center gap-1.5"
          >
            {(['all', 'women', 'men'] as const).map((gender) => {
              const active = categorySlug === gender;
              return (
                <button
                  key={gender}
                  type="button"
                  aria-pressed={active}
                  onClick={() => onCategoryChange(gender)}
                  className={`press-scale min-h-10 rounded-lg px-3.5 py-2 text-[12px] font-medium transition-colors duration-150 ${
                    active
                      ? 'bg-[#F1F2F4] text-on-surface'
                      : 'bg-transparent text-on-surface-variant hover:bg-[#F7F7F8] hover:text-on-surface'
                  }`}
                >
                  {gender === 'all'
                    ? 'All'
                    : gender === 'women'
                      ? 'Women'
                      : 'Men'}
                </button>
              );
            })}
          </div>
        </div>

        {/* Right Borderless Sort By Menu */}
        <div ref={sortRef} className="relative">
          <button
            type="button"
            onClick={() => setSortOpen((prev) => !prev)}
            aria-haspopup="listbox"
            aria-expanded={sortOpen}
            className="inline-flex min-h-10 items-center gap-1.5 rounded-lg px-2 py-2 text-[13px] text-on-surface-variant transition-colors duration-150 hover:text-on-surface"
          >
            <span>Sort by:</span>
            <span className="font-semibold text-on-surface">
              {sortLabels[sortOption]}
            </span>
            <span
              className={`material-symbols-outlined text-[18px] text-on-surface transition-transform duration-200 ${
                sortOpen ? 'rotate-180' : ''
              }`}
              aria-hidden="true"
            >
              expand_more
            </span>
          </button>

          {sortOpen ? (
            <div
              role="listbox"
              aria-label="Sort shoes"
              className="motion-dropdown-pop absolute right-0 z-20 mt-1.5 min-w-[210px] overflow-hidden rounded-xl border border-outline bg-surface-container-lowest p-1.5 shadow-xl"
            >
              {(Object.keys(sortLabels) as ShoesSortValue[]).map((opt) => {
                const selected = sortOption === opt;
                return (
                  <button
                    key={opt}
                    type="button"
                    role="option"
                    aria-selected={selected}
                    onClick={() => {
                      onSortChange(opt);
                      setSortOpen(false);
                    }}
                    className={`flex min-h-9 w-full items-center justify-between rounded-lg px-3 py-1.5 text-left text-[13px] font-medium ${
                      selected
                        ? 'bg-surface-container-low text-on-surface'
                        : 'text-on-surface-variant hover:bg-surface-container-low/60 hover:text-on-surface'
                    }`}
                  >
                    <span>{sortLabels[opt]}</span>
                    {selected ? (
                      <span
                        className="material-symbols-outlined text-[16px] text-accent"
                        aria-hidden="true"
                      >
                        check
                      </span>
                    ) : null}
                  </button>
                );
              })}
            </div>
          ) : null}
        </div>
      </div>

      {/* Collapsible Advanced Filters Slot Directly Below + Filter */}
      {filterPanel}

      {/* =====================================================================
          COHESIVE WARM LIMESTONE 3D ARCHITECTURAL FOOTWEAR WALL
          Continuous 3D Sculpted Walnut Shelves + Grounded Contact Shadows
         ===================================================================== */}
      <div className="boutique-wall-stage relative overflow-hidden rounded-[28px] border border-[#E5E1D8] px-4 py-7 sm:px-8 sm:py-9 lg:px-10 lg:py-10">
        {/* Top Gallery Wall Header Strip */}
        <div className="mb-8 flex flex-wrap items-center justify-between gap-2 border-b border-[#DED9CE] pb-4">
          <div className="flex items-center gap-2.5">
            <span
              aria-hidden="true"
              className="h-2 w-2 rounded-full bg-[#5C412E]"
            />
            <span className="text-[11px] font-semibold uppercase tracking-[0.16em] text-on-surface">
              VESTYLE Footwear Wall · Architectural Walnut Shelves
            </span>
          </div>
          <span className="text-[11px] tracking-[0.04em] text-on-surface-variant">
            {products.length} {products.length === 1 ? 'pair' : 'pairs'} · Click any shoe to inspect on pedestal
          </span>
        </div>

        {/* DESKTOP (lg+): Continuous Full-Width 3D Architectural Wall Shelves (5 Shoes Per Walnut Plank) */}
        <div className="hidden flex-col gap-12 lg:flex">
          {desktopShelfRows.map((rowItems, rowIdx) => (
            <div key={rowIdx} className="shoe-shelf-row-3d flex flex-col">
              {/* Row of 5 Shoes Resting Physically on the Top Plane of the 3D Shelf */}
              <div className="relative z-10 -mb-[14px] grid grid-cols-5 gap-5 px-4">
                {rowItems.map((product, colIdx) => {
                  const globalIdx = rowIdx * 5 + colIdx;
                  const primaryImage =
                    product.images.find((i) => i.isPrimary) ?? product.images[0];
                  const imageUrl = resolveAssetUrl(primaryImage?.url);
                  const isSaved = wishlistItems.some(
                    (item) => item.productId === product.id,
                  );
                  const isNew = NEW_COLLECTION_SHOE_SLUGS.has(product.slug);

                  return (
                    <div
                      key={product.id}
                      className="shoe-bay-hover group relative flex h-[210px] flex-col items-center justify-end"
                    >
                      {/* Top-Right Status Badge */}
                      {!product.inStock ? (
                        <span className="pointer-events-none absolute top-0 right-0 z-20 rounded-full bg-[#141416] px-2.5 py-0.5 text-[9px] font-semibold uppercase tracking-[0.12em] text-white">
                          Sold Out
                        </span>
                      ) : isNew ? (
                        <span className="pointer-events-none absolute top-0 right-0 z-20 rounded-full border border-[#D4CEC2] bg-white/85 px-2.5 py-0.5 text-[9px] font-semibold uppercase tracking-[0.12em] text-on-surface">
                          New
                        </span>
                      ) : null}

                      {/* Top-Left Wishlist Heart */}
                      <button
                        type="button"
                        onClick={(e) => handleWishlistToggle(product, e)}
                        aria-label={
                          isSaved
                            ? `Remove ${product.name} from wishlist`
                            : `Save ${product.name} to wishlist`
                        }
                        aria-pressed={isSaved}
                        className={`press-scale absolute top-0 left-0 z-20 inline-flex h-8 w-8 items-center justify-center rounded-full border border-[#DBD6CB] bg-white/90 shadow-xs transition-opacity duration-150 hover:border-on-surface focus-visible:opacity-100 ${
                          isSaved
                            ? 'text-[#D9385A] opacity-100'
                            : 'text-on-surface opacity-0 group-hover:opacity-100'
                        }`}
                      >
                        <span
                          className="material-symbols-outlined text-[16px]"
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

                      {/* Grounded Sole Contact Shadow Right on Top Shelf Plane */}
                      <div
                        aria-hidden="true"
                        className="shoe-sole-shadow pointer-events-none absolute bottom-1 left-1/2 h-4 w-[72%] -translate-x-1/2 rounded-full"
                      />

                      <button
                        type="button"
                        onClick={() => setFocusedIndex(globalIdx)}
                        aria-label={`Inspect ${product.name}`}
                        className="relative z-10 flex h-full w-full items-end justify-center bg-transparent pb-1.5 focus:outline-none"
                      >
                        {imageUrl ? (
                          <img
                            src={imageUrl}
                            alt={product.name}
                            width={420}
                            height={420}
                            loading="lazy"
                            className="shoe-item-3d max-h-[178px] w-auto max-w-[90%] object-contain object-bottom"
                          />
                        ) : (
                          <span className="font-headline text-[14px] font-semibold tracking-[0.16em] text-on-surface-variant">
                            VESTYLE
                          </span>
                        )}
                      </button>
                    </div>
                  );
                })}
              </div>

              {/* Unified Full-Width 3D Two-Plane Sculpted Walnut Shelf */}
              <div aria-hidden="true" className="shoe-shelf-plank-wrap">
                <div className="shoe-shelf-top-plane" />
                <div className="shoe-shelf-front-edge" />
              </div>

              {/* Clean Row Captions Directly Underneath the Walnut Shelf */}
              <div className="mt-4 grid grid-cols-5 gap-5 px-4">
                {rowItems.map((product, colIdx) => {
                  const globalIdx = rowIdx * 5 + colIdx;
                  const primaryColor = product.variants[0]?.color ?? null;
                  return (
                    <div
                      key={product.id}
                      className="flex items-start justify-between gap-2 px-0.5"
                    >
                      <div className="min-w-0">
                        <h3 className="truncate font-title text-[14px] font-semibold tracking-[-0.01em] text-on-surface">
                          <button
                            type="button"
                            onClick={() => setFocusedIndex(globalIdx)}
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
                  );
                })}
              </div>
            </div>
          ))}
        </div>

        {/* MOBILE / TABLET (< lg): Individual 3D Walnut Ledge Bays */}
        <div className="grid grid-cols-2 gap-x-4 gap-y-9 sm:grid-cols-3 lg:hidden">
          {products.map((product, index) => {
            const primaryImage =
              product.images.find((i) => i.isPrimary) ?? product.images[0];
            const imageUrl = resolveAssetUrl(primaryImage?.url);
            const primaryColor = product.variants[0]?.color ?? null;
            const isNew = NEW_COLLECTION_SHOE_SLUGS.has(product.slug);

            return (
              <article
                key={product.id}
                className="shoe-bay-hover group flex flex-col"
              >
                <div className="relative -mb-[10px] flex h-[165px] flex-col items-center justify-end px-2">
                  {isNew && product.inStock ? (
                    <span className="pointer-events-none absolute top-0 right-1 z-20 rounded-full border border-[#D4CEC2] bg-white/85 px-2 py-0.5 text-[9px] font-semibold uppercase tracking-[0.12em] text-on-surface">
                      New
                    </span>
                  ) : null}
                  <div
                    aria-hidden="true"
                    className="shoe-sole-shadow pointer-events-none absolute bottom-1 left-1/2 h-3.5 w-[70%] -translate-x-1/2 rounded-full"
                  />
                  <button
                    type="button"
                    onClick={() => setFocusedIndex(index)}
                    aria-label={`Inspect ${product.name}`}
                    className="relative z-10 flex h-full w-full items-end justify-center bg-transparent pb-1 focus:outline-none"
                  >
                    {imageUrl ? (
                      <img
                        src={imageUrl}
                        alt={product.name}
                        width={320}
                        height={320}
                        loading="lazy"
                        className="shoe-item-3d max-h-[145px] w-auto max-w-[90%] object-contain object-bottom"
                      />
                    ) : null}
                  </button>
                </div>

                <div aria-hidden="true" className="shoe-shelf-plank-wrap">
                  <div className="shoe-shelf-top-plane" />
                  <div className="shoe-shelf-front-edge" />
                </div>

                <div className="mt-3 flex items-start justify-between gap-2 px-1">
                  <div className="min-w-0">
                    <h3 className="truncate font-title text-[13px] font-semibold text-on-surface">
                      <button
                        type="button"
                        onClick={() => setFocusedIndex(index)}
                        className="max-w-full truncate text-left"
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

      {focusModal && typeof document !== 'undefined'
        ? createPortal(focusModal, document.body)
        : focusModal}
    </div>
  );
}
