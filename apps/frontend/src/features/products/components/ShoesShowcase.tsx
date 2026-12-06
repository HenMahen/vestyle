import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuthStore } from '@/stores/auth.store';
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
  const wishlistItems = useWishlistStore((state) => state.items);
  const toggleWishlist = useWishlistStore((state) => state.toggleItem);
  const pushToast = useToastStore((state) => state.pushToast);

  const [sortOpen, setSortOpen] = useState(false);
  const sortRef = useRef<HTMLDivElement | null>(null);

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

      {/* Reference-Inspired Action Toolbar: + Filter Button + Gender Pills + Right Sort */}
      <div className="relative z-30 mt-5 mb-7 flex flex-wrap items-center justify-between gap-4">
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

      {/* Spacious 3-Column Square Studio-Grey Footwear Grid */}
      <div className="relative z-0 grid grid-cols-1 gap-x-7 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
        {products.map((product) => {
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
            <article key={product.id} className="group flex flex-col">
              {/* Clean Square #F5F5F5 Footwear Studio Tile */}
              <div className="relative aspect-square w-full overflow-hidden rounded-xl bg-[#F5F5F5] transition-colors duration-200 group-hover:bg-[#EFEFF1]">
                {/* Top-Right Minimalist Tag (NEW / SOLD OUT) */}
                {!product.inStock ? (
                  <span className="pointer-events-none absolute top-4 right-4 z-10 bg-[#141416] px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-white">
                    Sold Out
                  </span>
                ) : isNew ? (
                  <span className="pointer-events-none absolute top-4 right-4 z-10 bg-[#141416] px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-white">
                    New
                  </span>
                ) : null}

                {/* Subtle Wishlist Heart (Top-Left on Hover or Saved) */}
                <button
                  type="button"
                  onClick={() => handleWishlistToggle(product)}
                  aria-label={
                    isSaved
                      ? `Remove ${product.name} from wishlist`
                      : `Save ${product.name} to wishlist`
                  }
                  aria-pressed={isSaved}
                  className={`absolute top-3.5 left-3.5 z-10 inline-flex h-9 w-9 items-center justify-center rounded-full bg-white/90 shadow-xs backdrop-blur-sm transition-opacity duration-150 hover:bg-white focus-visible:opacity-100 ${
                    isSaved
                      ? 'text-accent opacity-100'
                      : 'text-on-surface opacity-0 group-hover:opacity-100'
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

                {/* Clickable Centered Footwear Studio Photo */}
                <button
                  type="button"
                  onClick={() => onQuickView(product)}
                  aria-label={`Quick view ${product.name}`}
                  className="flex h-full w-full items-center justify-center p-6 sm:p-8 focus:outline-none"
                >
                  {imageUrl ? (
                    <img
                      src={imageUrl}
                      alt={product.name}
                      width={560}
                      height={560}
                      loading="lazy"
                      className="h-full w-full object-contain transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:-translate-y-1 group-hover:scale-[1.045]"
                    />
                  ) : (
                    <span className="font-headline text-[18px] font-semibold tracking-[0.16em] text-on-surface-variant">
                      VESTYLE
                    </span>
                  )}
                </button>

                {/* Subtle Hover Quick View Pill */}
                <div className="pointer-events-none absolute inset-x-4 bottom-4 flex justify-center opacity-0 transition-opacity duration-200 group-focus-within:opacity-100 group-hover:opacity-100">
                  <button
                    type="button"
                    onClick={() => onQuickView(product)}
                    className="press-scale pointer-events-auto inline-flex min-h-9 items-center gap-1.5 rounded-full bg-[#141416]/95 px-4 py-1.5 text-[11px] font-medium tracking-[0.04em] text-white shadow-md backdrop-blur-sm hover:bg-[#27272A]"
                  >
                    <span>Quick View</span>
                    <span
                      className="material-symbols-outlined text-[15px]"
                      aria-hidden="true"
                    >
                      add
                    </span>
                  </button>
                </div>
              </div>

              {/* Minimal Left-Aligned Footwear Title & Muted IDR Price */}
              <div className="mt-3.5 flex items-start justify-between gap-3 px-0.5">
                <div className="min-w-0">
                  <h3 className="truncate font-title text-[15px] font-semibold tracking-[-0.01em] text-on-surface">
                    <Link
                      to={`/products/${product.slug}`}
                      className="transition-colors duration-150 hover:text-accent"
                    >
                      {product.name}
                    </Link>
                  </h3>
                  <p className="mt-0.5 text-[13px] font-medium tabular-nums text-on-surface-variant">
                    {formatIDR(product.price)}
                  </p>
                </div>

                {uniqueColors.length > 0 ? (
                  <div
                    className="mt-1 flex shrink-0 items-center gap-1.5"
                    aria-label={`Available colors: ${uniqueColors.join(', ')}`}
                  >
                    {uniqueColors.map((color) => (
                      <span
                        key={color}
                        title={color}
                        style={{ backgroundColor: resolveColorHex(color) }}
                        className="h-2.5 w-2.5 rounded-full border border-black/15"
                      />
                    ))}
                  </div>
                ) : null}
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
