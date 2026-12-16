import { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link, useNavigate } from 'react-router-dom';
import { BoutiqueImage } from '@/components/shared/BoutiqueImage';
import { useAuthStore } from '@/stores/auth.store';
import { useCartStore } from '@/stores/cart.store';
import { useMotionStore } from '@/stores/motion.store';
import { useToastStore } from '@/stores/toast.store';
import { useWishlistStore } from '@/stores/wishlist.store';
import type { ProductItem } from '@/types/product.types';
import { resolveColorHex } from '@/utils/color-swatch';
import { formatIDR } from '@/utils/currency';
import { resolveAssetUrl } from '@/utils/media';

interface GarmentDetailsDrawerProps {
  product: ProductItem | null;
  onClose: () => void;
}

export function GarmentDetailsDrawer({
  product,
  onClose,
}: GarmentDetailsDrawerProps) {
  const navigate = useNavigate();
  const user = useAuthStore((state) => state.user);
  const addItemToCart = useCartStore((state) => state.addItem);
  const wishlistItems = useWishlistStore((state) => state.items);
  const toggleWishlist = useWishlistStore((state) => state.toggleItem);
  const triggerFlyToBag = useMotionStore((state) => state.triggerFlyToBag);
  const triggerWishlistLove = useMotionStore(
    (state) => state.triggerWishlistLove,
  );
  const pushToast = useToastStore((state) => state.pushToast);

  const [selectedColor, setSelectedColor] = useState<string | null>(null);
  const [selectedSize, setSelectedSize] = useState<string | null>(null);
  const [activeImageIdx, setActiveImageIdx] = useState(0);

  const orderedImages = useMemo(() => {
    if (!product) return [];
    const imgs = [...product.images];
    imgs.sort((a, b) => Number(b.isPrimary) - Number(a.isPrimary));
    return imgs;
  }, [product]);

  const colors = useMemo(() => {
    if (!product) return [];
    return Array.from(
      new Set(
        product.variants
          .map((v) => v.color)
          .filter((c): c is string => Boolean(c)),
      ),
    );
  }, [product]);

  const sizes = useMemo(() => {
    if (!product) return [];
    const matching = selectedColor
      ? product.variants.filter((v) => v.color === selectedColor)
      : product.variants;
    return Array.from(
      new Set(
        matching.map((v) => v.size).filter((s): s is string => Boolean(s)),
      ),
    );
  }, [product, selectedColor]);

  useEffect(() => {
    if (!product) return;
    const firstAvailable =
      product.variants.find((v) => v.availableStock > 0) ?? product.variants[0];
    setSelectedColor(firstAvailable?.color ?? null);
    setSelectedSize(firstAvailable?.size ?? null);
    setActiveImageIdx(0);
  }, [product]);

  useEffect(() => {
    if (!product) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        onClose();
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [product, onClose]);

  if (!product) {
    return null;
  }

  const activeVariant =
    product.variants.find(
      (v) =>
        (v.color ?? null) === (selectedColor ?? null) &&
        (v.size ?? null) === (selectedSize ?? null),
    ) ??
    product.variants.find((v) => (v.color ?? null) === (selectedColor ?? null)) ??
    product.variants[0] ??
    null;

  const activeImage = orderedImages[activeImageIdx] ?? orderedImages[0] ?? null;
  const imageUrl = resolveAssetUrl(activeImage?.url);
  const isTransparentStudioItem =
    product.subcategory.slug === 'shoes' ||
    product.subcategory.slug === 'accessories';
  const availableStock = activeVariant?.availableStock ?? 0;
  const isSaved = wishlistItems.some((i) => i.productId === product.id);
  const displayPrice = activeVariant ? activeVariant.price : product.price;

  const modalContent = (
    <div
      className="motion-backdrop-in fixed inset-0 z-[100] flex items-center justify-center bg-black/55 p-4 backdrop-blur-[3px] sm:p-6"
      role="presentation"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="drawer-product-title"
        onClick={(e) => e.stopPropagation()}
        className="motion-modal-pop relative grid max-h-[88vh] w-full max-w-[820px] grid-cols-1 overflow-hidden rounded-[24px] border border-outline/80 bg-surface-container-lowest shadow-[0_24px_70px_rgba(0,0,0,0.28)] md:grid-cols-12"
      >
        {/* Left: Square/Editorial Product Photo (Cohesive Warm Limestone Gallery Stage for Transparent Shoes/Accessories) */}
        <div
          className={`relative flex aspect-[4/3] w-full items-center justify-center overflow-hidden sm:aspect-[16/10] md:col-span-6 md:aspect-auto md:h-full md:min-h-[470px] md:max-h-[560px] ${
            isTransparentStudioItem ? 'boutique-wall-stage p-8' : 'bg-surface-container-low'
          }`}
        >
          {imageUrl ? (
            <BoutiqueImage
              src={imageUrl}
              alt={product.name}
              width={560}
              height={680}
              wrapperClassName={
                isTransparentStudioItem
                  ? 'relative flex h-full w-full items-center justify-center'
                  : 'relative h-full w-full'
              }
              className={
                isTransparentStudioItem
                  ? 'shoe-item-3d max-h-[84%] w-auto max-w-[88%] object-contain'
                  : 'h-full w-full object-cover'
              }
            />
          ) : (
            <div className="flex h-full w-full flex-col items-center justify-center px-6 text-center">
              <span className="font-headline text-[22px] font-semibold tracking-[0.18em] text-on-surface-variant">
                VESTYLE
              </span>
            </div>
          )}

          {orderedImages.length >= 2 ? (
            <div
              role="tablist"
              aria-label="Product photo angle"
              className="absolute bottom-3.5 left-1/2 z-10 inline-flex -translate-x-1/2 items-center gap-1 rounded-full border border-outline bg-white/92 p-1 shadow-sm backdrop-blur-md"
            >
              {orderedImages.slice(0, 4).map((img, idx) => (
                <button
                  key={img.id}
                  type="button"
                  role="tab"
                  aria-selected={activeImageIdx === idx}
                  onClick={() => setActiveImageIdx(idx)}
                  className={`min-h-7 rounded-full px-3 py-0.5 text-[10px] font-semibold uppercase tracking-[0.1em] transition-colors ${
                    activeImageIdx === idx
                      ? 'bg-primary text-on-primary'
                      : 'text-on-surface-variant hover:text-on-surface'
                  }`}
                >
                  {idx === 0 ? 'Front' : idx === 1 ? 'View 2' : `View ${idx + 1}`}
                </button>
              ))}
            </div>
          ) : null}

          {/* Mobile Close Button Overlay */}
          <button
            type="button"
            onClick={onClose}
            aria-label="Close quick view"
            className="press-scale absolute right-3 top-3 inline-flex h-9 w-9 items-center justify-center rounded-full bg-surface-container-lowest/90 text-on-surface shadow-sm backdrop-blur-sm md:hidden"
          >
            <span
              className="material-symbols-outlined text-[18px]"
              aria-hidden="true"
            >
              close
            </span>
          </button>
        </div>

        {/* Right: Compact Details & Instant Purchase Controls */}
        <div className="flex max-h-[56vh] flex-col justify-between overflow-y-auto md:col-span-6 md:max-h-[560px]">
          <div>
            <div className="flex items-center justify-between border-b border-outline/80 px-5 py-3.5 sm:px-6">
              <span className="text-[12px] font-medium text-on-surface-variant">
                {product.subcategory.name} · {product.category.name}
              </span>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close quick view"
                className="press-scale hidden h-9 w-9 items-center justify-center rounded-full text-on-surface hover:bg-surface-container-low md:inline-flex"
              >
                <span
                  className="material-symbols-outlined text-[20px]"
                  aria-hidden="true"
                >
                  close
                </span>
              </button>
            </div>

            <div className="flex flex-col gap-3.5 px-5 py-4 sm:px-6">
              <div className="flex items-baseline justify-between gap-3">
                <h2
                  id="drawer-product-title"
                  className="font-headline text-[20px] font-semibold leading-[1.2] tracking-[-0.02em] text-on-surface sm:text-[22px]"
                >
                  {product.name}
                </h2>
                <span className="shrink-0 text-[15px] font-semibold tabular-nums text-on-surface">
                  {formatIDR(displayPrice)}
                </span>
              </div>

              <p className="line-clamp-3 text-[13px] leading-[1.55] text-on-surface-variant">
                {product.description}
              </p>

              {colors.length > 0 ? (
                <div className="flex flex-col gap-2 border-t border-outline/80 pt-3">
                  <div className="flex items-center justify-between">
                    <span className="text-[12px] font-medium text-on-surface-variant">
                      Color
                    </span>
                    <span className="inline-flex items-center gap-1.5 text-[12px] font-medium text-on-surface">
                      <span
                        style={{
                          backgroundColor: resolveColorHex(
                            selectedColor ?? colors[0],
                          ),
                        }}
                        className="h-3 w-3 rounded-full border border-black/15"
                        aria-hidden="true"
                      />
                      <span>{selectedColor ?? colors[0]}</span>
                    </span>
                  </div>
                  {colors.length > 1 ? (
                    <div
                      className="flex flex-wrap items-center gap-2.5"
                      role="radiogroup"
                      aria-label="Color selection"
                    >
                      {colors.map((color) => {
                        const isSelected = color === selectedColor;
                        return (
                          <button
                            key={color}
                            type="button"
                            role="radio"
                            aria-checked={isSelected}
                            aria-label={color}
                            title={color}
                            onClick={() => {
                              setSelectedColor(color);
                              const matchingSize = product.variants.find(
                                (v) =>
                                  v.color === color && v.size === selectedSize,
                              );
                              if (!matchingSize) {
                                const firstForColor = product.variants.find(
                                  (v) => v.color === color,
                                );
                                setSelectedSize(firstForColor?.size ?? null);
                              }
                            }}
                            style={{ backgroundColor: resolveColorHex(color) }}
                            className={`h-7 w-7 rounded-full border border-black/15 transition-transform duration-150 ${
                              isSelected
                                ? 'ring-2 ring-on-surface ring-offset-2'
                                : 'hover:ring-1 hover:ring-on-surface-variant hover:ring-offset-2'
                            }`}
                          />
                        );
                      })}
                    </div>
                  ) : null}
                </div>
              ) : null}

              {sizes.length > 0 ? (
                <div className="flex flex-col gap-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[12px] font-medium text-on-surface-variant">
                      Select Size
                    </span>
                    <span className="text-[12px] font-medium text-on-surface">
                      {selectedSize}
                    </span>
                  </div>
                  <div
                    className="grid grid-cols-4 gap-2"
                    role="radiogroup"
                    aria-label="Size selection"
                  >
                    {sizes.map((size) => {
                      const variantForSize = product.variants.find(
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
                          role="radio"
                          aria-checked={isSelected}
                          onClick={() => setSelectedSize(size)}
                          className={`min-h-9 rounded-xl border px-2.5 py-1.5 text-[12px] font-medium transition-colors duration-150 ${
                            isSelected
                              ? 'border-on-surface bg-primary text-on-primary'
                              : 'border-outline bg-surface-container-lowest text-on-surface hover:border-on-surface'
                          } ${out ? 'bg-surface-container-low text-on-surface-variant line-through' : ''}`}
                        >
                          {size}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ) : null}

              <div className="flex items-center justify-between rounded-xl bg-surface px-3.5 py-2.5 text-[12px]">
                <div className="flex items-center gap-2">
                  <span
                    aria-hidden="true"
                    className={`h-2 w-2 rounded-full ${
                      availableStock <= 0
                        ? 'bg-error'
                        : availableStock < 5
                          ? 'bg-on-surface-variant'
                          : 'bg-accent'
                    }`}
                  />
                  <span className="font-medium tabular-nums text-on-surface">
                    {availableStock <= 0
                      ? 'Sold Out'
                      : availableStock < 5
                        ? `Low Stock (${availableStock} left)`
                        : `In Stock (${availableStock} ready)`}
                  </span>
                </div>
                {activeVariant ? (
                  <span className="text-[11px] text-on-surface-variant">
                    {activeVariant.sku}
                  </span>
                ) : null}
              </div>
            </div>
          </div>

          <div className="flex flex-col gap-2 border-t border-outline/80 bg-surface-container-lowest px-5 py-4 sm:px-6">
            <div className="flex items-stretch gap-2">
              <button
                type="button"
                disabled={!activeVariant || availableStock <= 0}
                onClick={(event) => {
                  if (!activeVariant) return;
                  if (!user) {
                    onClose();
                    pushToast('Sign in to add items to your bag.', 'info');
                    navigate('/login');
                    return;
                  }
                  if (user.role !== 'CUSTOMER') {
                    pushToast(
                      'Shopping bag is available for customer accounts only.',
                      'error',
                    );
                    return;
                  }
                  const res = addItemToCart({
                    productId: product.id,
                    variantId: activeVariant.id,
                    quantity: 1,
                    maxStock: availableStock,
                    currentPrice: activeVariant.price,
                  });
                  if (!res.ok) {
                    pushToast(res.reason || 'Unable to add item.', 'error');
                  } else {
                    triggerFlyToBag({
                      imageUrl,
                      productName: product.name,
                      price: activeVariant.price,
                      sourceEl: event.currentTarget,
                    });
                    onClose();
                  }
                }}
                className="press-scale inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-full bg-primary px-5 py-2.5 text-[13px] font-medium text-on-primary hover:bg-secondary disabled:opacity-40"
              >
                <span
                  className="material-symbols-outlined text-[18px]"
                  aria-hidden="true"
                >
                  shopping_bag
                </span>
                <span>
                  {availableStock <= 0
                    ? 'Sold Out'
                    : `Add to Bag · ${formatIDR(displayPrice)}`}
                </span>
              </button>

              <button
                type="button"
                aria-label={isSaved ? 'Remove from wishlist' : 'Save to wishlist'}
                aria-pressed={isSaved}
                onClick={(event) => {
                  if (!user) {
                    onClose();
                    pushToast('Sign in to save items to your wishlist.', 'info');
                    navigate('/login');
                    return;
                  }
                  if (user.role !== 'CUSTOMER') {
                    pushToast('Wishlist is for customer accounts only.', 'error');
                    return;
                  }
                  const r = toggleWishlist(product.id);
                  if (r.saved) {
                    triggerWishlistLove({
                      imageUrl,
                      productName: product.name,
                      sourceEl: event.currentTarget,
                    });
                  } else {
                    pushToast('Removed from wishlist.', 'info');
                  }
                }}
                className={`press-scale inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full border ${
                  isSaved
                    ? 'border-[#D9385A]/45 bg-[#D9385A]/10 text-[#D9385A]'
                    : 'border-outline bg-surface-container-lowest text-on-surface hover:border-on-surface'
                }`}
              >
                <span
                  className="material-symbols-outlined text-[19px]"
                  aria-hidden="true"
                  style={isSaved ? { fontVariationSettings: "'FILL' 1" } : undefined}
                >
                  favorite
                </span>
              </button>
            </div>

            <Link
              to={`/products/${product.slug}`}
              onClick={onClose}
              className="press-scale inline-flex min-h-10 w-full items-center justify-center rounded-full border border-outline bg-surface-container-lowest px-5 py-2 text-[12px] font-medium text-on-surface hover:border-on-surface"
            >
              View Full Details
            </Link>
          </div>
        </div>
      </div>
    </div>
  );

  return typeof document !== 'undefined'
    ? createPortal(modalContent, document.body)
    : modalContent;
}
