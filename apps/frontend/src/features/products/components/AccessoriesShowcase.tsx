import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import type { ProductItem } from '@/types/product.types';
import { formatIDR } from '@/utils/currency';
import { resolveAssetUrl } from '@/utils/media';

interface AccessoriesShowcaseProps {
  products: ProductItem[];
  onQuickView: (product: ProductItem) => void;
}

type AccessoryGroup = 'all' | 'eyewear' | 'headwear' | 'watches' | 'bags';

interface AccessoryClassification {
  group: Exclude<AccessoryGroup, 'all'>;
  eyebrow: string;
  isMannequin: boolean;
}

const SLUG_CLASSIFICATION: Record<string, AccessoryClassification> = {
  // Head & Neck Worn (Displayed on Sculpted Matte-White Mannequin Bust)
  'acetate-frames': {
    group: 'eyewear',
    eyebrow: 'Eyewear',
    isMannequin: true,
  },
  'optical-and-scarf': {
    group: 'eyewear',
    eyebrow: 'Eyewear & Silk',
    isMannequin: true,
  },
  'tortoise-aviators': {
    group: 'eyewear',
    eyebrow: 'Eyewear',
    isMannequin: true,
  },
  'sand-wool-cap': {
    group: 'headwear',
    eyebrow: 'Headwear',
    isMannequin: true,
  },
  'espresso-beanie': {
    group: 'headwear',
    eyebrow: 'Headwear',
    isMannequin: true,
  },
  'navy-twill-hat': {
    group: 'headwear',
    eyebrow: 'Headwear',
    isMannequin: true,
  },
  'black-wool-beret': {
    group: 'headwear',
    eyebrow: 'Headwear',
    isMannequin: true,
  },
  'ivory-studio-cap': {
    group: 'headwear',
    eyebrow: 'Headwear',
    isMannequin: true,
  },
  'navy-silk-scarf': {
    group: 'headwear',
    eyebrow: 'Neckwear',
    isMannequin: true,
  },
  // Non-Head Worn (Direct Minimal Studio Display)
  'atelier-steel-watch': {
    group: 'watches',
    eyebrow: 'Watches',
    isMannequin: false,
  },
  'espresso-timepiece': {
    group: 'watches',
    eyebrow: 'Watches',
    isMannequin: false,
  },
  'noir-ceramic-watch': {
    group: 'watches',
    eyebrow: 'Watches',
    isMannequin: false,
  },
  'champagne-mesh-watch': {
    group: 'watches',
    eyebrow: 'Watches',
    isMannequin: false,
  },
  'steel-chrono-dress-watch': {
    group: 'watches',
    eyebrow: 'Watches',
    isMannequin: false,
  },
  'espresso-calf-tote': {
    group: 'bags',
    eyebrow: 'Bags',
    isMannequin: false,
  },
  'olive-leather-tote': {
    group: 'bags',
    eyebrow: 'Bags',
    isMannequin: false,
  },
  'navy-crossbody-bag': {
    group: 'bags',
    eyebrow: 'Bags',
    isMannequin: false,
  },
  'sand-canvas-weekender': {
    group: 'bags',
    eyebrow: 'Bags',
    isMannequin: false,
  },
  'quilted-chain-shoulder-bag': {
    group: 'bags',
    eyebrow: 'Bags',
    isMannequin: false,
  },
  'monogram-leather-shopper-tote': {
    group: 'bags',
    eyebrow: 'Bags',
    isMannequin: false,
  },
  'matte-black-crossbody-sling': {
    group: 'bags',
    eyebrow: 'Bags',
    isMannequin: false,
  },
  'cream-mini-shoulder-bag': {
    group: 'bags',
    eyebrow: 'Bags',
    isMannequin: false,
  },
};

function classifyAccessory(product: ProductItem): AccessoryClassification {
  const mapped = SLUG_CLASSIFICATION[product.slug];
  if (mapped) return mapped;

  const text = `${product.name} ${product.slug}`.toLowerCase();
  if (
    text.includes('frame') ||
    text.includes('aviator') ||
    text.includes('glass') ||
    text.includes('optical') ||
    text.includes('eyewear')
  ) {
    return { group: 'eyewear', eyebrow: 'Eyewear', isMannequin: true };
  }
  if (
    text.includes('cap') ||
    text.includes('hat') ||
    text.includes('beanie') ||
    text.includes('beret') ||
    text.includes('scarf')
  ) {
    return { group: 'headwear', eyebrow: 'Headwear', isMannequin: true };
  }
  if (text.includes('watch') || text.includes('timepiece') || text.includes('chrono')) {
    return { group: 'watches', eyebrow: 'Watches', isMannequin: false };
  }
  return { group: 'bags', eyebrow: 'Bags', isMannequin: false };
}

// Curated gallery display ordering: Mannequin Head/Neck pieces cleanly grouped first (rows 1-2+),
// followed directly by Direct-Display Watches and Direct-Display Bags, matching the boutique showcase reference.
const PREFERRED_ORDER: string[] = [
  'acetate-frames',
  'sand-wool-cap',
  'espresso-beanie',
  'optical-and-scarf',
  'tortoise-aviators',
  'navy-twill-hat',
  'black-wool-beret',
  'ivory-studio-cap',
  'atelier-steel-watch',
  'espresso-timepiece',
  'noir-ceramic-watch',
  'champagne-mesh-watch',
  'espresso-calf-tote',
  'olive-leather-tote',
  'navy-crossbody-bag',
  'sand-canvas-weekender',
  'navy-silk-scarf',
  'steel-chrono-dress-watch',
  'quilted-chain-shoulder-bag',
  'monogram-leather-shopper-tote',
  'matte-black-crossbody-sling',
  'cream-mini-shoulder-bag',
];

export function AccessoriesShowcase({
  products,
  onQuickView,
}: AccessoriesShowcaseProps) {
  const [activeGroup, setActiveGroup] = useState<AccessoryGroup>('all');

  const sortedItems = useMemo(() => {
    const orderMap = new Map(PREFERRED_ORDER.map((slug, idx) => [slug, idx]));
    return [...products]
      .sort((a, b) => {
        const ia = orderMap.get(a.slug) ?? 999;
        const ib = orderMap.get(b.slug) ?? 999;
        return ia - ib;
      })
      .map((product) => ({
        product,
        meta: classifyAccessory(product),
      }));
  }, [products]);

  const counts = useMemo(() => {
    const map: Record<AccessoryGroup, number> = {
      all: sortedItems.length,
      eyewear: 0,
      headwear: 0,
      watches: 0,
      bags: 0,
    };
    for (const item of sortedItems) {
      map[item.meta.group] += 1;
    }
    return map;
  }, [sortedItems]);

  const filteredItems = useMemo(() => {
    if (activeGroup === 'all') return sortedItems;
    return sortedItems.filter((item) => item.meta.group === activeGroup);
  }, [sortedItems, activeGroup]);

  const tabs: Array<{ key: AccessoryGroup; label: string }> = [
    { key: 'all', label: `All Pieces (${counts.all})` },
    { key: 'eyewear', label: `Eyewear (${counts.eyewear})` },
    { key: 'headwear', label: `Headwear (${counts.headwear})` },
    { key: 'watches', label: `Watches (${counts.watches})` },
    { key: 'bags', label: `Bags (${counts.bags})` },
  ];

  return (
    <div className="flex flex-col gap-8">
      {/* Accessory Type Filter Pills (Matching Reference Cabinet Filter Bar) */}
      <div
        role="tablist"
        aria-label="Filter accessories by type"
        className="flex flex-wrap items-center justify-center gap-2"
      >
        {tabs.map((tab) => {
          const isActive = activeGroup === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => setActiveGroup(tab.key)}
              className={`press-scale min-h-10 rounded-full border px-4 py-1.5 text-[12px] font-medium uppercase tracking-[0.06em] transition-colors duration-150 ${
                isActive
                  ? 'border-on-surface bg-on-surface text-on-primary'
                  : 'border-outline bg-surface-container-lowest text-on-surface-variant hover:border-on-surface hover:text-on-surface'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Architectural 4-Column Boutique Display Cabinet Grid */}
      {filteredItems.length === 0 ? (
        <div className="rounded-2xl bg-surface p-12 text-center">
          <p className="font-headline text-[20px] font-semibold text-on-surface">
            No accessories in this category
          </p>
          <button
            type="button"
            onClick={() => setActiveGroup('all')}
            className="mt-4 inline-flex min-h-10 items-center rounded-full bg-primary px-5 py-2 text-[12px] font-medium text-on-primary hover:bg-secondary"
          >
            Show All Pieces
          </button>
        </div>
      ) : (
        <div className="overflow-hidden rounded-2xl border border-outline/90 bg-outline/80">
          <div className="grid grid-cols-1 gap-px sm:grid-cols-2 lg:grid-cols-4">
            {filteredItems.map(({ product, meta }) => {
              const primaryImage =
                product.images.find((i) => i.isPrimary) ?? product.images[0];
              const imageUrl = resolveAssetUrl(primaryImage?.url);

              return (
                <article
                  key={product.id}
                  className="mannequin-slot group flex flex-col bg-surface-container-lowest transition-colors duration-200 hover:bg-[#FCFCFD]"
                >
                  {/* Upper Studio Display Bay (Mannequin Bust for Head/Neck, Direct Display for Watches & Bags) */}
                  <div className="relative flex aspect-square w-full items-center justify-center overflow-hidden bg-white p-6 sm:p-7">
                    {/* Top-Right Subtle Price Readout */}
                    <span className="pointer-events-none absolute top-3.5 right-4 z-10 text-[11px] font-medium tabular-nums text-on-surface-variant">
                      {formatIDR(product.price)}
                    </span>

                    <button
                      type="button"
                      onClick={() => onQuickView(product)}
                      aria-label={`Inspect ${product.name}`}
                      className="flex h-full w-full items-center justify-center bg-transparent focus:outline-none"
                    >
                      {imageUrl ? (
                        <img
                          src={imageUrl}
                          alt={product.name}
                          width={560}
                          height={560}
                          loading="lazy"
                          className={`mannequin-bust h-full w-full object-contain ${
                            meta.isMannequin ? 'scale-[1.03]' : 'scale-[0.94]'
                          }`}
                        />
                      ) : (
                        <span className="font-headline text-[18px] font-semibold tracking-[0.16em] text-on-surface-variant">
                          VESTYLE
                        </span>
                      )}
                    </button>
                  </div>

                  {/* Lower Pedestal Label & Inspect Control */}
                  <div className="flex flex-1 flex-col items-center justify-between gap-2.5 border-t border-outline/80 px-5 py-5 text-center">
                    <div className="flex flex-col items-center gap-1">
                      <span className="text-[10px] font-medium uppercase tracking-[0.14em] text-on-surface-variant">
                        {meta.eyebrow}
                      </span>
                      <h3 className="font-title text-[15px] font-medium leading-[1.3] text-on-surface">
                        <Link
                          to={`/products/${product.slug}`}
                          className="transition-colors duration-150 hover:text-accent"
                        >
                          {product.name}
                        </Link>
                      </h3>
                    </div>

                    <button
                      type="button"
                      onClick={() => onQuickView(product)}
                      className="press-scale mt-1 inline-flex min-h-9 items-center justify-center rounded-full border border-outline bg-surface-container-lowest px-4 py-1.5 text-[11px] font-medium uppercase tracking-[0.1em] text-on-surface hover:border-on-surface hover:bg-primary hover:text-on-primary"
                    >
                      Inspect Piece
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
