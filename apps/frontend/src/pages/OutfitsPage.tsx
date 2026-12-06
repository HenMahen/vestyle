import { useEffect, useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { fetchPublicOutfits } from '@/services/outfits.service';
import { useAuthStore } from '@/stores/auth.store';
import { useCartStore } from '@/stores/cart.store';
import { useToastStore } from '@/stores/toast.store';
import type { GenderTag, OutfitDetail } from '@/types/admin-analytics.types';
import { formatIDR } from '@/utils/currency';
import { resolveAssetUrl } from '@/utils/media';

export function OutfitsPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const user = useAuthStore((state) => state.user);
  const addItemToCart = useCartStore((state) => state.addItem);
  const pushToast = useToastStore((state) => state.pushToast);

  const [genderFilter, setGenderFilter] = useState<'ALL' | GenderTag>('ALL');
  const [activeIndex, setActiveIndex] = useState(0);
  const [selectedVariantByProduct, setSelectedVariantByProduct] = useState<
    Record<string, string>
  >({});
  const [selectedProductIds, setSelectedProductIds] = useState<string[]>([]);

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

  const safeIndex =
    outfits.length > 0 ? Math.min(activeIndex, outfits.length - 1) : 0;
  const activeOutfit: OutfitDetail | null = outfits[safeIndex] ?? null;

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

  // Build symmetric depth-staged lineup so the active look always stands dead-center,
  // flanked by softly blurred neighboring looks on both sides.
  const stagedLooks = useMemo(() => {
    const n = outfits.length;
    if (n === 0) return [];
    if (n === 1) return [{ look: outfits[0], index: 0, offset: 0 }];

    const slots: Array<{ look: OutfitDetail; index: number; offset: number }> = [];
    const halfLeft = Math.floor((n - 1) / 2);
    const halfRight = n - 1 - halfLeft;

    for (let offset = -halfLeft; offset <= halfRight; offset += 1) {
      const index = (safeIndex + offset + n) % n;
      slots.push({ look: outfits[index], index, offset });
    }
    return slots;
  }, [outfits, safeIndex]);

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

  function selectLookIndex(nextIndex: number) {
    if (outfits.length === 0) return;
    const wrapped = (nextIndex + outfits.length) % outfits.length;
    setActiveIndex(wrapped);
    const target = outfits[wrapped];
    if (target) {
      setSearchParams({ lookId: target.id }, { replace: true });
    }
  }

  function handleAddSinglePiece(productId: string) {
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
      pushToast(`Added "${product.name}" to your bag.`, 'success');
    } else {
      pushToast(res.reason || 'Unable to add item.', 'info');
    }
  }

  function handleAddLookToCart() {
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
      pushToast(
        `Added ${addedCount} piece${addedCount === 1 ? '' : 's'} from "${activeOutfit.name}" to your bag.`,
        'success',
      );
    } else {
      pushToast(
        'Selected variants are already at maximum stock in your bag.',
        'info',
      );
    }
  }

  return (
    <div className="bg-surface-container-lowest">
      {outfitsQuery.isLoading ? (
        <div
          role="status"
          className="mx-auto max-w-[1440px] px-4 py-20 text-[14px] text-on-surface-variant sm:px-8 lg:px-12"
        >
          Loading curated looks...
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
        /* Pure-White Seamless "Try the Look." Split Stage */
        <div className="mx-auto grid min-h-[calc(100vh-5rem)] w-full max-w-[1440px] grid-cols-1 bg-surface-container-lowest lg:grid-cols-[1fr_380px]">
          {/* LEFT STAGE: Title + Seamless Borderless Model Lineup + Clean Stepper */}
          <section
            aria-labelledby="try-look-heading"
            className="flex flex-col justify-between overflow-hidden bg-surface-container-lowest px-4 py-8 sm:px-8 lg:px-12"
          >
            {/* Top Row: Clean Sans Headline + Pill Gender Toggle */}
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="flex flex-col gap-1">
                <h1
                  id="try-look-heading"
                  className="font-display text-[34px] font-semibold leading-[1.08] tracking-[-0.03em] text-on-surface md:text-[42px]"
                >
                  Try the Look.
                </h1>
                <p className="text-[13px] text-on-surface-variant">
                  {outfits.length} curated look{outfits.length === 1 ? '' : 's'}, styled head to toe. Select a look to inspect each piece.
                </p>
              </div>

              <div
                role="group"
                aria-label="Filter outfits by gender"
                className="flex items-center gap-1.5 rounded-full bg-surface-container-low p-1"
              >
                {(['ALL', 'MEN', 'WOMEN'] as const).map((option) => (
                  <button
                    key={option}
                    type="button"
                    aria-pressed={genderFilter === option}
                    onClick={() => setGenderFilter(option)}
                    className={`min-h-9 rounded-full px-4 py-1.5 text-[12px] font-medium transition-colors duration-150 ${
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
            </div>

            {/* Center Seamless Pure-White Depth Lineup (Zero Box Borders) */}
            <div className="relative my-6 flex min-h-[420px] w-full items-end justify-center overflow-hidden py-4 md:min-h-[520px]">
              <div className="flex w-full items-end justify-center">
                {stagedLooks.map(({ look, index, offset }) => {
                  const distance = Math.abs(offset);
                  const depthClass =
                    distance === 0
                      ? 'is-center'
                      : distance === 1
                        ? 'is-near'
                        : 'is-far';
                  const coverUrl =
                    resolveAssetUrl(look.coverImageUrl) ??
                    resolveAssetUrl(look.products[0]?.primaryImageUrl);
                  return (
                    <button
                      key={look.id}
                      type="button"
                      onClick={() => selectLookIndex(index)}
                      aria-label={`${String(index + 1).padStart(2, '0')} ${look.name}`}
                      aria-pressed={distance === 0}
                      className={`look-figure ${depthClass} relative -mx-5 flex shrink-0 flex-col items-center justify-end bg-transparent focus-visible:rounded-2xl sm:-mx-7 ${
                        distance === 0
                          ? 'w-[250px] sm:w-[310px] md:w-[350px]'
                          : distance === 1
                            ? 'w-[190px] sm:w-[240px] md:w-[270px]'
                            : 'hidden w-[160px] sm:flex md:w-[210px]'
                      }`}
                    >
                      <div className="look-seamless-mask aspect-[3/4] w-full overflow-hidden bg-surface-container-lowest">
                        {coverUrl ? (
                          <img
                            src={coverUrl}
                            alt={look.name}
                            width={520}
                            height={690}
                            className="h-full w-full object-contain object-bottom mix-blend-multiply"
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
            </div>

            {/* Bottom Minimalist Stepper Bar (Borderless Arrows & Progress Segments) */}
            <div className="flex items-center justify-between gap-4 pt-4">
              <div className="flex flex-1 items-center gap-5 overflow-x-auto">
                <button
                  type="button"
                  onClick={() => selectLookIndex(safeIndex - 1)}
                  disabled={outfits.length <= 1}
                  aria-label="Previous look"
                  className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-on-surface transition-colors duration-150 hover:bg-surface-container-low disabled:opacity-35"
                >
                  <span
                    className="material-symbols-outlined text-[20px]"
                    aria-hidden="true"
                  >
                    arrow_back
                  </span>
                </button>

                <div className="flex items-center gap-4">
                  {outfits.map((look, index) => {
                    const isCurrent = index === safeIndex;
                    return (
                      <button
                        key={look.id}
                        type="button"
                        onClick={() => selectLookIndex(index)}
                        className="flex min-h-10 flex-col justify-center gap-1.5 text-left"
                      >
                        <span
                          className={`block h-[2px] rounded-full transition-[width,background-color] duration-200 ${
                            isCurrent
                              ? 'w-24 bg-on-surface'
                              : 'w-8 bg-outline'
                          }`}
                        />
                        <span
                          className={`text-[11px] font-medium tabular-nums whitespace-nowrap ${
                            isCurrent
                              ? 'text-on-surface'
                              : 'text-on-surface-variant/80'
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

              <button
                type="button"
                onClick={() => selectLookIndex(safeIndex + 1)}
                disabled={outfits.length <= 1}
                aria-label="Next look"
                className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-on-surface transition-colors duration-150 hover:bg-surface-container-low disabled:opacity-35"
              >
                <span
                  className="material-symbols-outlined text-[20px]"
                  aria-hidden="true"
                >
                  arrow_forward
                </span>
              </button>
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
                          onClick={() => handleAddSinglePiece(product.id)}
                          aria-label={`Add ${product.name} to bag`}
                          className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-on-surface-variant transition-colors duration-150 hover:bg-surface-container-low hover:text-on-surface disabled:opacity-35"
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

            {/* Pinned Bottom Action Bar (Ink Black CTA matching Nike screenshot) */}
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
    </div>
  );
}
