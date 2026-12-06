import { useMemo } from 'react';
import { useQueries, useQuery } from '@tanstack/react-query';
import { Link, useNavigate } from 'react-router-dom';
import { fetchPublicStoreSettings } from '@/services/dashboard.service';
import { fetchPublicProductDetail } from '@/services/products.service';
import { useCartStore } from '@/stores/cart.store';
import { useToastStore } from '@/stores/toast.store';
import { formatIDR } from '@/utils/currency';
import { resolveAssetUrl } from '@/utils/media';

const DEFAULT_SHIPPING_FEE = 15000;

export function CartPage() {
  const navigate = useNavigate();
  const items = useCartStore((state) => state.items);
  const updateQuantity = useCartStore((state) => state.updateQuantity);
  const toggleSelected = useCartStore((state) => state.toggleSelected);
  const setAllSelected = useCartStore((state) => state.setAllSelected);
  const acceptUpdatedPrice = useCartStore((state) => state.acceptUpdatedPrice);
  const removeItem = useCartStore((state) => state.removeItem);
  const pushToast = useToastStore((state) => state.pushToast);

  const uniqueProductIds = useMemo(
    () => Array.from(new Set(items.map((item) => item.productId))),
    [items],
  );

  const productQueries = useQueries({
    queries: uniqueProductIds.map((productId) => ({
      queryKey: ['product-detail', productId],
      queryFn: () => fetchPublicProductDetail(productId),
      retry: false,
    })),
  });

  const productMap = useMemo(() => {
    const map = new Map<
      string,
      NonNullable<(typeof productQueries)[number]['data']>
    >();
    uniqueProductIds.forEach((id, index) => {
      const data = productQueries[index]?.data;
      if (data) {
        map.set(id, data);
      }
    });
    return map;
  }, [uniqueProductIds, productQueries]);

  const isLoading = productQueries.some((q) => q.isLoading);

  const hydratedItems = items.map((entry) => {
    const product = productMap.get(entry.productId) ?? null;
    const variant =
      product?.variants.find((v) => v.id === entry.variantId) ?? null;
    const availableStock = variant?.availableStock ?? 0;
    const isAvailable = Boolean(product && variant && availableStock > 0);
    const livePrice = variant ? variant.price : entry.approvedPrice;
    const priceChanged = isAvailable && livePrice !== entry.approvedPrice;
    const effectiveQty = isAvailable
      ? Math.min(entry.quantity, availableStock)
      : entry.quantity;

    return {
      entry,
      product,
      variant,
      availableStock,
      isAvailable,
      livePrice,
      priceChanged,
      effectiveQty,
    };
  });

  const eligibleSelectedItems = hydratedItems.filter(
    (item) => item.entry.selected && item.isAvailable,
  );
  const skippedOutOfStockCount = hydratedItems.filter(
    (item) => item.entry.selected && !item.isAvailable,
  ).length;
  const hasUnapprovedPriceChange = eligibleSelectedItems.some(
    (item) => item.priceChanged,
  );

  const allSelected =
    items.length > 0 && items.every((item) => item.selected);

  const storeSettingsQuery = useQuery({
    queryKey: ['public-store-settings'],
    queryFn: fetchPublicStoreSettings,
    staleTime: 60_000,
  });
  const liveFlatShippingFee =
    storeSettingsQuery.data?.flatShippingFee ?? DEFAULT_SHIPPING_FEE;

  const subtotal = eligibleSelectedItems.reduce(
    (sum, item) => sum + item.livePrice * item.effectiveQty,
    0,
  );
  const shippingFee =
    eligibleSelectedItems.length > 0 ? liveFlatShippingFee : 0;
  const total = subtotal + shippingFee;
  const totalUnits = items.reduce((sum, entry) => sum + entry.quantity, 0);

  return (
    <div className="bg-surface-container-lowest">
      {/* Contextual Breadcrumb & Continue Shopping (matching shopping-cart-UI.html) */}
      <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-4 border-b border-outline px-4 pt-6 pb-4 sm:px-8 lg:px-12">
        <nav
          aria-label="Breadcrumb"
          className="flex items-center gap-2 text-[11px] font-medium uppercase tracking-[1.1px] text-on-surface-variant"
        >
          <Link
            to="/"
            className="transition-colors duration-150 hover:text-on-surface"
          >
            VESTYLE
          </Link>
          <span aria-hidden="true">/</span>
          <span className="text-on-surface">Shopping Cart</span>
        </nav>

        <Link
          to="/"
          className="inline-flex min-h-10 items-center gap-1.5 text-[11px] font-medium uppercase tracking-[1.1px] text-on-surface transition-colors duration-150 hover:text-primary"
        >
          <span
            className="material-symbols-outlined text-[16px]"
            aria-hidden="true"
          >
            arrow_back
          </span>
          <span>Continue Shopping</span>
        </Link>
      </div>

      {/* Main Cart Section */}
      <section
        aria-labelledby="cart-heading"
        className="mx-auto max-w-[1440px] px-4 py-10 sm:px-8 lg:px-12 lg:py-12"
      >
        <header className="mb-8 flex flex-wrap items-baseline justify-between gap-4 border-b border-outline pb-6">
          <div className="flex flex-col gap-1">
            <span className="text-[11px] font-medium uppercase tracking-[1.2px] text-primary">
              Selected Pieces
            </span>
            <h1
              id="cart-heading"
              className="font-headline text-[36px] font-normal leading-[1.1] text-on-surface md:text-[52px]"
            >
              Shopping Cart
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-5">
            <span className="text-[13px] font-medium uppercase tracking-[0.06em] tabular-nums text-on-surface-variant">
              {totalUnits} Item{totalUnits === 1 ? '' : 's'}
            </span>
            {items.length > 0 ? (
              <label className="inline-flex min-h-11 items-center gap-2 text-[12px] font-medium uppercase tracking-[0.06em] text-on-surface">
                <input
                  type="checkbox"
                  checked={allSelected}
                  onChange={(e) => setAllSelected(e.target.checked)}
                  className="h-4 w-4 accent-primary"
                />
                <span>Select All</span>
              </label>
            ) : null}
          </div>
        </header>

        {items.length === 0 ? (
          <div className="flex flex-col items-center gap-4 rounded-2xl bg-surface p-12 text-center">
            <span
              className="material-symbols-outlined text-[36px] text-on-surface-variant"
              aria-hidden="true"
            >
              shopping_bag
            </span>
            <h2 className="font-headline text-[24px] font-semibold text-on-surface">
              Your shopping bag is empty
            </h2>
            <p className="max-w-md text-[14px] text-on-surface-variant">
              Explore VESTYLE tailoring, knitwear, footwear, and accessories to
              add pieces to your bag.
            </p>
            <Link
              to="/"
              className="mt-2 inline-flex min-h-12 items-center justify-center rounded-full bg-primary px-8 py-3 text-[13px] font-medium text-on-primary transition-colors duration-150 hover:bg-secondary"
            >
              Browse Collection
            </Link>
          </div>
        ) : isLoading ? (
          <p role="status" className="text-[14px] text-on-surface-variant">
            Revalidating live product prices and stock from the backend...
          </p>
        ) : (
          <div className="grid grid-cols-1 items-start gap-10 lg:grid-cols-12 lg:gap-14">
            {/* LEFT: Selected Products List */}
            <div className="flex flex-col gap-4 lg:col-span-8">
              {skippedOutOfStockCount > 0 ? (
                <div
                  role="status"
                  className="border border-error bg-surface px-4 py-3 text-[13px] text-error"
                >
                  {skippedOutOfStockCount} selected item
                  {skippedOutOfStockCount === 1 ? ' is' : 's are'} out of stock
                  and will be skipped automatically at checkout. Available items
                  can still be purchased.
                </div>
              ) : null}

              <div className="divide-y divide-outline border-t border-b border-outline">
                {hydratedItems.map(
                  ({
                    entry,
                    product,
                    variant,
                    availableStock,
                    isAvailable,
                    livePrice,
                    priceChanged,
                    effectiveQty,
                  }) => {
                    const primaryImage =
                      product?.images.find((i) => i.isPrimary) ??
                      product?.images[0];
                    const imageUrl = resolveAssetUrl(primaryImage?.url);

                    return (
                      <article
                        key={entry.variantId}
                        className="grid grid-cols-1 items-center gap-6 py-6 sm:grid-cols-12"
                      >
                        <div className="flex items-start gap-3 sm:col-span-4">
                          <input
                            type="checkbox"
                            checked={entry.selected}
                            onChange={() => toggleSelected(entry.variantId)}
                            aria-label={`Select ${product?.name ?? 'cart item'} for checkout`}
                            className="mt-2 h-4 w-4 accent-primary"
                          />

                          <Link
                            to={product ? `/products/${product.slug}` : '/'}
                            className="aspect-[3/4] w-28 shrink-0 overflow-hidden rounded-xl bg-surface-container-low sm:w-full sm:max-w-[140px]"
                          >
                            {imageUrl ? (
                              <img
                                src={imageUrl}
                                alt={product?.name ?? ''}
                                width={140}
                                height={186}
                                className="h-full w-full object-cover"
                              />
                            ) : (
                              <div className="flex h-full w-full items-center justify-center">
                                <span className="font-display text-[14px] tracking-[0.14em] text-on-surface-variant">
                                  VESTYLE
                                </span>
                              </div>
                            )}
                          </Link>
                        </div>

                        <div className="flex h-full flex-col justify-between gap-4 sm:col-span-8">
                          <div className="flex items-start justify-between gap-4">
                            <div className="flex flex-col gap-1">
                              {product ? (
                                <>
                                  <span className="text-[11px] font-medium uppercase tracking-[1.1px] text-primary">
                                    {product.subcategory.name} ·{' '}
                                    {product.category.name}
                                  </span>
                                  <h2 className="font-headline text-[24px] font-medium text-on-surface">
                                    <Link
                                      to={`/products/${product.slug}`}
                                      className="transition-colors duration-150 hover:text-primary"
                                    >
                                      {product.name}
                                    </Link>
                                  </h2>
                                </>
                              ) : (
                                <h2 className="font-headline text-[22px] font-medium text-error">
                                  Product no longer available
                                </h2>
                              )}

                              {variant ? (
                                <p className="text-[14px] text-on-surface-variant">
                                  {variant.color || 'Default'} · Size{' '}
                                  {variant.size || 'One Size'}
                                </p>
                              ) : null}
                            </div>

                            <span className="shrink-0 text-[16px] font-medium tabular-nums text-on-surface">
                              {formatIDR(livePrice * effectiveQty)}
                            </span>
                          </div>

                          {!isAvailable ? (
                            <span className="inline-block w-fit bg-error px-2.5 py-1 text-[10px] font-medium uppercase tracking-[1px] text-on-error">
                              Out of Stock (Skipped at Checkout)
                            </span>
                          ) : null}

                          {priceChanged ? (
                            <div
                              role="status"
                              className="flex flex-wrap items-center justify-between gap-2 border border-outline bg-surface px-3.5 py-2.5 text-[12px]"
                            >
                              <span>
                                Price updated from{' '}
                                <strong className="tabular-nums">
                                  {formatIDR(entry.approvedPrice)}
                                </strong>{' '}
                                to{' '}
                                <strong className="tabular-nums">
                                  {formatIDR(livePrice)}
                                </strong>
                                . Approve before checkout.
                              </span>
                              <button
                                type="button"
                                onClick={() => {
                                  acceptUpdatedPrice(
                                    entry.variantId,
                                    livePrice,
                                  );
                                  pushToast('Updated price approved', 'success');
                                }}
                                className="min-h-9 bg-primary px-3.5 py-1 text-[11px] font-medium uppercase tracking-[0.06em] text-on-primary hover:bg-secondary"
                              >
                                Accept New Price
                              </button>
                            </div>
                          ) : null}

                          <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
                            <div
                              className="inline-flex items-center overflow-hidden rounded-full border border-outline bg-surface-container-lowest"
                              role="group"
                              aria-label={`Quantity for ${product?.name ?? 'item'}`}
                            >
                              <button
                                type="button"
                                disabled={!isAvailable || effectiveQty <= 1}
                                onClick={() =>
                                  updateQuantity(
                                    entry.variantId,
                                    effectiveQty - 1,
                                    availableStock,
                                  )
                                }
                                aria-label="Decrease item quantity"
                                className="inline-flex h-10 w-10 items-center justify-center text-on-surface transition-colors duration-150 hover:bg-surface-container-low disabled:opacity-40"
                              >
                                <span
                                  className="material-symbols-outlined text-[16px]"
                                  aria-hidden="true"
                                >
                                  remove
                                </span>
                              </button>
                              <span className="w-10 text-center text-[13px] font-medium tabular-nums text-on-surface">
                                {effectiveQty}
                              </span>
                              <button
                                type="button"
                                disabled={
                                  !isAvailable ||
                                  effectiveQty >= availableStock
                                }
                                onClick={() =>
                                  updateQuantity(
                                    entry.variantId,
                                    effectiveQty + 1,
                                    availableStock,
                                  )
                                }
                                aria-label="Increase item quantity"
                                className="inline-flex h-10 w-10 items-center justify-center text-on-surface transition-colors duration-150 hover:bg-surface-container-low disabled:opacity-40"
                              >
                                <span
                                  className="material-symbols-outlined text-[16px]"
                                  aria-hidden="true"
                                >
                                  add
                                </span>
                              </button>
                            </div>

                            <div className="flex items-center gap-4">
                              {isAvailable ? (
                                <span className="text-[12px] tabular-nums text-on-surface-variant">
                                  {availableStock} in stock
                                </span>
                              ) : null}
                              <button
                                type="button"
                                onClick={() => {
                                  removeItem(entry.variantId);
                                  pushToast('Removed item from bag', 'info');
                                }}
                                className="inline-flex min-h-10 items-center gap-1 text-[11px] font-medium uppercase tracking-[1.1px] text-on-surface-variant transition-colors duration-150 hover:text-error"
                              >
                                <span
                                  className="material-symbols-outlined text-[16px]"
                                  aria-hidden="true"
                                >
                                  delete_outline
                                </span>
                                <span>Remove</span>
                              </button>
                            </div>
                          </div>
                        </div>
                      </article>
                    );
                  },
                )}
              </div>
            </div>

            {/* RIGHT: Warm Ivory Sticky Order Summary (matching shopping-cart-UI.html) */}
            <aside
              aria-labelledby="order-summary-heading"
              className="sticky top-28 flex flex-col gap-6 rounded-2xl bg-surface p-6 lg:col-span-4"
            >
              <h2
                id="order-summary-heading"
                className="border-b border-outline pb-4 font-headline text-[22px] font-semibold tracking-[-0.02em] text-on-surface"
              >
                Order Summary
              </h2>

              <dl className="flex flex-col gap-3 text-[14px]">
                <div className="flex items-center justify-between">
                  <dt className="text-on-surface-variant">
                    Subtotal ({eligibleSelectedItems.length} selected)
                  </dt>
                  <dd className="tabular-nums text-on-surface">
                    {formatIDR(subtotal)}
                  </dd>
                </div>
                <div className="flex items-center justify-between">
                  <dt className="text-on-surface-variant">Flat Shipping</dt>
                  <dd className="tabular-nums text-on-surface">
                    {formatIDR(shippingFee)}
                  </dd>
                </div>
              </dl>

              <div className="flex items-baseline justify-between gap-4 border-t border-outline pt-4">
                <span className="text-[15px] font-medium text-on-surface">
                  Total Payment
                </span>
                <span className="font-headline text-[24px] font-semibold tabular-nums text-on-surface">
                  {formatIDR(total)}
                </span>
              </div>

              {hasUnapprovedPriceChange ? (
                <p
                  role="alert"
                  className="text-[12px] leading-[1.5] text-error"
                >
                  Approve updated product prices before proceeding to checkout.
                </p>
              ) : null}

              <button
                type="button"
                disabled={
                  eligibleSelectedItems.length === 0 || hasUnapprovedPriceChange
                }
                onClick={() => navigate('/checkout')}
                className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-primary px-6 py-3 text-[13px] font-medium text-on-primary transition-colors duration-150 hover:bg-secondary disabled:opacity-40"
              >
                <span>Proceed to Checkout</span>
                <span
                  className="material-symbols-outlined text-[18px]"
                  aria-hidden="true"
                >
                  arrow_forward
                </span>
              </button>

              <p className="text-center text-[11px] leading-[1.6] tracking-[0.04em] text-on-surface-variant">
                Prices, stock levels, and flat shipping fee are verified by the
                backend when your order is created.
              </p>
            </aside>
          </div>
        )}
      </section>
    </div>
  );
}
