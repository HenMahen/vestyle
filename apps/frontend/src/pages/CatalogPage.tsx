import { useEffect, useRef, useState } from 'react';
import { useInfiniteQuery, useQuery } from '@tanstack/react-query';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { ScrollReveal } from '@/components/shared/ScrollReveal';
import { AccessoriesShowcase } from '@/features/products/components/AccessoriesShowcase';
import { BottomsHangingRail } from '@/features/products/components/BottomsHangingRail';
import { GarmentDetailsDrawer } from '@/features/products/components/GarmentDetailsDrawer';
import { NewCollectionBanner } from '@/features/products/components/NewCollectionBanner';
import { ProductCard } from '@/features/products/components/ProductCard';
import { ShoesShowcase } from '@/features/products/components/ShoesShowcase';
import { TopsHangingRail } from '@/features/products/components/TopsHangingRail';
import { ApiClientError } from '@/services/api-client';
import { fetchPublicOutfits } from '@/services/outfits.service';
import { fetchPublicProducts } from '@/services/products.service';
import type { ProductItem, ProductQueryParams } from '@/types/product.types';
import { resolveAssetUrl } from '@/utils/media';

const SORT_LABELS: Record<SortOptionValue, string> = {
  'createdAt:DESC': 'Featured',
  'price:ASC': 'Price: Low to High',
  'price:DESC': 'Price: High to Low',
  'name:ASC': 'Name: A to Z',
  'popularity:DESC': 'Popular',
};

const SUBCATEGORY_META: Record<
  string,
  {
    title: string;
    quote: string;
    subtitle: string;
    allLabel: string;
  }
> = {
  tops: {
    title: 'Tops',
    quote: 'Effortless layers for everyday movement.',
    subtitle: 'Structured wool blazers, raw silk shirts, and fine-gauge knitwear.',
    allLabel: 'All Tops',
  },
  bottoms: {
    title: 'Bottoms',
    quote: 'Clean proportions from waist to hem.',
    subtitle: 'Tailored wide-leg wool trousers and relaxed silhouettes.',
    allLabel: 'All Bottoms',
  },
  shoes: {
    title: 'Shoes',
    quote: 'Grounded silhouettes for every step.',
    subtitle: 'Sculpted Italian leather loafers and matte calfskin Chelsea boots.',
    allLabel: 'All Shoes',
  },
  accessories: {
    title: 'Accessories',
    quote: 'Quiet details that finish the look.',
    subtitle: 'Structured calfskin leather totes and hand-rolled silk scarves.',
    allLabel: 'All Pieces',
  },
};

const SUBCATEGORY_TABS = [
  { label: 'All', path: '/', slug: '' },
  { label: 'Tops', path: '/categories/tops', slug: 'tops' },
  { label: 'Bottoms', path: '/categories/bottoms', slug: 'bottoms' },
  { label: 'Shoes', path: '/categories/shoes', slug: 'shoes' },
  { label: 'Accessories', path: '/categories/accessories', slug: 'accessories' },
];

type SortOptionValue =
  | 'createdAt:DESC'
  | 'price:ASC'
  | 'price:DESC'
  | 'name:ASC'
  | 'popularity:DESC';

export function CatalogPage() {
  const { subcategorySlug } = useParams<{ subcategorySlug?: string }>();
  const [searchParams, setSearchParams] = useSearchParams();

  const activeSubcategory = (subcategorySlug ?? '').toLowerCase();
  const urlSearch = searchParams.get('search') ?? '';
  const isHomepage = !activeSubcategory && !urlSearch;

  const [categorySlug, setCategorySlug] = useState<'all' | 'men' | 'women'>(
    'all',
  );
  const [availability, setAvailability] = useState<'all' | 'in_stock'>('all');
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [sortOption, setSortOption] =
    useState<SortOptionValue>('createdAt:DESC');
  const [showAdvancedFilters, setShowAdvancedFilters] = useState(false);
  const [showSortMenu, setShowSortMenu] = useState(false);
  const [heroTheme, setHeroTheme] = useState<'light' | 'dark'>('light');
  const [drawerProduct, setDrawerProduct] = useState<ProductItem | null>(null);

  const [sortBy, sortOrder] = sortOption.split(':') as [
    ProductQueryParams['sortBy'],
    ProductQueryParams['sortOrder'],
  ];

  const queryParamsBase: Omit<ProductQueryParams, 'page'> = {
    limit: activeSubcategory === 'accessories' ? 40 : 12,
    ...(urlSearch ? { search: urlSearch } : {}),
    ...(categorySlug !== 'all' ? { categorySlug } : {}),
    ...(activeSubcategory ? { subcategorySlug: activeSubcategory } : {}),
    ...(availability !== 'all' ? { availability } : {}),
    ...(minPrice.trim() ? { minPrice: Number(minPrice) } : {}),
    ...(maxPrice.trim() ? { maxPrice: Number(maxPrice) } : {}),
    sortBy,
    sortOrder,
  };

  const {
    data,
    error,
    isLoading,
    isFetchingNextPage,
    hasNextPage,
    fetchNextPage,
    refetch,
  } = useInfiniteQuery({
    queryKey: ['public-products', queryParamsBase],
    initialPageParam: 1,
    queryFn: ({ pageParam }) =>
      fetchPublicProducts({ ...queryParamsBase, page: pageParam }),
    getNextPageParam: (lastPage) => {
      const meta = lastPage.meta;
      if (!meta || meta.page >= meta.totalPages) {
        return undefined;
      }
      return meta.page + 1;
    },
  });

  const outfitsQuery = useQuery({
    queryKey: ['public-outfits', 'homepage-preview'],
    queryFn: () => fetchPublicOutfits(),
    enabled: isHomepage,
  });

  const products = data?.pages.flatMap((page) => page.data) ?? [];
  const totalItems = data?.pages[0]?.meta?.totalItems ?? 0;
  const featuredOutfits = (outfitsQuery.data ?? []).slice(0, 4);

  const currentMeta = activeSubcategory
    ? SUBCATEGORY_META[activeSubcategory]
    : null;

  const hasActiveFilter =
    categorySlug !== 'all' ||
    availability !== 'all' ||
    minPrice.trim() !== '' ||
    maxPrice.trim() !== '' ||
    sortOption !== 'createdAt:DESC';

  const sortMenuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!showSortMenu) return;
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setShowSortMenu(false);
      }
    }
    function handleClickOutside(event: MouseEvent) {
      if (
        sortMenuRef.current &&
        !sortMenuRef.current.contains(event.target as Node)
      ) {
        setShowSortMenu(false);
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [showSortMenu]);

  function resetAllFilters() {
    setCategorySlug('all');
    setAvailability('all');
    setMinPrice('');
    setMaxPrice('');
    setSortOption('createdAt:DESC');
    setShowSortMenu(false);
    if (urlSearch) {
      setSearchParams({});
    }
  }

  return (
    <div className="bg-surface-container-lowest">
      {/* ===================================================================
          HOMEPAGE CONTEMPORARY HERO + POPULAR OUTFITS
         =================================================================== */}
      {isHomepage ? (
        <>
          <section
            aria-label="VESTYLE interactive editorial hero"
            className="w-full bg-surface-container-lowest px-4 pt-1 pb-4 sm:px-8 lg:h-[calc(100vh-5rem)] lg:min-h-[480px] lg:max-h-[820px] lg:px-12 lg:py-3"
          >
            <div
              onClick={() =>
                setHeroTheme((prev) => (prev === 'light' ? 'dark' : 'light'))
              }
              className={`relative mx-auto grid h-full w-full max-w-[1440px] cursor-pointer grid-cols-1 items-center overflow-hidden rounded-[28px] transition-[background-color,color] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] lg:grid-cols-12 ${
                heroTheme === 'dark'
                  ? 'bg-[#0E0E0E] text-white'
                  : 'bg-[#F4F3F1] text-[#141416]'
              }`}
            >
              {/* Light-Mode Studio Spotlight Behind Cutout (Hero-only) */}
              <div
                aria-hidden="true"
                className={`pointer-events-none absolute inset-0 z-0 bg-[radial-gradient(circle_at_72%_48%,rgba(255,255,255,0.75),transparent_58%)] transition-opacity duration-500 ease-out ${
                  heroTheme === 'light' ? 'opacity-100' : 'opacity-0'
                }`}
              />

              {/* Dark-Mode Studio Spotlight Behind Transparent Cutout (Hero-only) */}
              <div
                aria-hidden="true"
                className={`pointer-events-none absolute inset-0 z-0 bg-[radial-gradient(circle_at_72%_46%,rgba(255,255,255,0.09),transparent_58%)] transition-opacity duration-500 ease-out ${
                  heroTheme === 'dark' ? 'opacity-100' : 'opacity-0'
                }`}
              />

              {/* Left Column: Stacked Headline, Quote & Action Buttons */}
              <div className="relative z-20 flex flex-col items-start justify-center px-7 pt-9 pb-6 sm:px-12 lg:col-span-6 lg:h-full lg:py-8 lg:pr-4 lg:pl-16 xl:pl-20">
                <h1 className="font-display text-[42px] font-bold uppercase leading-[0.98] tracking-[-0.03em] sm:text-[54px] lg:text-[62px] xl:text-[72px]">
                  <span className="motion-hero-up block">Create a</span>
                  <span className="motion-hero-up motion-delay-1 block">
                    Fashion
                  </span>
                  <span className="motion-hero-up motion-delay-2 block">
                    Vibe
                  </span>
                </h1>

                <p
                  className={`motion-hero-up motion-delay-3 mt-5 max-w-[360px] text-[15px] leading-[1.6] transition-colors duration-500 sm:text-[16px] ${
                    heroTheme === 'dark'
                      ? 'text-[#B8BBC4]'
                      : 'text-[#595B63]'
                  }`}
                >
                  Fashion is what you buy, style is what you do with it.
                </p>

                <div className="motion-hero-up motion-delay-4 mt-7 flex flex-wrap items-center gap-3.5">
                  <a
                    href="#all-products"
                    onClick={(event) => event.stopPropagation()}
                    className={`press-scale inline-flex min-h-11 items-center gap-2 rounded-full px-7 py-2.5 text-[12px] font-semibold uppercase tracking-[0.1em] ${
                      heroTheme === 'dark'
                        ? 'bg-white text-[#141416] hover:bg-[#E5E7EB]'
                        : 'bg-[#141416] text-white hover:bg-[#2C2C32]'
                    }`}
                  >
                    <span>Shop Now</span>
                    <span
                      className="material-symbols-outlined text-[17px]"
                      aria-hidden="true"
                    >
                      arrow_downward
                    </span>
                  </a>

                  <Link
                    to="/outfits"
                    onClick={(event) => event.stopPropagation()}
                    className={`press-scale inline-flex min-h-11 items-center gap-2 rounded-full border px-6 py-2.5 text-[12px] font-semibold uppercase tracking-[0.1em] ${
                      heroTheme === 'dark'
                        ? 'border-white/35 bg-white/5 text-white hover:border-white hover:bg-white hover:text-[#141416]'
                        : 'border-[#141416]/25 bg-white/70 text-[#141416] hover:border-[#141416] hover:bg-white'
                    }`}
                  >
                    <span>Try the Look</span>
                    <span
                      className="material-symbols-outlined text-[17px]"
                      aria-hidden="true"
                    >
                      arrow_forward
                    </span>
                  </Link>
                </div>
              </div>

              {/* Right Column: Dual-Model 3/4 Editorial Cutouts (Fits 100% Desktop Viewport) */}
              <div className="relative z-10 flex h-[400px] w-full items-end justify-center overflow-hidden px-4 pt-3 pb-0 sm:h-[470px] lg:col-span-6 lg:h-full lg:pt-4">
                <img
                  src="/images/hero-model-light.png?v=hd2"
                  alt="VESTYLE model in houndstooth off-shoulder dress"
                  width={514}
                  height={1122}
                  fetchPriority="high"
                  className={`pointer-events-none absolute bottom-0 h-[97%] w-auto max-w-[94%] select-none object-contain object-bottom transition-[opacity,transform] ease-[cubic-bezier(0.22,1,0.36,1)] ${
                    heroTheme === 'light'
                      ? 'translate-y-0 scale-100 opacity-100 duration-500 delay-75'
                      : 'translate-y-2 scale-[0.985] opacity-0 duration-300 delay-0'
                  }`}
                />
                <img
                  src="/images/hero-model-dark.png?v=hd5"
                  alt="VESTYLE model in tailored black wool coat, white turtleneck, and coffee cup"
                  width={603}
                  height={1200}
                  className={`pointer-events-none absolute bottom-0 h-[97%] w-auto max-w-[94%] select-none object-contain object-bottom transition-[opacity,transform] ease-[cubic-bezier(0.22,1,0.36,1)] ${
                    heroTheme === 'dark'
                      ? 'translate-y-0 scale-100 opacity-100 duration-500 delay-75'
                      : 'translate-y-2 scale-[0.985] opacity-0 duration-300 delay-0'
                  }`}
                />
              </div>
            </div>
          </section>

          {/* Popular Outfits: Clean Pure White 4-Column Editorial Strip */}
          {featuredOutfits.length > 0 ? (
            <section
              id="popular-outfits"
              aria-labelledby="popular-outfit-heading"
              className="bg-surface-container-lowest"
            >
              <div className="mx-auto max-w-[1440px] px-4 py-12 sm:px-8 lg:px-12 lg:py-16">
                <ScrollReveal className="mb-8 flex flex-wrap items-center justify-between gap-4">
                  <h2
                    id="popular-outfit-heading"
                    className="font-headline text-[26px] font-semibold leading-[1.15] tracking-[-0.025em] text-on-surface md:text-[32px]"
                  >
                    Popular Outfits
                  </h2>

                  <Link
                    to="/outfits"
                    className="press-scale inline-flex min-h-10 items-center gap-1.5 rounded-full bg-surface-container-low px-5 py-2 text-[13px] font-medium text-on-surface hover:bg-surface-container"
                  >
                    <span>Try the Look</span>
                    <span
                      className="material-symbols-outlined text-[17px]"
                      aria-hidden="true"
                    >
                      arrow_forward
                    </span>
                  </Link>
                </ScrollReveal>

                <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
                  {featuredOutfits.map((outfit, idx) => {
                    const coverUrl =
                      resolveAssetUrl(outfit.coverImageUrl) ??
                      resolveAssetUrl(outfit.products[0]?.primaryImageUrl);
                    return (
                      <ScrollReveal key={outfit.id} delayMs={idx * 75}>
                        <Link
                          to={`/outfits?lookId=${encodeURIComponent(outfit.id)}`}
                          className="press-scale group flex h-full flex-col gap-3.5 transition-transform duration-200 hover:-translate-y-1"
                        >
                          <div className="aspect-[3/4] overflow-hidden rounded-2xl bg-[#F7F8FA] transition-shadow duration-200 group-hover:shadow-[0_14px_34px_rgba(20,20,22,0.07)]">
                            {coverUrl ? (
                              <img
                                src={coverUrl}
                                alt={outfit.name}
                                width={540}
                                height={720}
                                loading="lazy"
                                className="h-full w-full object-cover object-top mix-blend-multiply transition-transform duration-300 group-hover:scale-[1.03]"
                              />
                            ) : (
                              <div className="flex h-full w-full flex-col items-center justify-center px-6 text-center">
                                <span className="font-headline text-[20px] font-semibold tracking-[0.16em] text-on-surface-variant">
                                  VESTYLE
                                </span>
                              </div>
                            )}
                          </div>
                          <div className="flex items-center justify-between gap-2 px-0.5">
                            <h3 className="truncate font-title text-[16px] font-medium tracking-[-0.01em] text-on-surface transition-colors duration-150 group-hover:text-accent">
                              {outfit.name}
                            </h3>
                            <span className="shrink-0 rounded-full bg-surface-container-low px-2.5 py-0.5 text-[11px] font-medium tabular-nums text-on-surface-variant">
                              Look {String(idx + 1).padStart(2, '0')}
                            </span>
                          </div>
                        </Link>
                      </ScrollReveal>
                    );
                  })}
                </div>
              </div>
            </section>
          ) : null}

          {/* New Collection Horizontal Editorial Banner (Between Popular Outfits & All Products) */}
          <ScrollReveal>
            <NewCollectionBanner />
          </ScrollReveal>
        </>
      ) : null}

      {/* ===================================================================
          CATEGORY SHOWCASE HEADER (Tops, Bottoms, Accessories)
         =================================================================== */}
      {currentMeta && activeSubcategory !== 'shoes' ? (
        <section
          aria-labelledby="category-showcase-heading"
          className="w-full bg-surface-container-lowest"
        >
          <div
            className={`mx-auto max-w-[1440px] px-4 sm:px-8 lg:px-12 ${
              activeSubcategory === 'tops' ||
              activeSubcategory === 'bottoms' ||
              activeSubcategory === 'accessories'
                ? 'pt-5 pb-3'
                : 'pt-10 pb-6'
            }`}
          >
            <div className="flex flex-col items-center gap-2.5 text-center">
              <span className="text-[11px] font-medium uppercase tracking-[0.18em] text-on-surface-variant">
                {currentMeta.title} Collection
              </span>
              <h1
                id="category-showcase-heading"
                className="max-w-2xl font-display text-[32px] font-semibold leading-[1.1] tracking-[-0.03em] text-on-surface md:text-[46px]"
              >
                {activeSubcategory === 'tops' ? (
                  <>
                    <span>Silhouettes </span>
                    <span className="text-on-surface-variant">that hang right.</span>
                  </>
                ) : activeSubcategory === 'bottoms' ? (
                  <>
                    <span>Proportion </span>
                    <span className="text-on-surface-variant">is everything.</span>
                  </>
                ) : activeSubcategory === 'accessories' ? (
                  <>
                    <span>Detail defines </span>
                    <span className="text-on-surface-variant">the silhouette.</span>
                  </>
                ) : (
                  currentMeta.quote
                )}
              </h1>
              {activeSubcategory !== 'tops' &&
              activeSubcategory !== 'bottoms' &&
              activeSubcategory !== 'accessories' ? (
                <p className="max-w-lg text-[14px] text-on-surface-variant">
                  {currentMeta.subtitle}
                </p>
              ) : null}

              <nav
                aria-label="Product categories"
                className="mt-4 flex flex-wrap items-center justify-center gap-2"
              >
                {SUBCATEGORY_TABS.map((tab) => {
                  const isActive = tab.slug === activeSubcategory;
                  return (
                    <Link
                      key={tab.label}
                      to={tab.path}
                      aria-current={isActive ? 'page' : undefined}
                      className={`inline-flex min-h-10 items-center rounded-full px-5 py-2 text-[13px] font-medium transition-colors duration-150 ${
                        isActive
                          ? 'bg-primary text-on-primary'
                          : 'bg-surface-container-low text-on-surface-variant hover:bg-surface-container hover:text-on-surface'
                      }`}
                    >
                      {tab.label}
                    </Link>
                  );
                })}
              </nav>

              <div className="mt-2 flex flex-wrap items-center justify-center gap-2">
                {(['all', 'women', 'men'] as const).map((gender) => {
                  const active = categorySlug === gender;
                  return (
                    <button
                      key={gender}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setCategorySlug(gender)}
                      className={`min-h-10 rounded-full border px-4 py-1.5 text-[12px] font-medium transition-colors duration-150 ${
                        active
                          ? 'border-on-surface bg-on-surface text-on-primary'
                          : 'border-outline bg-surface-container-lowest text-on-surface-variant hover:border-on-surface hover:text-on-surface'
                      }`}
                    >
                      {gender === 'all'
                        ? currentMeta.allLabel
                        : gender === 'women'
                          ? 'Women'
                          : 'Men'}
                    </button>
                  );
                })}

                <button
                  type="button"
                  onClick={() => setShowAdvancedFilters((prev) => !prev)}
                  aria-expanded={showAdvancedFilters}
                  className="inline-flex min-h-10 items-center gap-1.5 rounded-full border border-outline bg-surface-container-lowest px-4 py-1.5 text-[12px] font-medium text-on-surface transition-colors duration-150 hover:border-on-surface"
                >
                  <span
                    className="material-symbols-outlined text-[17px]"
                    aria-hidden="true"
                  >
                    tune
                  </span>
                  <span>Filter &amp; Sort</span>
                </button>
              </div>
            </div>
          </div>
        </section>
      ) : null}

      {/* ===================================================================
          MAIN CATALOG SECTION (All Products / Search / Category Showcase)
         =================================================================== */}
      <section
        id="all-products"
        aria-labelledby="catalog-products-heading"
        className="bg-surface-container-lowest"
      >
        <div
          className={`mx-auto max-w-[1440px] px-4 sm:px-8 lg:px-12 ${
            activeSubcategory === 'tops' ||
            activeSubcategory === 'bottoms' ||
            activeSubcategory === 'accessories'
              ? 'pt-2 pb-12 lg:pt-3 lg:pb-14'
              : activeSubcategory === 'shoes'
                ? 'pt-8 pb-14 lg:pt-10 lg:pb-16'
                : 'py-10 lg:py-16'
          }`}
        >
          {!currentMeta ? (
            <ScrollReveal className="relative z-30">
              <div className="mb-6 flex flex-col justify-between gap-3 md:flex-row md:items-end">
                <div>
                  <h2
                    id="catalog-products-heading"
                    className="font-headline text-[26px] font-semibold leading-[1.15] tracking-[-0.025em] text-on-surface md:text-[32px]"
                  >
                    {urlSearch ? `Results for "${urlSearch}"` : 'All Products'}
                  </h2>
                </div>
                {urlSearch ? (
                  <span className="text-[13px] font-medium tabular-nums text-on-surface-variant">
                    {isLoading
                      ? 'Searching...'
                      : `${totalItems} result${totalItems === 1 ? '' : 's'}`}
                  </span>
                ) : null}
              </div>

              {/* Pill Category Tabs + Sleek Filter Dropdown */}
              <div className="mb-10 flex flex-col justify-between gap-4 md:flex-row md:items-center">
                <nav
                  aria-label="Product categories"
                  className="flex flex-wrap items-center gap-2"
                >
                  {SUBCATEGORY_TABS.map((tab) => {
                    const isActive = tab.slug === activeSubcategory;
                    return (
                      <Link
                        key={tab.label}
                        to={tab.path}
                        aria-current={isActive ? 'page' : undefined}
                        className={`press-scale inline-flex min-h-10 items-center rounded-full px-5 py-2 text-[13px] font-medium ${
                          isActive
                            ? 'bg-primary text-on-primary'
                            : 'bg-surface-container-low text-on-surface hover:bg-surface-container'
                        }`}
                      >
                        {tab.label}
                      </Link>
                    );
                  })}
                </nav>

                <div ref={sortMenuRef} className="relative self-start md:self-auto">
                  <button
                    type="button"
                    onClick={() => setShowSortMenu((prev) => !prev)}
                    aria-haspopup="listbox"
                    aria-expanded={showSortMenu}
                    className={`press-scale inline-flex min-h-10 items-center gap-2 rounded-full border px-5 py-2 text-[13px] font-medium whitespace-nowrap ${
                      hasActiveFilter
                        ? 'border-on-surface bg-surface-container-low text-on-surface'
                        : 'border-outline bg-surface-container-lowest text-on-surface hover:border-on-surface'
                    }`}
                  >
                    <span
                      className="material-symbols-outlined text-[18px]"
                      aria-hidden="true"
                    >
                      tune
                    </span>
                    <span>{SORT_LABELS[sortOption]}</span>
                    <span
                      className={`material-symbols-outlined text-[18px] transition-transform duration-200 ${
                        showSortMenu ? 'rotate-180' : ''
                      }`}
                      aria-hidden="true"
                    >
                      expand_more
                    </span>
                  </button>

                  {showSortMenu ? (
                    <div
                      role="listbox"
                      aria-label="Sort and filter products"
                      className="motion-dropdown-pop absolute right-0 z-50 mt-2 min-w-[230px] overflow-hidden rounded-2xl border border-outline bg-surface-container-lowest p-1.5 shadow-xl"
                    >
                      {(Object.keys(SORT_LABELS) as SortOptionValue[]).map(
                        (opt) => {
                          const selected = sortOption === opt;
                          return (
                            <button
                              key={opt}
                              type="button"
                              role="option"
                              aria-selected={selected}
                              onClick={() => {
                                setSortOption(opt);
                                setShowSortMenu(false);
                              }}
                              className={`press-scale flex min-h-10 w-full items-center justify-between rounded-xl px-3.5 py-2 text-left text-[13px] font-medium ${
                                selected
                                  ? 'bg-surface-container-low text-on-surface'
                                  : 'text-on-surface-variant hover:bg-surface-container-low/60 hover:text-on-surface'
                              }`}
                            >
                              <span>{SORT_LABELS[opt]}</span>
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
                        },
                      )}

                      <div className="my-1.5 border-t border-outline/80" />

                      <button
                        type="button"
                        onClick={() => {
                          setShowAdvancedFilters((prev) => !prev);
                          setShowSortMenu(false);
                        }}
                        className="press-scale flex min-h-10 w-full items-center justify-between rounded-xl px-3.5 py-2 text-left text-[13px] font-medium text-accent hover:bg-primary-container"
                      >
                        <span>
                          {showAdvancedFilters
                            ? 'Hide Gender & Price Filters'
                            : 'Gender, Stock & Price...'}
                        </span>
                      </button>
                    </div>
                  ) : null}
                </div>
              </div>
            </ScrollReveal>
          ) : (
            <h2 id="catalog-products-heading" className="sr-only">
              {currentMeta.title} Showcase
            </h2>
          )}

          {/* Collapsible Advanced Filters Strip (Non-Shoes Views) */}
          {showAdvancedFilters && activeSubcategory !== 'shoes' ? (
            <div className="motion-dropdown-pop mb-8 flex flex-col gap-4 rounded-2xl bg-surface p-5 lg:flex-row lg:items-end lg:justify-between">
              <div className="flex flex-wrap items-center gap-2">
                {(['all', 'men', 'women'] as const).map((gender) => {
                  const active = categorySlug === gender;
                  return (
                    <button
                      key={gender}
                      type="button"
                      onClick={() => setCategorySlug(gender)}
                      className={`min-h-10 rounded-full px-4 py-2 text-[12px] font-medium transition-colors duration-150 ${
                        active
                          ? 'bg-primary text-on-primary'
                          : 'bg-surface-container-lowest text-on-surface hover:bg-surface-container'
                      }`}
                    >
                      {gender === 'all'
                        ? 'All Collections'
                        : gender === 'men'
                          ? 'Men'
                          : 'Women'}
                    </button>
                  );
                })}

                <button
                  type="button"
                  onClick={() =>
                    setAvailability((prev) =>
                      prev === 'in_stock' ? 'all' : 'in_stock',
                    )
                  }
                  aria-pressed={availability === 'in_stock'}
                  className={`min-h-10 rounded-full px-4 py-2 text-[12px] font-medium transition-colors duration-150 ${
                    availability === 'in_stock'
                      ? 'bg-accent text-on-primary'
                      : 'bg-surface-container-lowest text-on-surface hover:bg-surface-container'
                  }`}
                >
                  In Stock Only
                </button>
              </div>

              <div className="flex flex-wrap items-end gap-3">
                <div className="flex flex-col gap-1">
                  <label
                    htmlFor="filter-min-price"
                    className="text-[11px] font-medium text-on-surface-variant"
                  >
                    Min Price (IDR)
                  </label>
                  <input
                    id="filter-min-price"
                    type="number"
                    min={0}
                    step={10000}
                    value={minPrice}
                    onChange={(e) => setMinPrice(e.target.value)}
                    placeholder="0"
                    className="min-h-10 w-36 rounded-xl border border-outline bg-surface-container-lowest px-3.5 py-2 text-[13px] tabular-nums text-on-surface focus:border-on-surface focus:outline-none"
                  />
                </div>

                <div className="flex flex-col gap-1">
                  <label
                    htmlFor="filter-max-price"
                    className="text-[11px] font-medium text-on-surface-variant"
                  >
                    Max Price (IDR)
                  </label>
                  <input
                    id="filter-max-price"
                    type="number"
                    min={0}
                    step={10000}
                    value={maxPrice}
                    onChange={(e) => setMaxPrice(e.target.value)}
                    placeholder="2000000"
                    className="min-h-10 w-36 rounded-xl border border-outline bg-surface-container-lowest px-3.5 py-2 text-[13px] tabular-nums text-on-surface focus:border-on-surface focus:outline-none"
                  />
                </div>

                {currentMeta ? (
                  <div className="flex flex-col gap-1">
                    <label
                      htmlFor="category-sort"
                      className="text-[11px] font-medium text-on-surface-variant"
                    >
                      Sort By
                    </label>
                    <select
                      id="category-sort"
                      value={sortOption}
                      onChange={(e) =>
                        setSortOption(e.target.value as SortOptionValue)
                      }
                      className="min-h-10 rounded-xl border border-outline bg-surface-container-lowest px-3.5 py-2 text-[13px] text-on-surface focus:border-on-surface focus:outline-none"
                    >
                      <option value="createdAt:DESC">Featured</option>
                      <option value="price:ASC">Price: Low to High</option>
                      <option value="price:DESC">Price: High to Low</option>
                      <option value="name:ASC">Name: A to Z</option>
                      <option value="popularity:DESC">Most Popular</option>
                    </select>
                  </div>
                ) : null}

                {hasActiveFilter ? (
                  <button
                    type="button"
                    onClick={resetAllFilters}
                    className="min-h-10 rounded-full border border-outline bg-surface-container-lowest px-4 py-2 text-[12px] font-medium text-on-surface-variant transition-colors duration-150 hover:border-on-surface hover:text-on-surface"
                  >
                    Reset
                  </button>
                ) : null}
              </div>
            </div>
          ) : null}

          {urlSearch ? (
            <div className="mb-8 flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-surface px-5 py-3.5 text-[13px]">
              <span>
                Showing results for{' '}
                <strong className="text-on-surface">
                  &quot;{urlSearch}&quot;
                </strong>
              </span>
              <button
                type="button"
                onClick={() => setSearchParams({})}
                className="min-h-9 font-medium text-accent hover:underline"
              >
                Clear search
              </button>
            </div>
          ) : null}

          {/* Loading / Error / Empty States */}
          {isLoading ? (
            <div
              role="status"
              aria-label="Loading products"
              className="grid grid-cols-1 gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-4"
            >
              {Array.from({ length: 8 }).map((_, idx) => (
                <div key={idx} className="flex flex-col gap-3">
                  <div className="aspect-[3/4] w-full rounded-2xl bg-surface-container-low" />
                  <div className="space-y-2 px-0.5">
                    <div className="h-4 w-2/3 rounded-full bg-surface-container-low" />
                    <div className="h-3.5 w-1/3 rounded-full bg-surface-container-low" />
                  </div>
                </div>
              ))}
            </div>
          ) : error ? (
            <div
              role="alert"
              className="rounded-2xl border border-error/25 bg-surface-container-lowest p-10 text-center"
            >
              <p className="text-[15px] text-error">
                {error instanceof ApiClientError
                  ? error.message
                  : 'Unable to load product catalog from the backend.'}
              </p>
              <button
                type="button"
                onClick={() => void refetch()}
                className="mt-5 inline-flex min-h-11 items-center rounded-full bg-primary px-6 py-2.5 text-[13px] font-medium text-on-primary transition-colors duration-150 hover:bg-secondary"
              >
                Retry Loading Catalog
              </button>
            </div>
          ) : products.length === 0 ? (
            <div className="rounded-2xl bg-surface p-12 text-center">
              <p className="font-headline text-[24px] font-semibold text-on-surface">
                No matching pieces found
              </p>
              <p className="mt-2 text-[14px] text-on-surface-variant">
                Adjust your category, price range, or search keyword to view
                available pieces.
              </p>
              <button
                type="button"
                onClick={resetAllFilters}
                className="mt-6 inline-flex min-h-11 items-center rounded-full bg-primary px-6 py-2.5 text-[13px] font-medium text-on-primary transition-colors duration-150 hover:bg-secondary"
              >
                Reset Filters
              </button>
            </div>
          ) : activeSubcategory === 'tops' ? (
            /* TOPS: Interactive 3D Background-Free Boutique Hanging Rail */
            <TopsHangingRail
              products={products}
              onQuickView={setDrawerProduct}
            />
          ) : activeSubcategory === 'bottoms' ? (
            /* BOTTOMS: Front-Facing Interactive Clip-Hanger Rail */
            <BottomsHangingRail
              products={products}
              onQuickView={setDrawerProduct}
            />
          ) : activeSubcategory === 'shoes' ? (
            /* SHOES: Nike-Inspired Minimalist 3-Column Footwear Showcase */
            <ShoesShowcase
              products={products}
              categorySlug={categorySlug}
              onCategoryChange={setCategorySlug}
              sortOption={sortOption}
              sortLabels={SORT_LABELS}
              onSortChange={setSortOption}
              showAdvancedFilters={showAdvancedFilters}
              onToggleAdvancedFilters={() =>
                setShowAdvancedFilters((prev) => !prev)
              }
              onQuickView={setDrawerProduct}
              filterPanel={
                showAdvancedFilters ? (
                  <div className="motion-dropdown-pop mb-8 flex flex-col gap-4 rounded-xl bg-[#F5F5F5] p-5 lg:flex-row lg:items-end lg:justify-between">
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          setAvailability((prev) =>
                            prev === 'in_stock' ? 'all' : 'in_stock',
                          )
                        }
                        aria-pressed={availability === 'in_stock'}
                        className={`min-h-10 rounded-lg px-4 py-2 text-[12px] font-medium transition-colors duration-150 ${
                          availability === 'in_stock'
                            ? 'bg-primary text-on-primary'
                            : 'bg-surface-container-lowest text-on-surface hover:bg-surface-container'
                        }`}
                      >
                        In Stock Only
                      </button>
                    </div>

                    <div className="flex flex-wrap items-end gap-3">
                      <div className="flex flex-col gap-1">
                        <label
                          htmlFor="shoes-min-price"
                          className="text-[11px] font-medium text-on-surface-variant"
                        >
                          Min Price (IDR)
                        </label>
                        <input
                          id="shoes-min-price"
                          type="number"
                          min={0}
                          step={50000}
                          value={minPrice}
                          onChange={(e) => setMinPrice(e.target.value)}
                          placeholder="0"
                          className="min-h-10 w-36 rounded-lg border border-outline bg-surface-container-lowest px-3.5 py-2 text-[13px] tabular-nums text-on-surface focus:border-on-surface focus:outline-none"
                        />
                      </div>

                      <div className="flex flex-col gap-1">
                        <label
                          htmlFor="shoes-max-price"
                          className="text-[11px] font-medium text-on-surface-variant"
                        >
                          Max Price (IDR)
                        </label>
                        <input
                          id="shoes-max-price"
                          type="number"
                          min={0}
                          step={50000}
                          value={maxPrice}
                          onChange={(e) => setMaxPrice(e.target.value)}
                          placeholder="2500000"
                          className="min-h-10 w-36 rounded-lg border border-outline bg-surface-container-lowest px-3.5 py-2 text-[13px] tabular-nums text-on-surface focus:border-on-surface focus:outline-none"
                        />
                      </div>

                      {hasActiveFilter ? (
                        <button
                          type="button"
                          onClick={resetAllFilters}
                          className="min-h-10 rounded-lg border border-outline bg-surface-container-lowest px-4 py-2 text-[12px] font-medium text-on-surface-variant transition-colors duration-150 hover:border-on-surface hover:text-on-surface"
                        >
                          Reset
                        </button>
                      ) : null}
                    </div>
                  </div>
                ) : null
              }
            />
          ) : activeSubcategory === 'accessories' ? (
            /* ACCESSORIES: Architectural Boutique Display Cabinet (Mannequin Head/Neck + Direct Display) */
            <AccessoriesShowcase
              products={products}
              onQuickView={setDrawerProduct}
            />
          ) : (
            /* HOMEPAGE / ALL PRODUCTS: Clean Spacious Frameless 4-Column Grid */
            <div className="relative z-0 grid grid-cols-1 gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">
              {products.map((product, idx) => (
                <ScrollReveal key={product.id} delayMs={(idx % 4) * 65}>
                  <ProductCard
                    product={product}
                    onQuickView={setDrawerProduct}
                  />
                </ScrollReveal>
              ))}
            </div>
          )}

          {hasNextPage ? (
            <div className="mt-12 flex justify-center">
              <button
                type="button"
                disabled={isFetchingNextPage}
                onClick={() => void fetchNextPage()}
                className="inline-flex min-h-12 items-center justify-center rounded-full border border-outline bg-surface-container-lowest px-8 py-3 text-[13px] font-medium text-on-surface transition-colors duration-150 hover:border-on-surface disabled:opacity-50"
              >
                {isFetchingNextPage
                  ? 'Loading More Pieces...'
                  : 'Load More Pieces'}
              </button>
            </div>
          ) : null}
        </div>
      </section>

      <GarmentDetailsDrawer
        product={drawerProduct}
        onClose={() => setDrawerProduct(null)}
      />
    </div>
  );
}
