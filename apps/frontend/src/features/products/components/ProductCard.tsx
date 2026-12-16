import type { MouseEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { BoutiqueImage } from '@/components/shared/BoutiqueImage';
import { useAuthStore } from '@/stores/auth.store';
import { useMotionStore } from '@/stores/motion.store';
import { useToastStore } from '@/stores/toast.store';
import { useWishlistStore } from '@/stores/wishlist.store';
import type { ProductItem } from '@/types/product.types';
import { resolveColorHex } from '@/utils/color-swatch';
import { formatIDR } from '@/utils/currency';
import { resolveAssetUrl } from '@/utils/media';

interface ProductCardProps {
  product: ProductItem;
  onQuickView: (product: ProductItem) => void;
  variant?: 'rail-flip' | 'editorial';
  showRailDrop?: boolean;
}

export function ProductCard({ product, onQuickView }: ProductCardProps) {
  const navigate = useNavigate();
  const user = useAuthStore((state) => state.user);
  const wishlistItems = useWishlistStore((state) => state.items);
  const toggleWishlist = useWishlistStore((state) => state.toggleItem);
  const triggerWishlistLove = useMotionStore(
    (state) => state.triggerWishlistLove,
  );
  const pushToast = useToastStore((state) => state.pushToast);

  const isSaved = wishlistItems.some((item) => item.productId === product.id);
  const primaryImage =
    product.images.find((img) => img.isPrimary) ?? product.images[0] ?? null;
  const imageUrl = resolveAssetUrl(primaryImage?.url);

  const uniqueColors = Array.from(
    new Set(
      product.variants
        .map((v) => v.color)
        .filter((c): c is string => Boolean(c)),
    ),
  ).slice(0, 4);

  function handleWishlistToggle(event: MouseEvent<HTMLButtonElement>) {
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
      triggerWishlistLove({
        imageUrl,
        productName: product.name,
        sourceEl: event.currentTarget,
      });
    } else {
      pushToast('Removed from wishlist.', 'info');
    }
  }

  const isTransparentStudioItem =
    product.subcategory.slug === 'shoes' ||
    product.subcategory.slug === 'accessories';

  return (
    <article className="group flex h-full flex-col gap-3.5 transition-transform duration-200 hover:-translate-y-1">
      <div
        className={`relative aspect-[3/4] w-full overflow-hidden rounded-2xl transition-shadow duration-200 group-hover:shadow-[0_14px_34px_rgba(20,20,22,0.07)] ${
          isTransparentStudioItem
            ? 'boutique-wall-stage border border-[#E7E3DC]'
            : 'bg-surface-container-low'
        }`}
      >
        <Link
          to={`/products/${product.slug}`}
          className={`flex h-full w-full items-center justify-center ${
            isTransparentStudioItem ? 'p-6' : ''
          }`}
        >
          {imageUrl ? (
            <BoutiqueImage
              src={imageUrl}
              alt={product.name}
              width={600}
              height={800}
              loading="lazy"
              wrapperClassName={
                isTransparentStudioItem
                  ? 'relative flex h-full w-full items-center justify-center'
                  : 'relative h-full w-full'
              }
              className={
                isTransparentStudioItem
                  ? 'shoe-item-3d max-h-[82%] w-auto max-w-[88%] object-contain transition-transform duration-300 group-hover:scale-[1.05]'
                  : 'h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]'
              }
            />
          ) : (
            <div className="flex h-full w-full flex-col items-center justify-center px-6 text-center">
              <span className="font-headline text-[18px] font-semibold tracking-[0.16em] text-on-surface-variant">
                VESTYLE
              </span>
              <span className="mt-1.5 text-[11px] font-medium uppercase tracking-[0.08em] text-on-surface-variant">
                {product.subcategory.name}
              </span>
            </div>
          )}
        </Link>

        {!product.inStock ? (
          <span className="absolute left-3 top-3 rounded-full bg-on-surface/90 px-3 py-1 text-[11px] font-medium text-on-primary">
            Sold Out
          </span>
        ) : null}

        <button
          type="button"
          onClick={handleWishlistToggle}
          aria-label={
            isSaved
              ? `Remove ${product.name} from wishlist`
              : `Save ${product.name} to wishlist`
          }
          aria-pressed={isSaved}
          className={`press-scale absolute right-3 top-3 inline-flex h-10 w-10 items-center justify-center rounded-full bg-surface-container-lowest/90 shadow-sm backdrop-blur-sm transition-opacity duration-150 hover:bg-surface-container-lowest focus-visible:opacity-100 ${
            isSaved
              ? 'text-[#D9385A] opacity-100'
              : 'text-on-surface opacity-0 group-hover:opacity-100'
          }`}
        >
          <span
            className="material-symbols-outlined text-[18px]"
            aria-hidden="true"
            style={isSaved ? { fontVariationSettings: "'FILL' 1" } : undefined}
          >
            favorite
          </span>
        </button>

        <div className="pointer-events-none absolute inset-x-3 bottom-3 flex justify-center opacity-0 transition-opacity duration-200 group-focus-within:opacity-100 group-hover:opacity-100">
          <button
            type="button"
            onClick={() => onQuickView(product)}
            className="press-scale pointer-events-auto inline-flex min-h-10 items-center gap-1.5 rounded-full bg-primary/95 px-4 py-2 text-[12px] font-medium text-on-primary shadow-md backdrop-blur-sm hover:bg-secondary"
          >
            <span>Quick View</span>
            <span
              className="material-symbols-outlined text-[16px]"
              aria-hidden="true"
            >
              add
            </span>
          </button>
        </div>
      </div>

      <div className="flex flex-col gap-1 px-0.5">
        <div className="flex items-start justify-between gap-3">
          <h3 className="min-w-0 truncate font-title text-[15px] font-medium tracking-[-0.01em] text-on-surface">
            <Link
              to={`/products/${product.slug}`}
              className="transition-colors duration-150 hover:text-accent"
            >
              {product.name}
            </Link>
          </h3>
          <span className="shrink-0 text-[14px] font-medium tabular-nums text-on-surface">
            {formatIDR(product.price)}
          </span>
        </div>

        <div className="flex items-center justify-between gap-2">
          <span className="text-[12px] text-on-surface-variant">
            {product.subcategory.name} · {product.category.name}
          </span>

          {uniqueColors.length === 1 ? (
            <span
              className="inline-flex items-center gap-1.5 text-[11px] font-medium text-on-surface-variant"
              aria-label={`Color: ${uniqueColors[0]}`}
            >
              <span
                style={{ backgroundColor: resolveColorHex(uniqueColors[0]) }}
                className="h-2.5 w-2.5 rounded-full border border-black/15"
                aria-hidden="true"
              />
              <span>{uniqueColors[0]}</span>
            </span>
          ) : uniqueColors.length > 1 ? (
            <div
              className="flex items-center gap-1.5"
              aria-label={`Available colors: ${uniqueColors.join(', ')}`}
            >
              {uniqueColors.map((color) => (
                <span
                  key={color}
                  title={color}
                  style={{ backgroundColor: resolveColorHex(color) }}
                  className="h-3 w-3 rounded-full border border-black/15"
                />
              ))}
            </div>
          ) : null}
        </div>
      </div>
    </article>
  );
}
