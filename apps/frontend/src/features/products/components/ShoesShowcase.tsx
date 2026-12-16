import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuthStore } from '@/stores/auth.store';
import { useCartStore } from '@/stores/cart.store';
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
  const addItemToCart = useCartStore((state) => state.addItem);
  const wishlistItems = useWishlistStore((state) => state.items);
  const toggleWishlist = useWishlistStore((state) => state.toggleItem);
  const pushToast = useToastStore((state) => state.pushToast);

  const [sortOpen, setSortOpen] = useState(false);
  const [focusedIndex, setFocusedIndex] = useState<number | null>(null);
  const [activeAngleIdx, setActiveAngleIdx] = useState(0);
  const [selectedColor, setSelectedColor] = useState<string | null>(null);
  const [selectedSize, setSelectedSize] = useState<string | null>(null);

  const sortRef = useRef<HTMLDivElement | null>(null);
  const stageTopRef = useRef<HTMLDivElement | null>(null);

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

  // Reset focus when filtered list shrinks
  useEffect(() => {
    if (focusedIndex !== null && focusedIndex >= products.length) {
      setFocusedIndex(null);
    }
  }, [products.length, focusedIndex]);

  const focusedProduct =
    focusedIndex !== null ? (products[focusedIndex] ?? null) : null;

  // Sync default color/size & reset angle when focused shoe changes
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
      if (products.length === 0) return;
      setFocusedIndex((prev) => {
        if (prev === null) return 0;
        const next = (prev + delta + products.length) % products.length;
        return next;
      });
    },
    [products.length],
  );

  // Keyboard navigation inside zoom focus mode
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
    <div className="flex flex-col">
      {/* Editorial Minimalist Header Row: Bold Left Title + Right Breadcrumb */}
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

      {/* Action Toolbar: + Filter Button + Gender Pills + Right Sort */}
      <div className="relative z-30 mt-5 mb-6 flex flex-wrap items-center justify-between gap-4">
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
              className="motion-dropdown-pop absolute right-0 z-50 mt-1.5 min-w-[210px] overflow-hidden rounded-xl border border-outline bg-surface-container-lowest p-1.5 shadow-xl"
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
          DARK SPOTLIGHT 3D ILLUMINATED WALL SHELVES STAGE (#0E0E11)
         ===================================================================== */}
      <div
        ref={stageTopRef}
        className="dark-stage-wall relative min-h-[600px] overflow-hidden rounded-[28px] border border-white/10 px-4 py-7 text-white shadow-[0_24px_64px_rgba(10,10,14,0.28)] sm:px-8 sm:py-9 lg:px-10 lg:py-10"
      >
        {/* Subtle Architectural Top Gallery Strip */}
        <div className="mb-8 flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-4">
          <div className="flex items-center gap-2.5">
            <span
              aria-hidden="true"
              className="h-2 w-2 rounded-full bg-[#FFE2B5] shadow-[0_0_10px_#FFE2B5]"
            />
            <span className="text-[11px] font-semibold uppercase tracking-[0.18em] text-white/80">
              VESTYLE Footwear Wall · LED Display
            </span>
          </div>
          <span className="text-[11px] tracking-[0.06em] text-white/50">
            {products.length} {products.length === 1 ? 'pair' : 'pairs'} · Click any shoe to inspect on pedestal
          </span>
        </div>

        {/* Wall Shelf Grid Layer (Dims & Blurs Smoothly During Focus Mode) */}
        <div
          aria-hidden={focusedProduct !== null}
          className={`grid grid-cols-2 gap-x-4 gap-y-12 transition-[filter,opacity,transform] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] sm:grid-cols-3 sm:gap-x-6 lg:grid-cols-5 lg:gap-x-7 ${
            focusedProduct !== null
              ? 'pointer-events-none scale-[0.96] opacity-15 blur-[10px]'
              : 'scale-100 opacity-100 blur-0'
          }`}
        >
          {products.map((product, index) => {
            const primaryImage =
              product.images.find((i) => i.isPrimary) ?? product.images[0];
            const imageUrl = resolveAssetUrl(primaryImage?.url);
            const isSaved = wishlistItems.some(
              (item) => item.productId === product.id,
            );
            const isNew = NEW_COLLECTION_SHOE_SLUGS.has(product.slug);
            const uniqueColors = Array.from(
              new Set(
                product.variants
                  .map((v) => v.color)
                  .filter((c): c is string => Boolean(c)),
              ),
            ).slice(0, 4);

            return (
              <article
                key={product.id}
                className="shoe-led-bay group flex flex-col"
              >
                {/* Upper Lit Display Niche Above Wooden LED Shelf */}
                <div className="relative flex aspect-[1/0.94] w-full flex-col items-center justify-end overflow-visible px-2 pt-7 pb-1">
                  {/* Subtle Ambient Warm Wall Wash Behind Shoe */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-2 bottom-2 top-4 rounded-2xl bg-[radial-gradient(ellipse_at_50%_75%,rgba(255,222,172,0.12)_0%,transparent_72%)] opacity-80 transition-opacity duration-300 group-hover:opacity-100"
                  />

                  {/* Top-Right Status Pill */}
                  {!product.inStock ? (
                    <span className="pointer-events-none absolute top-1 right-1 z-10 rounded-full border border-white/15 bg-black/70 px-2 py-0.5 text-[9px] font-semibold uppercase tracking-[0.14em] text-white/80">
                      Sold Out
                    </span>
                  ) : isNew ? (
                    <span className="pointer-events-none absolute top-1 right-1 z-10 rounded-full border border-[#FFE2B5]/35 bg-[#FFE2B5]/12 px-2 py-0.5 text-[9px] font-semibold uppercase tracking-[0.14em] text-[#FFE8C2]">
                      New
                    </span>
                  ) : null}

                  {/* Top-Left Wishlist Heart */}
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
                    className={`absolute top-0.5 left-1 z-10 inline-flex h-8 w-8 items-center justify-center rounded-full border border-white/15 bg-black/55 backdrop-blur-sm transition-opacity duration-150 hover:border-white/40 focus-visible:opacity-100 ${
                      isSaved
                        ? 'text-[#FF8585] opacity-100'
                        : 'text-white/80 opacity-0 group-hover:opacity-100'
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

                  {/* Clickable Transparent Cutout Shoe Resting Directly on the LED Shelf */}
                  <button
                    type="button"
                    tabIndex={focusedProduct ? -1 : 0}
                    onClick={() => openFocusAt(index)}
                    aria-label={`Inspect ${product.name} on spotlight pedestal`}
                    className="relative z-10 flex h-full w-full items-end justify-center bg-transparent pb-0.5 focus:outline-none"
                  >
                    {imageUrl ? (
                      <img
                        src={imageUrl}
                        alt={product.name}
                        width={420}
                        height={420}
                        loading="lazy"
                        className="shoe-stage-shadow max-h-[165px] w-auto max-w-[92%] object-contain object-bottom transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:-translate-y-2 group-hover:scale-[1.06] sm:max-h-[180px]"
                      />
                    ) : (
                      <span className="font-headline text-[14px] font-semibold tracking-[0.16em] text-white/45">
                        VESTYLE
                      </span>
                    )}
                  </button>
                </div>

                {/* 3D Illuminated Warm-LED Wooden Display Ledge */}
                <div aria-hidden="true" className="shoe-led-shelf w-full" />

                {/* Clean Dark-Theme Shoe Caption Underneath Shelf */}
                <div className="mt-4 flex items-start justify-between gap-2 px-1">
                  <div className="min-w-0">
                    <h3 className="truncate font-title text-[13px] font-medium tracking-[-0.01em] text-white/95 sm:text-[14px]">
                      <button
                        type="button"
                        tabIndex={focusedProduct ? -1 : 0}
                        onClick={() => openFocusAt(index)}
                        className="max-w-full truncate text-left transition-colors duration-150 hover:text-[#FFE2B5]"
                      >
                        {product.name}
                      </button>
                    </h3>
                    <p className="mt-0.5 text-[12px] font-medium tabular-nums text-white/55">
                      {formatIDR(product.price)}
                    </p>
                  </div>

                  {uniqueColors.length > 0 ? (
                    <div
                      className="mt-1 flex shrink-0 items-center gap-1"
                      aria-label={`Available colors: ${uniqueColors.join(', ')}`}
                    >
                      {uniqueColors.map((color) => (
                        <span
                          key={color}
                          title={color}
                          style={{ backgroundColor: resolveColorHex(color) }}
                          className="h-2.5 w-2.5 rounded-full border border-white/30"
                        />
                      ))}
                    </div>
                  ) : null}
                </div>
              </article>
            );
          })}
        </div>

        {/* ===================================================================
            ZOOM FOCUS MODE OVERLAY (Lit 3D Pedestal + Compact Size & Bag Panel)
           =================================================================== */}
        {focusedProduct && focusedIndex !== null ? (
          <div
            role="dialog"
            aria-modal="false"
            aria-label={`Spotlight inspection: ${focusedProduct.name}`}
            className="stage-focus-enter absolute inset-0 z-30 flex flex-col justify-between overflow-y-auto bg-[#0E0E11]/82 p-5 backdrop-blur-[5px] sm:p-8 lg:p-10"
          >
            {/* Focus Top Header Bar */}
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <span className="rounded-full border border-[#FFE2B5]/30 bg-[#FFE2B5]/10 px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.16em] text-[#FFE8C2]">
                  {focusedProduct.category.name} · Footwear
                </span>
                <span className="text-[11px] font-medium tabular-nums text-white/55">
                  {String(focusedIndex + 1).padStart(2, '0')} /{' '}
                  {String(products.length).padStart(2, '0')}
                </span>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => stepFocus(-1)}
                  aria-label="Previous shoe"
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
                  aria-label="Next shoe"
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
                  aria-label="Close shoe spotlight"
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

            {/* Split Focus Stage: Left Lit Pedestal + Right Specs & Size Picker */}
            <div className="my-auto grid grid-cols-1 items-center gap-8 py-6 lg:grid-cols-12">
              {/* Left: Enlarged Shoe Resting on Glowing 3D LED Pedestal */}
              <div className="relative flex flex-col items-center justify-center lg:col-span-7">
                {/* Overhead Warm Spotlight Cone */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -top-10 h-[340px] w-[360px] rounded-full bg-[radial-gradient(ellipse_at_50%_38%,rgba(255,232,194,0.22)_0%,rgba(255,220,168,0.06)_48%,transparent_72%)]"
                />

                <div className="relative z-10 flex h-[260px] w-full items-end justify-center sm:h-[320px]">
                  {focusedImageUrl ? (
                    <img
                      key={`${focusedProduct.id}-${activeAngleIdx}`}
                      src={focusedImageUrl}
                      alt={focusedProduct.name}
                      className="shoe-stage-shadow max-h-[250px] w-auto max-w-[85%] object-contain object-bottom sm:max-h-[305px]"
                    />
                  ) : null}
                </div>

                {/* Sculpted 3D Warm-LED Pedestal Bar */}
                <div className="shoe-hero-pedestal relative z-0 mt-1 h-5 w-[82%] max-w-[420px] rounded-[4px]" />

                {/* Angle Switcher (Shown Automatically When Shoe Has >= 2 Photos, e.g. Chelsea Boot) */}
                {focusedImages.length >= 2 ? (
                  <div
                    role="tablist"
                    aria-label="Shoe viewing angle"
                    className="mt-5 inline-flex items-center rounded-full border border-white/15 bg-black/50 p-0.5"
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
                        {idx === 0 ? 'Profile' : idx === 1 ? 'Side View' : `View ${idx + 1}`}
                      </button>
                    ))}
                  </div>
                ) : null}
              </div>

              {/* Right: Sleek Dark Translucent Inspection & Purchase Card */}
              <div className="flex flex-col gap-4 rounded-2xl border border-white/12 bg-[#16161B]/92 p-5 shadow-2xl sm:p-6 lg:col-span-5">
                <div>
                  <span className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[#FFE2B5]">
                    VESTYLE · {focusedProduct.category.name} Footwear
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
                        Color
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
                        Select Size
                      </span>
                      <span className="font-medium tabular-nums text-white/80">
                        {focusedAvailableStock <= 0
                          ? 'Sold Out'
                          : focusedAvailableStock < 5
                            ? `Low Stock (${focusedAvailableStock} left)`
                            : `In Stock (${focusedAvailableStock} ready)`}
                      </span>
                    </div>

                    <div className="grid grid-cols-4 gap-2 sm:grid-cols-5">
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
                            className={`min-h-9 rounded-lg border px-2 py-1.5 text-[12px] font-medium transition-colors ${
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

                {/* Actions: Add to Bag + Wishlist + Quick View / Full Page */}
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
    </div>
  );
}
