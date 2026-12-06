import { useRef, useState } from 'react';

interface BannerSlide {
  id: string;
  image: string;
  alt: string;
  bgHex: string;
  width: number;
  height: number;
}

const NEW_COLLECTION_SLIDES: BannerSlide[] = [
  {
    id: 'nc-women-1',
    image: '/images/banners/new-collection-1.png',
    alt: 'New Collection look 1',
    bgHex: '#E9E6DD',
    width: 896,
    height: 1200,
  },
  {
    id: 'nc-men-1',
    image: '/images/banners/new-collection-2.png',
    alt: 'New Collection look 2',
    bgHex: '#DBE0E4',
    width: 896,
    height: 1200,
  },
  {
    id: 'nc-women-2',
    image: '/images/banners/new-collection-3.png',
    alt: 'New Collection look 3',
    bgHex: '#E3E6EA',
    width: 896,
    height: 1200,
  },
  {
    id: 'nc-men-2',
    image: '/images/banners/new-collection-4.png?v=2',
    alt: 'New Collection look 4',
    bgHex: '#E8EDF4',
    width: 896,
    height: 1200,
  },
];

// Append a pixel-identical clone of Slide 1 at the tail for seamless unlimited looping
const TRACK_SLIDES: BannerSlide[] = [
  ...NEW_COLLECTION_SLIDES,
  { ...NEW_COLLECTION_SLIDES[0], id: `${NEW_COLLECTION_SLIDES[0].id}-clone` },
];

export function NewCollectionBanner() {
  const slideCount = NEW_COLLECTION_SLIDES.length;
  const [trackIndex, setTrackIndex] = useState(0);
  const [isAnimated, setIsAnimated] = useState(true);
  const trackRef = useRef<HTMLDivElement | null>(null);
  const touchStartX = useRef<number | null>(null);

  const activeDotIndex = trackIndex % slideCount;

  function goNext() {
    if (trackIndex >= slideCount) {
      // Rapid click while finishing the wrap transition: invisibly reset to 0 then glide to 1
      setIsAnimated(false);
      setTrackIndex(0);
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          setIsAnimated(true);
          setTrackIndex(1);
        });
      });
      return;
    }
    setIsAnimated(true);
    setTrackIndex((prev) => prev + 1);
  }

  function goPrev() {
    if (trackIndex === 0) {
      setIsAnimated(false);
      setTrackIndex(slideCount);
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          setIsAnimated(true);
          setTrackIndex(slideCount - 1);
        });
      });
      return;
    }
    setIsAnimated(true);
    setTrackIndex((prev) => prev - 1);
  }

  function jumpToSlide(index: number) {
    setIsAnimated(true);
    setTrackIndex(index);
  }

  return (
    <section
      aria-label="New Collection editorial banner"
      className="bg-surface-container-lowest"
    >
      <div className="mx-auto max-w-[1440px] px-4 py-4 sm:px-8 lg:px-12 lg:py-6">
        <div
          role="button"
          tabIndex={0}
          aria-label={`New Collection banner, slide ${activeDotIndex + 1} of ${slideCount}. Click for next look.`}
          onClick={goNext}
          onKeyDown={(event) => {
            if (
              event.key === 'Enter' ||
              event.key === ' ' ||
              event.key === 'ArrowRight'
            ) {
              event.preventDefault();
              goNext();
            } else if (event.key === 'ArrowLeft') {
              event.preventDefault();
              goPrev();
            }
          }}
          onTouchStart={(event) => {
            touchStartX.current = event.touches[0]?.clientX ?? null;
          }}
          onTouchEnd={(event) => {
            if (touchStartX.current === null) return;
            const endX = event.changedTouches[0]?.clientX ?? touchStartX.current;
            const deltaX = endX - touchStartX.current;
            touchStartX.current = null;
            if (Math.abs(deltaX) > 40) {
              if (deltaX < 0) goNext();
              else goPrev();
            }
          }}
          className="group relative h-[280px] w-full cursor-pointer overflow-hidden rounded-[28px] select-none sm:h-[350px] lg:h-[420px]"
        >
          {/* Seamless Unlimited Horizontal Sliding Track */}
          <div
            ref={trackRef}
            onTransitionEnd={(event) => {
              if (
                event.target === trackRef.current &&
                event.propertyName === 'transform' &&
                trackIndex === slideCount
              ) {
                setIsAnimated(false);
                setTrackIndex(0);
              }
            }}
            className={`flex h-full w-full ${
              isAnimated
                ? 'transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)]'
                : 'transition-none'
            }`}
            style={{ transform: `translateX(-${trackIndex * 100}%)` }}
          >
            {TRACK_SLIDES.map((slide, idx) => (
              <div
                key={slide.id}
                style={{ backgroundColor: slide.bgHex }}
                className="relative h-full w-full shrink-0 overflow-hidden"
              >
                {/* Editorial Portrait Framed Boldly Right-of-Center */}
                <img
                  src={slide.image}
                  alt={slide.alt}
                  width={slide.width}
                  height={slide.height}
                  loading={idx === 0 || idx === slideCount ? 'eager' : 'lazy'}
                  draggable={false}
                  className="pointer-events-none absolute top-[2%] right-[1%] h-[112%] w-auto max-w-[62%] object-contain object-top transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.02] sm:right-[9%] sm:h-[116%] lg:right-[16%] lg:h-[122%]"
                />

                {/* Soft Editorial Studio Gleam Over Unified Backdrop & Portrait */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 z-10 bg-[radial-gradient(circle_at_68%_38%,rgba(255,255,255,0.22),transparent_62%)] mix-blend-soft-light"
                />
              </div>
            ))}
          </div>

          {/* Left Typography Overlay: Strictly "NEW COLLECTION" */}
          <div className="pointer-events-none absolute inset-y-0 left-0 z-20 flex flex-col justify-center px-7 sm:px-14 lg:px-20">
            <h2 className="font-display text-[32px] font-bold uppercase leading-[0.96] tracking-[-0.03em] text-[#141416] sm:text-[48px] lg:text-[62px] xl:text-[70px]">
              <span className="block">New</span>
              <span className="block">Collection</span>
            </h2>
          </div>

          {/* Minimal Text-Free Progress Dashes */}
          <div
            className="absolute bottom-5 left-7 z-20 flex items-center gap-2 sm:bottom-7 sm:left-14 lg:left-20"
            role="tablist"
            aria-label="New Collection slides"
          >
            {NEW_COLLECTION_SLIDES.map((slide, idx) => {
              const isActive = idx === activeDotIndex;
              return (
                <button
                  key={slide.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  aria-label={`Slide ${idx + 1}`}
                  onClick={(event) => {
                    event.stopPropagation();
                    jumpToSlide(idx);
                  }}
                  className={`h-[3px] rounded-full transition-[width,background-color] duration-300 ${
                    isActive
                      ? 'w-8 bg-[#141416]'
                      : 'w-2.5 bg-[#141416]/25 hover:bg-[#141416]/50'
                  }`}
                />
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
