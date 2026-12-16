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
    image: '/images/banners/new-collection-1.webp',
    alt: 'New Collection look 1',
    bgHex: '#E9E6DD',
    width: 896,
    height: 1200,
  },
  {
    id: 'nc-men-1',
    image: '/images/banners/new-collection-2.webp',
    alt: 'New Collection look 2',
    bgHex: '#DBE0E4',
    width: 896,
    height: 1200,
  },
  {
    id: 'nc-women-2',
    image: '/images/banners/new-collection-3.webp',
    alt: 'New Collection look 3',
    bgHex: '#E3E6EA',
    width: 896,
    height: 1200,
  },
  {
    id: 'nc-men-2',
    image: '/images/banners/new-collection-4.webp',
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
          role="region"
          aria-roledescription="carousel"
          aria-label={`New Collection slides, slide ${activeDotIndex + 1} of ${slideCount}`}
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
          className="group relative h-[280px] w-full overflow-hidden rounded-[28px] select-none sm:h-[350px] lg:h-[420px]"
        >
          {/* Unlimited horizontal sliding track */}
          <div
            ref={trackRef}
            onClick={goNext}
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
            className={`flex h-full w-full cursor-pointer ${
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
                <img
                  src={slide.image}
                  alt={slide.alt}
                  width={slide.width}
                  height={slide.height}
                  loading={idx === 0 || idx === slideCount ? 'eager' : 'lazy'}
                  draggable={false}
                  className="pointer-events-none absolute top-[2%] right-[1%] h-[112%] w-auto max-w-[62%] object-contain object-top transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.02] sm:right-[9%] sm:h-[116%] lg:right-[16%] lg:h-[122%]"
                />

                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 z-10 bg-[radial-gradient(circle_at_68%_38%,rgba(255,255,255,0.22),transparent_62%)] mix-blend-soft-light"
                />
              </div>
            ))}
          </div>

          {/* Left typography overlay */}
          <div className="pointer-events-none absolute inset-y-0 left-0 z-20 flex flex-col justify-center px-7 sm:px-14 lg:px-20">
            <h2 className="font-display text-[32px] font-bold uppercase leading-[0.96] tracking-[-0.03em] text-[#141416] sm:text-[48px] lg:text-[62px] xl:text-[70px]">
              <span className="block">New</span>
              <span className="block">Collection</span>
            </h2>
          </div>

          {/* Accessible 44px-tall progress dashes + prev/next controls */}
          <div className="absolute right-5 bottom-2 left-5 z-20 flex items-center justify-between sm:right-10 sm:bottom-3 sm:left-14 lg:right-14 lg:left-20">
            <div
              className="flex items-center gap-0.5"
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
                    aria-label={`Slide ${idx + 1} of ${slideCount}`}
                    onClick={() => jumpToSlide(idx)}
                    className="inline-flex min-h-11 min-w-8 items-center justify-center rounded-full px-1.5"
                  >
                    <span
                      aria-hidden="true"
                      className={`block h-[3px] rounded-full transition-[width,background-color] duration-300 ${
                        isActive
                          ? 'w-8 bg-[#141416]'
                          : 'w-3 bg-[#141416]/35 hover:bg-[#141416]/65'
                      }`}
                    />
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={goPrev}
                aria-label="Previous collection slide"
                className="press-scale inline-flex h-11 w-11 items-center justify-center rounded-full bg-white/85 text-[#141416] opacity-80 transition-[opacity,background-color,color] duration-150 hover:bg-[#141416] hover:text-white hover:opacity-100 sm:opacity-0 sm:group-hover:opacity-100 focus-visible:opacity-100"
              >
                <span
                  className="material-symbols-outlined text-[20px]"
                  aria-hidden="true"
                >
                  chevron_left
                </span>
              </button>
              <button
                type="button"
                onClick={goNext}
                aria-label="Next collection slide"
                className="press-scale inline-flex h-11 w-11 items-center justify-center rounded-full bg-white/85 text-[#141416] opacity-80 transition-[opacity,background-color,color] duration-150 hover:bg-[#141416] hover:text-white hover:opacity-100 sm:opacity-0 sm:group-hover:opacity-100 focus-visible:opacity-100"
              >
                <span
                  className="material-symbols-outlined text-[20px]"
                  aria-hidden="true"
                >
                  chevron_right
                </span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
