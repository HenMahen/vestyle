import { useState } from 'react';
import { useQueries } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { VestyleWaveLoader } from '@/components/shared/VestyleWaveLoader';
import { GarmentDetailsDrawer } from '@/features/products/components/GarmentDetailsDrawer';
import { fetchPublicProductDetail } from '@/services/products.service';
import { useToastStore } from '@/stores/toast.store';
import { useWishlistStore } from '@/stores/wishlist.store';
import type { ProductItem } from '@/types/product.types';
import { formatIDR } from '@/utils/currency';
import { resolveAssetUrl } from '@/utils/media';

export function WishlistPage() {
  const wishlistItems = useWishlistStore((state) => state.items);
  const removeItem = useWishlistStore((state) => state.removeItem);
  const pushToast = useToastStore((state) => state.pushToast);

  const [drawerProduct, setDrawerProduct] = useState<ProductItem | null>(null);

  const productQueries = useQueries({
    queries: wishlistItems.map((entry) => ({
      queryKey: ['product-detail', entry.productId],
      queryFn: () => fetchPublicProductDetail(entry.productId),
      retry: false,
    })),
  });

  const isLoading = productQueries.some((q) => q.isLoading);

  return (
    <div className="mx-auto flex max-w-[1440px] flex-col gap-8 px-4 py-10 sm:px-8 lg:px-12 lg:py-14">
      {/* Wishlist Header matching wishlist-UI.html */}
      <header className="flex flex-col justify-between gap-6 border-b border-outline pb-6 md:flex-row md:items-end">
        <div className="flex flex-col gap-1.5">
          <span className="text-[11px] font-medium uppercase tracking-[1.2px] text-primary">
            Curated Selection
          </span>
          <h1 className="font-display text-[36px] font-normal leading-[1.1] text-on-surface md:text-[52px]">
            Saved Wishlist
          </h1>
          <p className="max-w-prose text-[14px] leading-[1.6] text-on-surface-variant">
            Pieces you have set aside from the VESTYLE archive. Select a variant
            to move items directly into your cart or remove pieces you no longer
            need.
          </p>
        </div>

        <span className="text-[11px] font-medium uppercase tracking-[1.1px] tabular-nums text-on-surface-variant">
          {wishlistItems.length} Saved Piece
          {wishlistItems.length === 1 ? '' : 's'}
        </span>
      </header>

      <div>
        {wishlistItems.length === 0 ? (
          <section className="flex flex-col items-center gap-4 rounded-2xl bg-surface-container-lowest p-12 text-center shadow-xs">
            <span
              className="material-symbols-outlined text-[32px] text-on-surface-variant"
              aria-hidden="true"
            >
              favorite_border
            </span>
            <h2 className="font-headline text-[24px] font-semibold text-on-surface">
              Your wishlist is currently empty
            </h2>
            <p className="max-w-prose text-[14px] text-on-surface-variant">
              Explore the VESTYLE collection and save garments, footwear, or
              accessories to revisit live stock and pricing anytime.
            </p>
            <Link
              to="/"
              className="mt-2 inline-flex min-h-11 items-center justify-center rounded-full bg-primary px-8 py-2.5 text-[13px] font-medium text-on-primary transition-colors duration-150 hover:bg-secondary"
            >
              Explore Collection
            </Link>
          </section>
        ) : isLoading ? (
          <div
            role="status"
            aria-label="Loading live product details for your wishlist"
            className="flex min-h-[360px] items-center justify-center rounded-2xl bg-surface-container-lowest px-6 py-14"
          >
            <VestyleWaveLoader size="lg" />
          </div>
        ) : (
          <section
            aria-label="Saved products"
            className="grid grid-cols-1 items-stretch gap-6 sm:grid-cols-2 lg:grid-cols-4"
          >
            {wishlistItems.map((entry, idx) => {
              const query = productQueries[idx];
              const product = query?.data;

              if (!product) {
                return (
                  <article
                    key={entry.productId}
                    className="flex h-full flex-col justify-between border border-outline bg-surface-container-lowest p-5"
                  >
                    <div>
                      <span className="inline-block bg-error px-2.5 py-1 text-[10px] font-medium uppercase tracking-[1px] text-on-error">
                        Unavailable
                      </span>
                      <p className="mt-3 text-[14px] text-on-surface-variant">
                        This piece is no longer active in the catalog.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        removeItem(entry.productId);
                        pushToast('Removed from wishlist', 'info');
                      }}
                      className="mt-4 min-h-11 w-full border border-outline bg-surface-container-lowest text-[11px] font-medium uppercase tracking-[1px] text-on-surface transition-colors duration-150 hover:border-error hover:text-error"
                    >
                      Remove from Wishlist
                    </button>
                  </article>
                );
              }

              const primaryImage =
                product.images.find((i) => i.isPrimary) ?? product.images[0];
              const imageUrl = resolveAssetUrl(primaryImage?.url);

              return (
                <article
                  key={product.id}
                  className="flex h-full flex-col justify-between overflow-hidden rounded-2xl bg-surface-container-lowest shadow-xs"
                >
                  <div>
                    <div className="relative aspect-[3/4] overflow-hidden bg-surface-container-low">
                      <Link
                        to={`/products/${product.slug}`}
                        className="block h-full w-full"
                      >
                        {imageUrl ? (
                          <img
                            src={imageUrl}
                            alt={product.name}
                            width={600}
                            height={800}
                            loading="lazy"
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <div className="flex h-full w-full flex-col items-center justify-center px-4 text-center">
                            <span className="font-headline text-[18px] font-semibold tracking-[0.16em] text-on-surface-variant">
                              VESTYLE
                            </span>
                          </div>
                        )}
                      </Link>

                      <button
                        type="button"
                        onClick={() => {
                          removeItem(product.id);
                          pushToast('Removed from wishlist', 'info');
                        }}
                        aria-label={`Remove ${product.name} from wishlist`}
                        className="absolute right-3 top-3 inline-flex h-9 w-9 items-center justify-center rounded-full bg-surface-container-lowest/90 text-on-surface shadow-xs transition-colors duration-150 hover:text-error"
                      >
                        <span
                          className="material-symbols-outlined text-[18px]"
                          aria-hidden="true"
                        >
                          close
                        </span>
                      </button>
                    </div>

                    <div className="flex flex-col gap-1.5 p-4">
                      <div className="flex items-center justify-between gap-2 text-[11px] font-medium">
                        <span className="truncate text-on-surface-variant">
                          {product.subcategory.name} · {product.category.name}
                        </span>
                        <span
                          className={`shrink-0 ${
                            !product.inStock ? 'text-error' : 'text-accent'
                          }`}
                        >
                          {!product.inStock
                            ? 'Sold Out'
                            : product.totalAvailableStock < 5
                              ? 'Low Stock'
                              : 'In Stock'}
                        </span>
                      </div>

                      <h2 className="font-title text-[16px] font-semibold text-on-surface">
                        <Link
                          to={`/products/${product.slug}`}
                          className="transition-colors duration-150 hover:text-accent"
                        >
                          {product.name}
                        </Link>
                      </h2>

                      <span className="text-[15px] font-medium tabular-nums text-on-surface">
                        {formatIDR(product.price)}
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-col gap-2 px-4 pt-1 pb-4">
                    <button
                      type="button"
                      disabled={!product.inStock}
                      onClick={() => setDrawerProduct(product)}
                      className="inline-flex min-h-11 w-full items-center justify-center rounded-full bg-primary px-4 py-2 text-[13px] font-medium text-on-primary transition-colors duration-150 hover:bg-secondary disabled:opacity-40"
                    >
                      {product.inStock ? 'Add to Bag' : 'Sold Out'}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        removeItem(product.id);
                        pushToast('Removed from wishlist', 'info');
                      }}
                      className="inline-flex min-h-10 w-full items-center justify-center rounded-full border border-outline bg-surface-container-lowest px-4 py-1.5 text-[12px] font-medium text-on-surface-variant transition-colors duration-150 hover:border-error hover:text-error"
                    >
                      Remove
                    </button>
                  </div>
                </article>
              );
            })}
          </section>
        )}
      </div>

      <GarmentDetailsDrawer
        product={drawerProduct}
        onClose={() => setDrawerProduct(null)}
      />
    </div>
  );
}
