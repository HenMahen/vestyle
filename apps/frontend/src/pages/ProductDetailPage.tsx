import { useEffect, useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { BoutiqueImage } from '@/components/shared/BoutiqueImage';
import { ProductDetailSkeleton } from '@/components/shared/CatalogSkeletons';
import { ProductReviewsSection } from '@/features/reviews/components/ProductReviewsSection';
import { ApiClientError } from '@/services/api-client';
import {
  fetchPublicProductDetail,
  fetchPublicProducts,
} from '@/services/products.service';
import { useAuthStore } from '@/stores/auth.store';
import { useCartStore } from '@/stores/cart.store';
import { useMotionStore } from '@/stores/motion.store';
import { useToastStore } from '@/stores/toast.store';
import { useWishlistStore } from '@/stores/wishlist.store';
import { resolveColorHex } from '@/utils/color-swatch';
import { formatIDR } from '@/utils/currency';
import { resolveAssetUrl } from '@/utils/media';

const ANGLE_LABELS = [
  'Front Silhouette',
  'Three-Quarter Drape',
  'Editorial Detail',
  'Fabric & Finish',
];

export function ProductDetailPage() {
  const navigate = useNavigate();
  const { slug } = useParams<{ slug: string }>();
  const user = useAuthStore((state) => state.user);
  const addItemToCart = useCartStore((state) => state.addItem);
  const wishlistItems = useWishlistStore((state) => state.items);
  const toggleWishlist = useWishlistStore((state) => state.toggleItem);
  const triggerFlyToBag = useMotionStore((state) => state.triggerFlyToBag);
  const triggerWishlistLove = useMotionStore(
    (state) => state.triggerWishlistLove,
  );
  const pushToast = useToastStore((state) => state.pushToast);

  const {
    data: product,
    error,
    isLoading,
    refetch,
  } = useQuery({
    queryKey: ['product-detail', slug],
    queryFn: () => fetchPublicProductDetail(slug ?? ''),
    enabled: Boolean(slug),
  });

  const relatedQuery = useQuery({
    queryKey: ['related-products', product?.subcategory.slug],
    queryFn: () =>
      fetchPublicProducts({
        subcategorySlug: product!.subcategory.slug,
        limit: 5,
      }),
    enabled: Boolean(product?.subcategory.slug),
  });

  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const [selectedColor, setSelectedColor] = useState<string | null>(null);
  const [selectedSize, setSelectedSize] = useState<string | null>(null);
  const [quantity, setQuantity] = useState(1);
  const [showSizeGuide, setShowSizeGuide] = useState(false);

  useEffect(() => {
    if (!product) return;
    setActiveImageIndex(0);
    const initialVariant =
      product.variants.find((v) => v.availableStock > 0) ?? product.variants[0];
    setSelectedColor(initialVariant?.color ?? null);
    setSelectedSize(initialVariant?.size ?? null);
    setQuantity(1);
    setShowSizeGuide(false);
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

  const relatedProducts = useMemo(() => {
    if (!product) return [];
    return (relatedQuery.data?.data ?? [])
      .filter((item) => item.id !== product.id)
      .slice(0, 4);
  }, [product, relatedQuery.data]);

  if (isLoading) {
    return <ProductDetailSkeleton />;
  }

  if (error || !product) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 text-center sm:px-8">
        <div className="border border-outline bg-surface p-10">
          <h1 className="font-headline text-[32px] font-medium text-on-surface">
            Product Not Available
          </h1>
          <p className="mt-2 text-[14px] text-on-surface-variant">
            {error instanceof ApiClientError
              ? error.message
              : 'This piece could not be found or is no longer active.'}
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link
              to="/"
              className="inline-flex min-h-11 items-center bg-primary px-6 py-2.5 text-[12px] font-medium uppercase tracking-[0.08em] text-on-primary hover:bg-secondary"
            >
              Return to Catalog
            </Link>
            <button
              type="button"
              onClick={() => void refetch()}
              className="inline-flex min-h-11 items-center border border-outline bg-surface-container-lowest px-5 py-2.5 text-[12px] font-medium uppercase tracking-[0.08em] text-on-surface hover:border-on-surface"
            >
              Retry
            </button>
          </div>
        </div>
      </div>
    );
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

  const availableStock = activeVariant?.availableStock ?? 0;
  const currentImage =
    product.images[activeImageIndex] ?? product.images[0] ?? null;
  const currentImageUrl = resolveAssetUrl(currentImage?.url);
  const unitPrice = activeVariant ? activeVariant.price : product.price;
  const isSaved = wishlistItems.some((i) => i.productId === product.id);
  const captionLabel = `${String(activeImageIndex + 1).padStart(2, '0')} / ${
    ANGLE_LABELS[activeImageIndex] ?? 'Product View'
  }`;

  return (
    <div className="bg-surface-container-lowest">
      {/* Contextual Breadcrumb & Back Link (matching product-detail-UI.html) */}
      <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-4 border-b border-outline px-4 pt-6 pb-4 sm:px-8 lg:px-12">
        <nav
          aria-label="Breadcrumb"
          className="flex flex-wrap items-center gap-2 text-[11px] font-medium uppercase tracking-[1.1px] text-on-surface-variant"
        >
          <Link
            to="/"
            className="transition-colors duration-150 hover:text-on-surface"
          >
            VESTYLE
          </Link>
          <span aria-hidden="true">/</span>
          <Link
            to={`/categories/${product.subcategory.slug}`}
            className="transition-colors duration-150 hover:text-on-surface"
          >
            {product.subcategory.name}
          </Link>
          <span aria-hidden="true">/</span>
          <span className="text-on-surface">{product.name}</span>
        </nav>

        <Link
          to={`/categories/${product.subcategory.slug}`}
          className="inline-flex min-h-10 items-center gap-1.5 text-[11px] font-medium uppercase tracking-[1.1px] text-on-surface transition-colors duration-150 hover:text-primary"
        >
          <span
            className="material-symbols-outlined text-[16px]"
            aria-hidden="true"
          >
            arrow_back
          </span>
          <span>Back to {product.subcategory.name}</span>
        </Link>
      </div>

      {/* Product Detail Core Split */}
      <section
        aria-labelledby="product-title"
        className="mx-auto max-w-[1440px] px-4 py-10 sm:px-8 lg:px-12 lg:py-12"
      >
        <div className="grid grid-cols-1 items-start gap-10 lg:grid-cols-12 lg:gap-14">
          {/* LEFT: Vertical Thumbnail Strip + Framed Main 3:4 Image */}
          <div className="grid grid-cols-1 items-start gap-4 sm:grid-cols-12 lg:col-span-7">
            {product.images.length > 1 ? (
              <div
                className="order-2 grid grid-cols-4 gap-2 sm:order-1 sm:col-span-2 sm:grid-cols-1"
                role="tablist"
                aria-label="Product angles"
              >
                {product.images.map((image, idx) => {
                  const thumbUrl = resolveAssetUrl(image.url);
                  const selected = idx === activeImageIndex;
                  return (
                    <button
                      key={image.id}
                      type="button"
                      role="tab"
                      aria-selected={selected}
                      onClick={() => setActiveImageIndex(idx)}
                      aria-label={`View angle ${idx + 1} of ${product.images.length}`}
                      className={`aspect-[3/4] overflow-hidden border bg-surface-container-lowest p-1 transition-colors duration-150 ${
                        selected
                          ? 'border-on-surface'
                          : 'border-outline hover:border-on-surface'
                      }`}
                    >
                      {thumbUrl ? (
                        <img
                          src={thumbUrl}
                          alt=""
                          width={180}
                          height={240}
                          className="h-full w-full object-cover"
                        />
                      ) : null}
                    </button>
                  );
                })}
              </div>
            ) : null}

            <div
              className={`order-1 overflow-hidden rounded-2xl sm:order-2 ${
                product.subcategory.slug === 'shoes' ||
                product.subcategory.slug === 'accessories'
                  ? 'boutique-wall-stage border border-[#E5E1D8]'
                  : 'bg-surface-container-low'
              } ${
                product.images.length > 1 ? 'sm:col-span-10' : 'sm:col-span-12'
              }`}
            >
              <div
                className={`flex aspect-[3/4] w-full items-center justify-center overflow-hidden ${
                  product.subcategory.slug === 'shoes' ||
                  product.subcategory.slug === 'accessories'
                    ? 'p-10'
                    : 'bg-surface-container-low'
                }`}
              >
                {currentImageUrl ? (
                  <BoutiqueImage
                    src={currentImageUrl}
                    alt={product.name}
                    width={900}
                    height={1200}
                    fetchPriority="high"
                    wrapperClassName={
                      product.subcategory.slug === 'shoes' ||
                      product.subcategory.slug === 'accessories'
                        ? 'relative flex h-full w-full items-center justify-center'
                        : 'relative h-full w-full'
                    }
                    className={
                      product.subcategory.slug === 'shoes' ||
                      product.subcategory.slug === 'accessories'
                        ? 'shoe-item-3d max-h-[85%] w-auto max-w-[88%] object-contain'
                        : 'h-full w-full object-cover'
                    }
                  />
                ) : (
                  <div className="flex h-full w-full flex-col items-center justify-center px-6 text-center">
                    <span className="font-headline text-[28px] font-semibold tracking-[0.18em] text-on-surface-variant">
                      VESTYLE
                    </span>
                    <span className="mt-2 text-[12px] font-medium text-on-surface-variant">
                      {product.category.name} · {product.subcategory.name}
                    </span>
                  </div>
                )}
              </div>

              <div className="flex items-center justify-between border-t border-outline/70 bg-surface-container-lowest px-5 py-3 text-[12px] font-medium text-on-surface-variant">
                <span>{captionLabel}</span>
                <span>
                  {product.category.name} · {product.subcategory.name}
                </span>
              </div>
            </div>
          </div>

          {/* RIGHT: Specification & Purchase Panel */}
          <div className="flex flex-col gap-6 lg:col-span-5">
            <div className="flex flex-col gap-2 border-b border-outline pb-6">
              <div className="flex items-center justify-between gap-2 text-[11px] font-medium uppercase tracking-[1.1px]">
                <span className="text-primary">Product Detail</span>
                {activeVariant ? (
                  <span className="tabular-nums text-on-surface-variant">
                    SKU: {activeVariant.sku}
                  </span>
                ) : null}
              </div>

              <h1
                id="product-title"
                className="font-headline text-[34px] font-normal leading-[1.1] text-on-surface md:text-[46px]"
              >
                {product.name}
              </h1>

              <p className="pt-1 font-headline text-[28px] font-normal tabular-nums text-on-surface">
                {formatIDR(unitPrice)}
              </p>
            </div>

            <p className="text-[14px] leading-[1.65] text-on-surface-variant">
              {product.description}
            </p>

            {/* Color Information (Read-only badge when 1 color; selectable only when >= 2 real colors exist) */}
            {colors.length > 0 ? (
              <div className="flex flex-col gap-3 border-t border-outline pt-5">
                <div className="flex items-center justify-between text-[11px] font-medium uppercase tracking-[1.1px]">
                  <span className="text-on-surface-variant">Color</span>
                  <span className="inline-flex items-center gap-2 text-on-surface">
                    <span
                      style={{
                        backgroundColor: resolveColorHex(
                          selectedColor ?? colors[0],
                        ),
                      }}
                      className="h-3.5 w-3.5 rounded-full border border-black/15"
                      aria-hidden="true"
                    />
                    <span>{selectedColor ?? colors[0]}</span>
                  </span>
                </div>
                {colors.length > 1 ? (
                  <div
                    className="flex flex-wrap items-center gap-3.5"
                    role="radiogroup"
                    aria-label="Color selection"
                  >
                    {colors.map((color) => {
                      const selected = color === selectedColor;
                      return (
                        <button
                          key={color}
                          type="button"
                          role="radio"
                          aria-checked={selected}
                          aria-label={color}
                          title={color}
                          onClick={() => {
                            setSelectedColor(color);
                            const match = product.variants.find(
                              (v) =>
                                v.color === color && v.size === selectedSize,
                            );
                            if (!match) {
                              const first = product.variants.find(
                                (v) => v.color === color,
                              );
                              setSelectedSize(first?.size ?? null);
                            }
                            setQuantity(1);
                          }}
                          style={{ backgroundColor: resolveColorHex(color) }}
                          className={`h-8 w-8 rounded-full border border-outline transition-transform duration-150 ${
                            selected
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

            {/* 5-Column Size Selector + Collapsible Size Guide */}
            {sizes.length > 0 ? (
              <div className="flex flex-col gap-3">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-medium uppercase tracking-[1.1px] text-on-surface-variant">
                    Size
                  </span>
                  <button
                    type="button"
                    onClick={() => setShowSizeGuide((prev) => !prev)}
                    aria-expanded={showSizeGuide}
                    className="min-h-8 text-[11px] font-medium uppercase tracking-[1.1px] text-on-surface underline underline-offset-4 transition-colors duration-150 hover:text-primary"
                  >
                    {showSizeGuide ? 'Hide Size Guide' : 'Size Guide'}
                  </button>
                </div>

                <div
                  className="grid grid-cols-5 gap-2"
                  role="radiogroup"
                  aria-label="Size selection"
                >
                  {sizes.map((size) => {
                    const variant = product.variants.find(
                      (v) =>
                        (v.color ?? null) === (selectedColor ?? null) &&
                        v.size === size,
                    );
                    const selected = size === selectedSize;
                    const out = (variant?.availableStock ?? 0) === 0;
                    return (
                      <button
                        key={size}
                        type="button"
                        role="radio"
                        aria-checked={selected}
                        onClick={() => {
                          setSelectedSize(size);
                          setQuantity(1);
                        }}
                        className={`min-h-11 rounded-xl border px-2 py-2 text-[13px] font-medium transition-colors duration-150 ${
                          selected
                            ? 'border-on-surface bg-primary text-on-primary'
                            : 'border-outline bg-surface-container-lowest text-on-surface hover:border-on-surface'
                        } ${out ? 'bg-surface-container-low text-on-surface-variant line-through' : ''}`}
                      >
                        {size}
                      </button>
                    );
                  })}
                </div>

                {showSizeGuide ? (
                  <div className="rounded-xl bg-surface p-4 text-[13px] leading-[1.6] text-on-surface-variant">
                    Relaxed Korean minimalist cut. Choose your usual size for an
                    architectural drape, or size down one step for a closer
                    shoulder fit. Footwear uses standard EU sizing.
                  </div>
                ) : null}
              </div>
            ) : null}

            {/* Quantity + Stock Pill Box */}
            <div className="flex flex-col gap-3">
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-surface px-4 py-3">
                <div className="flex items-center gap-2.5">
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
                  <span className="text-[13px] font-medium tabular-nums text-on-surface">
                    {availableStock <= 0
                      ? 'Out of Stock'
                      : availableStock < 5
                        ? `Low Stock (${availableStock} left)`
                        : `In Stock (${availableStock} available)`}
                  </span>
                </div>

                <div
                  className="inline-flex items-center overflow-hidden rounded-full border border-outline bg-surface-container-lowest"
                  role="group"
                  aria-label="Quantity"
                >
                  <button
                    type="button"
                    disabled={availableStock <= 0 || quantity <= 1}
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    aria-label="Decrease quantity"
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
                    {availableStock > 0 ? quantity : 0}
                  </span>
                  <button
                    type="button"
                    disabled={availableStock <= 0 || quantity >= availableStock}
                    onClick={() =>
                      setQuantity((q) => Math.min(availableStock, q + 1))
                    }
                    aria-label="Increase quantity"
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
              </div>
            </div>

            {/* Sharp Add to Cart & Square Wishlist Icon Actions */}
            <div className="flex items-stretch gap-2 pt-1">
              <button
                type="button"
                disabled={!activeVariant || availableStock <= 0}
                onClick={(event) => {
                  if (!activeVariant) return;
                  if (!user) {
                    pushToast('Sign in to add items to your cart.', 'info');
                    navigate('/login', {
                      state: { from: `/products/${product.slug}` },
                    });
                    return;
                  }
                  if (user.role !== 'CUSTOMER') {
                    pushToast(
                      'Shopping cart is available for customer accounts only.',
                      'error',
                    );
                    return;
                  }
                  const res = addItemToCart({
                    productId: product.id,
                    variantId: activeVariant.id,
                    quantity,
                    maxStock: availableStock,
                    currentPrice: activeVariant.price,
                  });
                  if (!res.ok) {
                    pushToast(res.reason || 'Unable to add item.', 'error');
                  } else {
                    triggerFlyToBag({
                      imageUrl: currentImageUrl,
                      productName:
                        quantity > 1
                          ? `${quantity} × ${product.name}`
                          : product.name,
                      price: activeVariant.price * quantity,
                      sourceEl: event.currentTarget,
                    });
                  }
                }}
                className="press-scale inline-flex min-h-12 flex-1 items-center justify-center gap-2 rounded-full bg-primary px-6 py-3 text-[13px] font-medium text-on-primary hover:bg-secondary disabled:opacity-40"
              >
                <span
                  className="material-symbols-outlined text-[18px]"
                  aria-hidden="true"
                >
                  shopping_bag
                </span>
                <span>
                  {availableStock <= 0
                    ? 'Out of Stock'
                    : `Add to Bag · ${formatIDR(unitPrice * quantity)}`}
                </span>
              </button>

              <button
                type="button"
                aria-label={isSaved ? 'Remove from wishlist' : 'Save to wishlist'}
                aria-pressed={isSaved}
                onClick={(event) => {
                  if (!user) {
                    pushToast(
                      'Sign in to save items to your wishlist.',
                      'info',
                    );
                    navigate('/login', {
                      state: { from: `/products/${product.slug}` },
                    });
                    return;
                  }
                  if (user.role !== 'CUSTOMER') {
                    pushToast(
                      'Wishlist is for customer accounts only.',
                      'error',
                    );
                    return;
                  }
                  const r = toggleWishlist(product.id);
                  if (r.saved) {
                    triggerWishlistLove({
                      imageUrl: currentImageUrl,
                      productName: product.name,
                      sourceEl: event.currentTarget,
                    });
                  } else {
                    pushToast('Removed from wishlist.', 'info');
                  }
                }}
                className={`press-scale inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-full border bg-surface-container-lowest ${
                  isSaved
                    ? 'border-[#D9385A]/45 bg-[#D9385A]/10 text-[#D9385A]'
                    : 'border-outline text-on-surface hover:border-on-surface hover:bg-surface-container-low'
                }`}
              >
                <span
                  className="material-symbols-outlined text-[20px]"
                  aria-hidden="true"
                  style={
                    isSaved ? { fontVariationSettings: "'FILL' 1" } : undefined
                  }
                >
                  favorite
                </span>
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* RELATED PRODUCTS BAND ON WARM IVORY (matching product-detail-UI.html) */}
      {relatedProducts.length > 0 ? (
        <section
          aria-labelledby="related-heading"
          className="w-full border-t border-outline bg-surface py-14 md:py-16"
        >
          <div className="mx-auto max-w-[1440px] px-4 sm:px-8 lg:px-12">
            <div className="mb-8 flex flex-wrap items-baseline justify-between gap-4">
              <div className="flex flex-col gap-1">
                <span className="text-[11px] font-medium uppercase tracking-[1.2px] text-primary">
                  Complete the Silhouette
                </span>
                <h2
                  id="related-heading"
                  className="font-headline text-[30px] font-medium leading-[1.15] text-on-surface md:text-[36px]"
                >
                  Related Products
                </h2>
              </div>

              <Link
                to="/outfits"
                className="inline-flex min-h-11 items-center gap-2 border-b border-on-surface pb-1 text-[13px] font-medium uppercase tracking-[0.08em] text-on-surface transition-colors duration-150 hover:border-primary hover:text-primary"
              >
                <span>View Styled Looks</span>
                <span
                  className="material-symbols-outlined text-[18px]"
                  aria-hidden="true"
                >
                  arrow_forward
                </span>
              </Link>
            </div>

            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {relatedProducts.map((item) => {
                const img =
                  item.images.find((i) => i.isPrimary) ?? item.images[0];
                const url = resolveAssetUrl(img?.url);
                return (
                  <article
                    key={item.id}
                    className="group flex flex-col justify-between gap-4 border border-outline bg-surface-container-lowest p-4"
                  >
                    <Link
                      to={`/products/${item.slug}`}
                      className="block aspect-[3/4] overflow-hidden bg-surface"
                    >
                      {url ? (
                        <img
                          src={url}
                          alt={item.name}
                          width={540}
                          height={720}
                          loading="lazy"
                          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center">
                          <span className="font-display text-[22px] tracking-[0.16em] text-on-surface-variant">
                            VESTYLE
                          </span>
                        </div>
                      )}
                    </Link>

                    <div className="flex flex-col gap-1 border-t border-outline pt-3">
                      <div className="flex items-baseline justify-between gap-2">
                        <h3 className="truncate font-headline text-[21px] font-medium text-on-surface">
                          <Link
                            to={`/products/${item.slug}`}
                            className="transition-colors duration-150 hover:text-primary"
                          >
                            {item.name}
                          </Link>
                        </h3>
                        <span className="shrink-0 text-[14px] tabular-nums text-on-surface">
                          {formatIDR(item.price)}
                        </span>
                      </div>
                      <span className="text-[11px] font-medium uppercase tracking-[1px] text-on-surface-variant">
                        {item.subcategory.name} · {item.category.name}
                      </span>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        </section>
      ) : null}

      {/* Verified Customer Reviews Section */}
      <div className="border-t border-outline bg-surface-container-lowest">
        <div className="mx-auto max-w-[1440px] px-4 py-14 sm:px-8 lg:px-12">
          <ProductReviewsSection productId={product.id} />
        </div>
      </div>
    </div>
  );
}
