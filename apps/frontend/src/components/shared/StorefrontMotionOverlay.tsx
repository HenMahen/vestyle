import { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { Link } from 'react-router-dom';
import {
  useMotionStore,
  type FlyingBagItem,
} from '@/stores/motion.store';
import { formatIDR } from '@/utils/currency';

function ParabolicFlyingThumb({ item }: { item: FlyingBagItem }) {
  const elRef = useRef<HTMLDivElement | null>(null);
  const completeFlyItem = useMotionStore((state) => state.completeFlyItem);

  useEffect(() => {
    const node = elRef.current;
    if (!node) return;

    const durationMs = 600;
    const startTime = performance.now();

    // Control point lifted gracefully above the straight line for a natural parabolic arc
    const midX = (item.startX + item.endX) * 0.5;
    const arcLift = Math.min(180, Math.max(85, Math.abs(item.endX - item.startX) * 0.24));
    const ctrlY = Math.min(item.startY, item.endY) - arcLift;

    let rafId = 0;

    function tick(now: number) {
      const rawT = Math.min(1, (now - startTime) / durationMs);
      // Smooth cubic-out-in feel
      const t = 1 - Math.pow(1 - rawT, 3);
      const inv = 1 - t;

      const x =
        inv * inv * item.startX +
        2 * inv * t * midX +
        t * t * item.endX;
      const y =
        inv * inv * item.startY +
        2 * inv * t * ctrlY +
        t * t * item.endY;

      const scale = 1 - t * 0.72;
      const rotate = (1 - t) * -8 + t * 12;
      const opacity = rawT > 0.86 ? Math.max(0, (1 - rawT) / 0.14) : 1;

      if (node) {
        node.style.transform = `translate3d(${x - 34}px, ${y - 34}px, 0) scale(${scale}) rotate(${rotate}deg)`;
        node.style.opacity = String(opacity);
      }

      if (rawT < 1) {
        rafId = window.requestAnimationFrame(tick);
      } else {
        completeFlyItem(item.id, {
          id: item.id,
          imageUrl: item.imageUrl,
          productName: item.productName,
          subtitle: item.price ? formatIDR(item.price) : undefined,
        });
      }
    }

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [item, completeFlyItem]);

  return (
    <div
      ref={elRef}
      aria-hidden="true"
      style={{
        transform: `translate3d(${item.startX - 34}px, ${item.startY - 34}px, 0)`,
      }}
      className="pointer-events-none fixed top-0 left-0 z-[150] flex h-[68px] w-[68px] items-center justify-center overflow-hidden rounded-2xl border border-[#DFDBD2] bg-[#FAF9F7]/95 p-1.5 shadow-[0_14px_34px_rgba(20,20,24,0.24)] will-change-transform"
    >
      {item.imageUrl ? (
        <img
          src={item.imageUrl}
          alt=""
          width={68}
          height={68}
          className="h-full w-full object-contain"
        />
      ) : (
        <span className="material-symbols-outlined text-[24px] text-on-surface">
          shopping_bag
        </span>
      )}
    </div>
  );
}

export function StorefrontMotionOverlay() {
  const flyingItems = useMotionStore((state) => state.flyingItems);
  const miniBagNotice = useMotionStore((state) => state.miniBagNotice);
  const dismissMiniBagNotice = useMotionStore(
    (state) => state.dismissMiniBagNotice,
  );
  const lovePopup = useMotionStore((state) => state.lovePopup);
  const heartBursts = useMotionStore((state) => state.heartBursts);

  if (typeof document === 'undefined') {
    return null;
  }

  return createPortal(
    <>
      {/* 1. Parabolic Fly-to-Bag Product Thumbnails */}
      {flyingItems.map((item) => (
        <ParabolicFlyingThumb key={item.id} item={item} />
      ))}

      {/* 2. Micro Heart Halo Bursts Right at Clicked Heart Button */}
      {heartBursts.map((burst) => (
        <div
          key={burst.id}
          aria-hidden="true"
          style={{
            left: `${burst.x}px`,
            top: `${burst.y}px`,
          }}
          className="pointer-events-none fixed z-[145] -translate-x-1/2 -translate-y-1/2"
        >
          <span className="heart-halo-ring block h-9 w-9 rounded-full border-2 border-[#BE2447]/70" />
        </div>
      ))}

      {/* Mini bag confirmation pill docked under navbar shopping bag */}
      {miniBagNotice ? (
        <div
          role="status"
          aria-live="polite"
          className="mini-bag-pill-enter fixed top-[84px] right-4 z-[130] flex w-[300px] max-w-[calc(100vw-2rem)] items-center gap-3 rounded-2xl border border-outline bg-surface-container-lowest p-2.5 shadow-[0_18px_46px_rgba(20,20,24,0.16)] sm:right-8 lg:right-12"
        >
          <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-[#F4F2EE] p-1">
            {miniBagNotice.imageUrl ? (
              <img
                src={miniBagNotice.imageUrl}
                alt=""
                width={48}
                height={48}
                className="h-full w-full object-contain"
              />
            ) : (
              <span className="material-symbols-outlined text-[20px] text-on-surface">
                shopping_bag
              </span>
            )}
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-on-surface-variant">
              <span
                className="material-symbols-outlined text-[13px] text-on-surface"
                aria-hidden="true"
              >
                check_circle
              </span>
              <span>Added to Bag</span>
            </div>
            <p className="truncate text-[13px] font-semibold text-on-surface">
              {miniBagNotice.productName}
            </p>
            {miniBagNotice.subtitle ? (
              <p className="text-[11px] font-medium tabular-nums text-on-surface-variant">
                {miniBagNotice.subtitle}
              </p>
            ) : null}
          </div>

          <Link
            to="/cart"
            onClick={dismissMiniBagNotice}
            className="press-scale shrink-0 rounded-full bg-primary px-3 py-1.5 text-[11px] font-semibold text-on-primary hover:bg-secondary"
          >
            Bag
          </Link>
        </div>
      ) : null}

      {/* Floating wishlist confirmation pill */}
      {lovePopup ? (
        <div
          key={lovePopup.id}
          role="status"
          aria-live="polite"
          className="love-popup-enter pointer-events-none fixed bottom-7 left-1/2 z-[140] flex max-w-[calc(100vw-2rem)] items-center gap-3 rounded-full border border-outline bg-surface-container-lowest py-2 pr-5 pl-2.5 shadow-[0_18px_48px_rgba(20,20,24,0.16)]"
        >
          <div className="relative flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#F6F4F0] p-1">
            {lovePopup.imageUrl ? (
              <img
                src={lovePopup.imageUrl}
                alt=""
                width={40}
                height={40}
                className="h-full w-full rounded-full object-contain"
              />
            ) : null}
            <span
              className="love-icon-beat material-symbols-outlined absolute -right-0.5 -bottom-0.5 flex h-5 w-5 items-center justify-center rounded-full bg-white text-[13px] text-[#BE2447] shadow-xs"
              style={{ fontVariationSettings: "'FILL' 1" }}
              aria-hidden="true"
            >
              favorite
            </span>
          </div>

          <div className="flex flex-col text-left">
            <span className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#BE2447]">
              Saved to Wishlist
            </span>
            <span className="max-w-[210px] truncate text-[13px] font-semibold text-on-surface sm:max-w-[260px]">
              {lovePopup.productName}
            </span>
          </div>
        </div>
      ) : null}
    </>,
    document.body,
  );
}
