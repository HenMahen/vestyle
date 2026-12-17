import 'dotenv/config';
import * as argon2 from 'argon2';
import {
  GenderTag,
  InventoryMovementType,
  PrismaClient,
  ProductStatus,
  UserRole,
} from '@prisma/client';

const prisma = new PrismaClient();

const SEED_CATEGORIES = [
  {
    name: 'Men',
    slug: 'men',
    subcategories: [
      { name: 'Tops', slug: 'tops' },
      { name: 'Bottoms', slug: 'bottoms' },
      { name: 'Shoes', slug: 'shoes' },
      { name: 'Accessories', slug: 'accessories' },
    ],
  },
  {
    name: 'Women',
    slug: 'women',
    subcategories: [
      { name: 'Tops', slug: 'tops' },
      { name: 'Bottoms', slug: 'bottoms' },
      { name: 'Shoes', slug: 'shoes' },
      { name: 'Accessories', slug: 'accessories' },
    ],
  },
];

const LEGACY_DEMO_PRODUCT_SLUGS = [
  'boxy-heavyweight-cotton-tee',
  'relaxed-linen-overshirt',
  'double-pleated-wide-trousers',
  'structured-column-maxi-skirt',
  'minimal-matte-leather-loafers',
  'square-toe-ankle-boots',
  'acetate-rectangular-sunglasses',
  'brushed-cotton-six-panel-cap',
];

const LEGACY_DEMO_OUTFIT_SLUGS = [
  'seoul-monochrome-daily',
  'olive-tailored-column',
];

interface SeedProductSpec {
  name: string;
  slug: string;
  description: string;
  categorySlug: 'men' | 'women';
  subcategorySlug: 'tops' | 'bottoms' | 'shoes' | 'accessories';
  basePrice: number;
  images: Array<{
    fileName: string;
    filePath: string;
    isPrimary: boolean;
  }>;
  variants: Array<{
    sku: string;
    size: string | null;
    color: string | null;
    price?: number;
    stockOnHand: number;
  }>;
}

const REFERENCE_PRODUCTS: SeedProductSpec[] = [
  {
    name: 'Navy Wool Blazer',
    slug: 'navy-wool-blazer',
    description:
      'Half-canvas tailoring in superfine midnight navy wool twill with crisp structured lapels.',
    categorySlug: 'men',
    subcategorySlug: 'tops',
    basePrice: 799000,
    images: [
      {
        fileName: 'prod-navy-wool-blazer.webp',
        filePath: 'catalog/prod-navy-wool-blazer.webp',
        isPrimary: true,
      },
    ],
    variants: [
      { sku: 'VST-BLZ-NVY-S', size: 'S', color: 'Navy', stockOnHand: 8 },
      { sku: 'VST-BLZ-NVY-M', size: 'M', color: 'Navy', stockOnHand: 14 },
      { sku: 'VST-BLZ-NVY-L', size: 'L', color: 'Navy', stockOnHand: 10 },
    ],
  },
  {
    name: 'Raw Silk Shirt',
    slug: 'raw-silk-shirt',
    description:
      'Matte 22-momme mulberry silk button-down shirt finished with tonal mother-of-pearl buttons.',
    categorySlug: 'women',
    subcategorySlug: 'tops',
    basePrice: 449000,
    images: [
      {
        fileName: 'prod-raw-silk-shirt.webp',
        filePath: 'catalog/prod-raw-silk-shirt.webp',
        isPrimary: true,
      },
    ],
    variants: [
      { sku: 'VST-SLK-IVR-S', size: 'S', color: 'Ivory', stockOnHand: 12 },
      { sku: 'VST-SLK-IVR-M', size: 'M', color: 'Ivory', stockOnHand: 16 },
      { sku: 'VST-SLK-IVR-L', size: 'L', color: 'Ivory', stockOnHand: 9 },
    ],
  },
  {
    name: 'Espresso Cardigan',
    slug: 'espresso-cardigan',
    description:
      'Fine-gauge cashmere-wool V-neck button cardigan knitted in rich espresso brown.',
    categorySlug: 'women',
    subcategorySlug: 'tops',
    basePrice: 599000,
    images: [
      {
        fileName: 'prod-espresso-cardigan.webp',
        filePath: 'catalog/prod-espresso-cardigan.webp',
        isPrimary: true,
      },
    ],
    variants: [
      { sku: 'VST-CRD-ESP-S', size: 'S', color: 'Espresso', stockOnHand: 9 },
      { sku: 'VST-CRD-ESP-M', size: 'M', color: 'Espresso', stockOnHand: 13 },
      { sku: 'VST-CRD-ESP-L', size: 'L', color: 'Espresso', stockOnHand: 7 },
    ],
  },
  {
    name: 'Black Wool Trouser',
    slug: 'black-wool-trouser',
    description:
      'Architectural wide-leg pleated trouser tailored in 320gsm matte black virgin wool.',
    categorySlug: 'men',
    subcategorySlug: 'bottoms',
    basePrice: 549000,
    images: [
      {
        fileName: 'prod-black-wool-trouser.webp',
        filePath: 'catalog/prod-black-wool-trouser.webp',
        isPrimary: true,
      },
    ],
    variants: [
      { sku: 'VST-WTR-BLK-S', size: 'S', color: 'Black', stockOnHand: 10 },
      { sku: 'VST-WTR-BLK-M', size: 'M', color: 'Black', stockOnHand: 15 },
      { sku: 'VST-WTR-BLK-L', size: 'L', color: 'Black', stockOnHand: 11 },
    ],
  },
  {
    name: 'Leather Loafer',
    slug: 'leather-loafer',
    description:
      'Hand-stitched Italian calfskin penny loafer set on a sculpted stacked rubber-leather sole.',
    categorySlug: 'men',
    subcategorySlug: 'shoes',
    basePrice: 699000,
    images: [
      {
        fileName: 'prod-leather-loafer.webp',
        filePath: 'catalog/prod-leather-loafer.webp',
        isPrimary: true,
      },
    ],
    variants: [
      { sku: 'VST-LOF-ESP-41', size: 'EU 41', color: 'Espresso', stockOnHand: 8 },
      { sku: 'VST-LOF-ESP-42', size: 'EU 42', color: 'Espresso', stockOnHand: 10 },
      { sku: 'VST-LOF-ESP-43', size: 'EU 43', color: 'Espresso', stockOnHand: 6 },
    ],
  },
  {
    name: 'Chelsea Boot',
    slug: 'chelsea-boot',
    description:
      'Matte black calfskin ankle boot with Goodyear welt construction and tonal elastic side gussets.',
    categorySlug: 'women',
    subcategorySlug: 'shoes',
    basePrice: 799000,
    images: [
      {
        fileName: 'prod-chelsea-boot.webp',
        filePath: 'catalog/prod-chelsea-boot.webp',
        isPrimary: true,
      },
      {
        fileName: 'prod-chelsea-boot-side.webp',
        filePath: 'catalog/prod-chelsea-boot-side.webp',
        isPrimary: false,
      },
    ],
    variants: [
      { sku: 'VST-CHB-BLK-38', size: 'EU 38', color: 'Black', stockOnHand: 9 },
      { sku: 'VST-CHB-BLK-39', size: 'EU 39', color: 'Black', stockOnHand: 11 },
      { sku: 'VST-CHB-BLK-40', size: 'EU 40', color: 'Black', stockOnHand: 5 },
    ],
  },
  {
    name: 'Espresso Calf Tote',
    slug: 'espresso-calf-tote',
    description:
      'Structured architectural vertical tote crafted in supple espresso calfskin leather with suede lining.',
    categorySlug: 'women',
    subcategorySlug: 'accessories',
    basePrice: 629000,
    images: [
      {
        fileName: 'prod-espresso-calf-tote.webp',
        filePath: 'catalog/prod-espresso-calf-tote.webp',
        isPrimary: true,
      },
    ],
    variants: [
      { sku: 'VST-TOT-ESP-OS', size: 'One Size', color: 'Espresso', stockOnHand: 12 },
    ],
  },
  {
    name: 'Navy Silk Scarf',
    slug: 'navy-silk-scarf',
    description:
      'Hand-rolled Como silk twill square scarf in midnight navy with crisp ivory border lines.',
    categorySlug: 'men',
    subcategorySlug: 'accessories',
    basePrice: 229000,
    images: [
      {
        fileName: 'prod-navy-silk-scarf.webp',
        filePath: 'catalog/prod-navy-silk-scarf.webp',
        isPrimary: true,
      },
    ],
    variants: [
      { sku: 'VST-SCF-NVY-OS', size: 'One Size', color: 'Navy', stockOnHand: 18 },
    ],
  },
  // --- Hero Light Model Extracted Items ---
  {
    name: 'Houndstooth Off-Shoulder Dress',
    slug: 'houndstooth-off-shoulder-dress',
    description:
      'Sculpted black mini dress with structured grey-and-black houndstooth fold-over off-shoulder collar and long sleeves.',
    categorySlug: 'women',
    subcategorySlug: 'tops',
    basePrice: 579000,
    images: [
      {
        fileName: 'prod-houndstooth-off-shoulder-dress.webp',
        filePath: 'catalog/prod-houndstooth-off-shoulder-dress.webp',
        isPrimary: true,
      },
    ],
    variants: [
      { sku: 'VST-HTD-BLK-XS', size: 'XS', color: 'Black', stockOnHand: 7 },
      { sku: 'VST-HTD-BLK-S', size: 'S', color: 'Black', stockOnHand: 12 },
      { sku: 'VST-HTD-BLK-M', size: 'M', color: 'Black', stockOnHand: 10 },
    ],
  },
  {
    name: 'Slouchy Knee-High Leather Boot',
    slug: 'slouchy-knee-high-boot',
    description:
      'Matte black calfskin knee-high boot crafted with soft slouchy shaft folds, square toe, and sculptural block heel.',
    categorySlug: 'women',
    subcategorySlug: 'shoes',
    basePrice: 879000,
    images: [
      {
        fileName: 'prod-slouchy-knee-high-boot.webp',
        filePath: 'catalog/prod-slouchy-knee-high-boot.webp',
        isPrimary: true,
      },
    ],
    variants: [
      { sku: 'VST-SKB-BLK-37', size: 'EU 37', color: 'Black', stockOnHand: 6 },
      { sku: 'VST-SKB-BLK-38', size: 'EU 38', color: 'Black', stockOnHand: 10 },
      { sku: 'VST-SKB-BLK-39', size: 'EU 39', color: 'Black', stockOnHand: 8 },
      { sku: 'VST-SKB-BLK-40', size: 'EU 40', color: 'Black', stockOnHand: 5 },
    ],
  },
  // --- Hero Dark Model Extracted Items ---
  {
    name: 'Tailored Black Wool Overcoat',
    slug: 'tailored-black-wool-overcoat',
    description:
      'Longline double-breasted overcoat tailored in dense matte black virgin wool with structured shoulders and notched lapels.',
    categorySlug: 'women',
    subcategorySlug: 'tops',
    basePrice: 899000,
    images: [
      {
        fileName: 'prod-tailored-black-wool-overcoat.webp',
        filePath: 'catalog/prod-tailored-black-wool-overcoat.webp',
        isPrimary: true,
      },
    ],
    variants: [
      { sku: 'VST-BWC-BLK-S', size: 'S', color: 'Black', stockOnHand: 9 },
      { sku: 'VST-BWC-BLK-M', size: 'M', color: 'Black', stockOnHand: 12 },
      { sku: 'VST-BWC-BLK-L', size: 'L', color: 'Black', stockOnHand: 6 },
    ],
  },
  {
    name: 'Ivory Ribbed Turtleneck',
    slug: 'ivory-ribbed-turtleneck',
    description:
      'Second-skin fine-ribbed turtleneck knitted in breathable ivory cotton-cashmere yarn for sleek monochrome layering.',
    categorySlug: 'women',
    subcategorySlug: 'tops',
    basePrice: 319000,
    images: [
      {
        fileName: 'prod-ivory-ribbed-turtleneck.webp',
        filePath: 'catalog/prod-ivory-ribbed-turtleneck.webp',
        isPrimary: true,
      },
    ],
    variants: [
      { sku: 'VST-IRT-IVR-S', size: 'S', color: 'Ivory', stockOnHand: 14 },
      { sku: 'VST-IRT-IVR-M', size: 'M', color: 'Ivory', stockOnHand: 18 },
      { sku: 'VST-IRT-IVR-L', size: 'L', color: 'Ivory', stockOnHand: 10 },
    ],
  },
  {
    name: 'Black Wool Mini Skirt',
    slug: 'black-wool-mini-skirt',
    description:
      'Clean high-waisted A-line mini skirt cut in smooth matte black wool-blend suiting with invisible side zip.',
    categorySlug: 'women',
    subcategorySlug: 'bottoms',
    basePrice: 349000,
    images: [
      {
        fileName: 'prod-black-wool-mini-skirt.webp',
        filePath: 'catalog/prod-black-wool-mini-skirt.webp',
        isPrimary: true,
      },
    ],
    variants: [
      { sku: 'VST-BMS-BLK-XS', size: 'XS', color: 'Black', stockOnHand: 8 },
      { sku: 'VST-BMS-BLK-S', size: 'S', color: 'Black', stockOnHand: 14 },
      { sku: 'VST-BMS-BLK-M', size: 'M', color: 'Black', stockOnHand: 11 },
    ],
  },
  {
    name: 'Quilted Chain Shoulder Bag',
    slug: 'quilted-chain-shoulder-bag',
    description:
      'Compact quilted matte black lambskin flap shoulder bag finished with interwoven antique gold chain strap.',
    categorySlug: 'women',
    subcategorySlug: 'accessories',
    basePrice: 529000,
    images: [
      {
        fileName: 'prod-quilted-chain-shoulder-bag.webp',
        filePath: 'catalog/prod-quilted-chain-shoulder-bag.webp',
        isPrimary: true,
      },
    ],
    variants: [
      { sku: 'VST-QCB-BLK-OS', size: 'One Size', color: 'Black', stockOnHand: 11 },
    ],
  },
  {
    name: 'Pointed Knee-High Leather Boot',
    slug: 'pointed-knee-high-boot',
    description:
      'Sleek glossy black calfskin knee-high boot sculpted with a sharp pointed toe and slender evening heel.',
    categorySlug: 'women',
    subcategorySlug: 'shoes',
    basePrice: 899000,
    images: [
      {
        fileName: 'prod-pointed-knee-high-boot.webp',
        filePath: 'catalog/prod-pointed-knee-high-boot.webp',
        isPrimary: true,
      },
    ],
    variants: [
      { sku: 'VST-PKB-BLK-37', size: 'EU 37', color: 'Black', stockOnHand: 6 },
      { sku: 'VST-PKB-BLK-38', size: 'EU 38', color: 'Black', stockOnHand: 9 },
      { sku: 'VST-PKB-BLK-39', size: 'EU 39', color: 'Black', stockOnHand: 8 },
    ],
  },
  // --- New Collection Banner Slide 1 (Women) Extracted Items ---
  {
    name: 'Asymmetric Tie-Waist Top',
    slug: 'asymmetric-tie-waist-top',
    description:
      'Fitted matte black boat-neck short-sleeve top sculpted with an elongated side-knot draped asymmetric hem.',
    categorySlug: 'women',
    subcategorySlug: 'tops',
    basePrice: 349000,
    images: [
      {
        fileName: 'prod-asymmetric-tie-waist-top.webp',
        filePath: 'catalog/prod-asymmetric-tie-waist-top.webp',
        isPrimary: true,
      },
    ],
    variants: [
      { sku: 'VST-ATW-BLK-S', size: 'S', color: 'Black', stockOnHand: 13 },
      { sku: 'VST-ATW-BLK-M', size: 'M', color: 'Black', stockOnHand: 15 },
      { sku: 'VST-ATW-BLK-L', size: 'L', color: 'Black', stockOnHand: 8 },
    ],
  },
  {
    name: 'Cream Embellished Wide Trouser',
    slug: 'cream-embellished-wide-trouser',
    description:
      'High-waisted wide-leg cotton-twill trouser in warm cream accented with tonal shimmer side-panel detailing.',
    categorySlug: 'women',
    subcategorySlug: 'bottoms',
    basePrice: 549000,
    images: [
      {
        fileName: 'prod-cream-embellished-wide-trouser.webp',
        filePath: 'catalog/prod-cream-embellished-wide-trouser.webp',
        isPrimary: true,
      },
    ],
    variants: [
      { sku: 'VST-CEW-CRM-XS', size: 'XS', color: 'Cream', stockOnHand: 7 },
      { sku: 'VST-CEW-CRM-S', size: 'S', color: 'Cream', stockOnHand: 12 },
      { sku: 'VST-CEW-CRM-M', size: 'M', color: 'Cream', stockOnHand: 10 },
    ],
  },
  {
    name: 'Monogram Leather Shopper Tote',
    slug: 'monogram-leather-shopper-tote',
    description:
      'Structured espresso brown patterned leather carryall finished with natural tan shoulder straps and detachable bag charm.',
    categorySlug: 'women',
    subcategorySlug: 'accessories',
    basePrice: 599000,
    images: [
      {
        fileName: 'prod-monogram-leather-shopper-tote.webp',
        filePath: 'catalog/prod-monogram-leather-shopper-tote.webp',
        isPrimary: true,
      },
    ],
    variants: [
      { sku: 'VST-MLT-ESP-OS', size: 'One Size', color: 'Espresso', stockOnHand: 9 },
    ],
  },
  {
    name: 'Ivory Cross-Strap Sandal',
    slug: 'ivory-cross-strap-sandal',
    description:
      'Minimalist flat open-toe slide sandal crafted in supple ivory nappa leather with crossover straps and cushioned footbed.',
    categorySlug: 'women',
    subcategorySlug: 'shoes',
    basePrice: 449000,
    images: [
      {
        fileName: 'prod-ivory-cross-strap-sandal.webp',
        filePath: 'catalog/prod-ivory-cross-strap-sandal.webp',
        isPrimary: true,
      },
    ],
    variants: [
      { sku: 'VST-ICS-IVR-37', size: 'EU 37', color: 'Ivory', stockOnHand: 10 },
      { sku: 'VST-ICS-IVR-38', size: 'EU 38', color: 'Ivory', stockOnHand: 12 },
      { sku: 'VST-ICS-IVR-39', size: 'EU 39', color: 'Ivory', stockOnHand: 8 },
    ],
  },
  // --- New Collection Banner Slide 2 (Men) Extracted Items ---
  {
    name: 'Washed Charcoal Zip Blouson',
    slug: 'washed-charcoal-zip-blouson',
    description:
      'Garment-washed dark charcoal heavy cotton twill zip jacket featuring structured spread collar, chest yoke, and ribbed cuffs.',
    categorySlug: 'men',
    subcategorySlug: 'tops',
    basePrice: 649000,
    images: [
      {
        fileName: 'prod-washed-charcoal-zip-blouson.webp',
        filePath: 'catalog/prod-washed-charcoal-zip-blouson.webp',
        isPrimary: true,
      },
    ],
    variants: [
      { sku: 'VST-WCB-CHR-S', size: 'S', color: 'Charcoal', stockOnHand: 9 },
      { sku: 'VST-WCB-CHR-M', size: 'M', color: 'Charcoal', stockOnHand: 14 },
      { sku: 'VST-WCB-CHR-L', size: 'L', color: 'Charcoal', stockOnHand: 11 },
    ],
  },
  {
    name: 'Relaxed Black Wide Trouser',
    slug: 'relaxed-black-wide-trouser',
    description:
      'Full-length straight wide-leg cotton-twill trouser in deep matte black cut with a crisp mid-rise waist and effortless drape.',
    categorySlug: 'men',
    subcategorySlug: 'bottoms',
    basePrice: 469000,
    images: [
      {
        fileName: 'prod-relaxed-black-wide-trouser.webp',
        filePath: 'catalog/prod-relaxed-black-wide-trouser.webp',
        isPrimary: true,
      },
    ],
    variants: [
      { sku: 'VST-RBT-BLK-S', size: 'S', color: 'Black', stockOnHand: 11 },
      { sku: 'VST-RBT-BLK-M', size: 'M', color: 'Black', stockOnHand: 16 },
      { sku: 'VST-RBT-BLK-L', size: 'L', color: 'Black', stockOnHand: 12 },
    ],
  },
  {
    name: 'Matte Black Crossbody Sling',
    slug: 'matte-black-crossbody-sling',
    description:
      'Everyday minimalist messenger sling constructed in water-repellent matte black nylon with wide adjustable shoulder strap.',
    categorySlug: 'men',
    subcategorySlug: 'accessories',
    basePrice: 349000,
    images: [
      {
        fileName: 'prod-matte-black-crossbody-sling.webp',
        filePath: 'catalog/prod-matte-black-crossbody-sling.webp',
        isPrimary: true,
      },
    ],
    variants: [
      { sku: 'VST-MBS-BLK-OS', size: 'One Size', color: 'Black', stockOnHand: 15 },
    ],
  },
  {
    name: 'Chunky Black Leather Derby',
    slug: 'chunky-black-leather-derby',
    description:
      'Round-toe lace-up derby crafted in smooth matte black calfskin mounted on a grounded lightweight lug rubber sole.',
    categorySlug: 'men',
    subcategorySlug: 'shoes',
    basePrice: 749000,
    images: [
      {
        fileName: 'prod-chunky-black-leather-derby.webp',
        filePath: 'catalog/prod-chunky-black-leather-derby.webp',
        isPrimary: true,
      },
    ],
    variants: [
      { sku: 'VST-CBD-BLK-41', size: 'EU 41', color: 'Black', stockOnHand: 8 },
      { sku: 'VST-CBD-BLK-42', size: 'EU 42', color: 'Black', stockOnHand: 12 },
      { sku: 'VST-CBD-BLK-43', size: 'EU 43', color: 'Black', stockOnHand: 9 },
    ],
  },
  // --- New Collection Banner Slide 3 (Women) Extracted Items ---
  {
    name: 'Off-Shoulder Cream Knit Top',
    slug: 'off-shoulder-cream-knit-top',
    description:
      'Soft cropped cream fine-gauge sweater designed with off-shoulder sleeves, delicate raw-edge knit trim, and ribbed cuffs.',
    categorySlug: 'women',
    subcategorySlug: 'tops',
    basePrice: 369000,
    images: [
      {
        fileName: 'prod-off-shoulder-cream-knit-top.webp',
        filePath: 'catalog/prod-off-shoulder-cream-knit-top.webp',
        isPrimary: true,
      },
    ],
    variants: [
      { sku: 'VST-OCK-CRM-S', size: 'S', color: 'Cream', stockOnHand: 13 },
      { sku: 'VST-OCK-CRM-M', size: 'M', color: 'Cream', stockOnHand: 14 },
    ],
  },
  {
    name: 'Pleated Cream Knit Mini Skirt',
    slug: 'pleated-cream-knit-mini-skirt',
    description:
      'High-waisted fine-ribbed cream knit pleated mini skirt shaped for an airy flared drape and matching tonal knit texture.',
    categorySlug: 'women',
    subcategorySlug: 'bottoms',
    basePrice: 329000,
    images: [
      {
        fileName: 'prod-pleated-cream-knit-mini-skirt.webp',
        filePath: 'catalog/prod-pleated-cream-knit-mini-skirt.webp',
        isPrimary: true,
      },
    ],
    variants: [
      { sku: 'VST-PCK-CRM-XS', size: 'XS', color: 'Cream', stockOnHand: 9 },
      { sku: 'VST-PCK-CRM-S', size: 'S', color: 'Cream', stockOnHand: 14 },
      { sku: 'VST-PCK-CRM-M', size: 'M', color: 'Cream', stockOnHand: 10 },
    ],
  },
  {
    name: 'Cream Mini Shoulder Bag',
    slug: 'cream-mini-shoulder-bag',
    description:
      'Compact curved shoulder bag in smooth warm cream calfskin finished with subtle brushed gold buckle hardware.',
    categorySlug: 'women',
    subcategorySlug: 'accessories',
    basePrice: 399000,
    images: [
      {
        fileName: 'prod-cream-mini-shoulder-bag.webp',
        filePath: 'catalog/prod-cream-mini-shoulder-bag.webp',
        isPrimary: true,
      },
    ],
    variants: [
      { sku: 'VST-CMB-CRM-OS', size: 'One Size', color: 'Cream', stockOnHand: 12 },
    ],
  },
  {
    name: 'Cream Low-Top Court Sneaker',
    slug: 'cream-low-top-court-sneaker',
    description:
      'Tonal off-white leather low-top court sneaker styled with ribbed cream knit leg warmers and cushioned everyday sole.',
    categorySlug: 'women',
    subcategorySlug: 'shoes',
    basePrice: 599000,
    images: [
      {
        fileName: 'prod-cream-low-top-court-sneaker.webp',
        filePath: 'catalog/prod-cream-low-top-court-sneaker.webp',
        isPrimary: true,
      },
    ],
    variants: [
      { sku: 'VST-CLS-CRM-37', size: 'EU 37', color: 'Cream', stockOnHand: 10 },
      { sku: 'VST-CLS-CRM-38', size: 'EU 38', color: 'Cream', stockOnHand: 13 },
      { sku: 'VST-CLS-CRM-39', size: 'EU 39', color: 'Cream', stockOnHand: 8 },
    ],
  },
  // --- New Collection Banner Slide 4 (Men) Extracted Items ---
  {
    name: 'Navy Half-Zip Knit Polo',
    slug: 'navy-half-zip-knit-polo',
    description:
      'Midnight navy combed cotton quarter-zip polo knit sweater finished with crisp fold-down collar and structured ribbed cuffs.',
    categorySlug: 'men',
    subcategorySlug: 'tops',
    basePrice: 469000,
    images: [
      {
        fileName: 'prod-navy-half-zip-knit-polo.webp',
        filePath: 'catalog/prod-navy-half-zip-knit-polo.webp',
        isPrimary: true,
      },
    ],
    variants: [
      { sku: 'VST-NHZ-NVY-S', size: 'S', color: 'Navy', stockOnHand: 11 },
      { sku: 'VST-NHZ-NVY-M', size: 'M', color: 'Navy', stockOnHand: 16 },
      { sku: 'VST-NHZ-NVY-L', size: 'L', color: 'Navy', stockOnHand: 12 },
    ],
  },
  {
    name: 'Double-Pleated Black Trouser',
    slug: 'double-pleated-black-trouser',
    description:
      'Relaxed wide-leg tailored black twill trouser detailed with deep front double pleats and crisp pressed center creases.',
    categorySlug: 'men',
    subcategorySlug: 'bottoms',
    basePrice: 499000,
    images: [
      {
        fileName: 'prod-double-pleated-black-trouser.webp',
        filePath: 'catalog/prod-double-pleated-black-trouser.webp',
        isPrimary: true,
      },
    ],
    variants: [
      { sku: 'VST-DPT-BLK-S', size: 'S', color: 'Black', stockOnHand: 10 },
      { sku: 'VST-DPT-BLK-M', size: 'M', color: 'Black', stockOnHand: 15 },
      { sku: 'VST-DPT-BLK-L', size: 'L', color: 'Black', stockOnHand: 11 },
    ],
  },
  {
    name: 'Steel Chrono Dress Watch',
    slug: 'steel-chrono-dress-watch',
    description:
      'Brushed stainless steel dress chronograph wristwatch with matte slate dial, sapphire crystal, and linked steel bracelet.',
    categorySlug: 'men',
    subcategorySlug: 'accessories',
    basePrice: 699000,
    images: [
      {
        fileName: 'prod-steel-chrono-dress-watch.webp',
        filePath: 'catalog/prod-steel-chrono-dress-watch.webp',
        isPrimary: true,
      },
    ],
    variants: [
      { sku: 'VST-SCW-SLV-OS', size: 'One Size', color: 'Silver', stockOnHand: 9 },
    ],
  },
  {
    name: 'Crisp White Leather Sneaker',
    slug: 'crisp-white-leather-sneaker',
    description:
      'Minimalist pure white full-grain calfskin low-top court sneaker built on a clean tonal stitched rubber cupsole.',
    categorySlug: 'men',
    subcategorySlug: 'shoes',
    basePrice: 649000,
    images: [
      {
        fileName: 'prod-crisp-white-leather-sneaker.webp',
        filePath: 'catalog/prod-crisp-white-leather-sneaker.webp',
        isPrimary: true,
      },
    ],
    variants: [
      { sku: 'VST-CWS-WHT-41', size: 'EU 41', color: 'White', stockOnHand: 10 },
      { sku: 'VST-CWS-WHT-42', size: 'EU 42', color: 'White', stockOnHand: 14 },
      { sku: 'VST-CWS-WHT-43', size: 'EU 43', color: 'White', stockOnHand: 10 },
    ],
  },
  // --- Curated Bottoms Hanging Rail Editorial Additions ---
  {
    name: 'Black Tailored Trouser',
    slug: 'black-tailored-trouser',
    description:
      'High-waisted wide-leg trouser tailored in fluid matte black tropical wool with pressed center creases.',
    categorySlug: 'women',
    subcategorySlug: 'bottoms',
    basePrice: 599000,
    images: [
      {
        fileName: 'prod-black-tailored-trouser.webp',
        filePath: 'catalog/prod-black-tailored-trouser.webp',
        isPrimary: true,
      },
    ],
    variants: [
      { sku: 'VST-BTT-BLK-XS', size: 'XS', color: 'Black', stockOnHand: 8 },
      { sku: 'VST-BTT-BLK-S', size: 'S', color: 'Black', stockOnHand: 13 },
      { sku: 'VST-BTT-BLK-M', size: 'M', color: 'Black', stockOnHand: 11 },
    ],
  },
  {
    name: 'Beige Linen Trouser',
    slug: 'beige-linen-trouser',
    description:
      'Double-pleated tailored trouser woven from breathable Belgian flax linen in warm sand-beige with extended waist tab.',
    categorySlug: 'men',
    subcategorySlug: 'bottoms',
    basePrice: 529000,
    images: [
      {
        fileName: 'prod-beige-linen-trouser.webp',
        filePath: 'catalog/prod-beige-linen-trouser.webp',
        isPrimary: true,
      },
    ],
    variants: [
      { sku: 'VST-BLT-BEG-S', size: 'S', color: 'Beige', stockOnHand: 10 },
      { sku: 'VST-BLT-BEG-M', size: 'M', color: 'Beige', stockOnHand: 15 },
      { sku: 'VST-BLT-BEG-L', size: 'L', color: 'Beige', stockOnHand: 9 },
    ],
  },
  {
    name: 'Ivory Midi Skirt',
    slug: 'ivory-midi-skirt',
    description:
      'Fluid bias-cut A-line midi skirt in matte ivory crepe with soft architectural movement and concealed zip closure.',
    categorySlug: 'women',
    subcategorySlug: 'bottoms',
    basePrice: 549000,
    images: [
      {
        fileName: 'prod-ivory-midi-skirt.webp',
        filePath: 'catalog/prod-ivory-midi-skirt.webp',
        isPrimary: true,
      },
    ],
    variants: [
      { sku: 'VST-IMS-IVR-XS', size: 'XS', color: 'Ivory', stockOnHand: 8 },
      { sku: 'VST-IMS-IVR-S', size: 'S', color: 'Ivory', stockOnHand: 14 },
      { sku: 'VST-IMS-IVR-M', size: 'M', color: 'Ivory', stockOnHand: 11 },
    ],
  },
  {
    name: 'Navy Selvedge Denim',
    slug: 'navy-selvedge-denim',
    description:
      'Straight-leg 14oz raw indigo-navy Japanese selvedge denim cut with clean tonal stitching and classic five-pocket build.',
    categorySlug: 'men',
    subcategorySlug: 'bottoms',
    basePrice: 549000,
    images: [
      {
        fileName: 'prod-navy-selvedge-denim.webp',
        filePath: 'catalog/prod-navy-selvedge-denim.webp',
        isPrimary: true,
      },
    ],
    variants: [
      { sku: 'VST-NSD-NVY-S', size: 'S', color: 'Navy', stockOnHand: 10 },
      { sku: 'VST-NSD-NVY-M', size: 'M', color: 'Navy', stockOnHand: 16 },
      { sku: 'VST-NSD-NVY-L', size: 'L', color: 'Navy', stockOnHand: 12 },
    ],
  },
  {
    name: 'Grey Wool Flannel Trouser',
    slug: 'grey-wool-flannel-trouser',
    description:
      'Tailored mid-rise heather grey virgin wool flannel trouser finished with crisp turn-up cuffs and extended waist tab.',
    categorySlug: 'women',
    subcategorySlug: 'bottoms',
    basePrice: 649000,
    images: [
      {
        fileName: 'prod-grey-wool-flannel-trouser.webp',
        filePath: 'catalog/prod-grey-wool-flannel-trouser.webp',
        isPrimary: true,
      },
    ],
    variants: [
      { sku: 'VST-GWF-GRY-XS', size: 'XS', color: 'Grey', stockOnHand: 7 },
      { sku: 'VST-GWF-GRY-S', size: 'S', color: 'Grey', stockOnHand: 12 },
      { sku: 'VST-GWF-GRY-M', size: 'M', color: 'Grey', stockOnHand: 10 },
    ],
  },
  {
    name: 'Espresso Cotton Chino',
    slug: 'espresso-cotton-chino',
    description:
      'Relaxed tapered trouser crafted in brushed espresso brown Japanese cotton twill with clean slash side pockets.',
    categorySlug: 'men',
    subcategorySlug: 'bottoms',
    basePrice: 449000,
    images: [
      {
        fileName: 'prod-espresso-cotton-chino.webp',
        filePath: 'catalog/prod-espresso-cotton-chino.webp',
        isPrimary: true,
      },
    ],
    variants: [
      { sku: 'VST-ECC-ESP-S', size: 'S', color: 'Espresso', stockOnHand: 11 },
      { sku: 'VST-ECC-ESP-M', size: 'M', color: 'Espresso', stockOnHand: 15 },
      { sku: 'VST-ECC-ESP-L', size: 'L', color: 'Espresso', stockOnHand: 10 },
    ],
  },
  // --- Curated Accessories Display Cabinet Additions (Mannequin Head/Neck + Direct Studio Display) ---
  {
    name: 'Acetate Frames',
    slug: 'acetate-frames',
    description:
      'Architectural rectangular sunglasses milled from matte black Italian Mazzucchelli acetate with UV400 tinted lenses.',
    categorySlug: 'men',
    subcategorySlug: 'accessories',
    basePrice: 349000,
    images: [
      {
        fileName: 'prod-acetate-frames.webp',
        filePath: 'catalog/prod-acetate-frames.webp',
        isPrimary: true,
      },
    ],
    variants: [
      { sku: 'VST-ACF-BLK-OS', size: 'One Size', color: 'Black', stockOnHand: 14 },
    ],
  },
  {
    name: 'Sand Wool Cap',
    slug: 'sand-wool-cap',
    description:
      'Structured six-panel baseball cap crafted in brushed warm sand wool blend with tonal stitched visor.',
    categorySlug: 'men',
    subcategorySlug: 'accessories',
    basePrice: 229000,
    images: [
      {
        fileName: 'prod-sand-wool-cap.webp',
        filePath: 'catalog/prod-sand-wool-cap.webp',
        isPrimary: true,
      },
    ],
    variants: [
      { sku: 'VST-SWC-SND-OS', size: 'One Size', color: 'Sand', stockOnHand: 16 },
    ],
  },
  {
    name: 'Espresso Beanie',
    slug: 'espresso-beanie',
    description:
      'Fine-ribbed turn-up cuff beanie knitted in soft espresso brown cashmere-merino yarn for clean winter layering.',
    categorySlug: 'men',
    subcategorySlug: 'accessories',
    basePrice: 199000,
    images: [
      {
        fileName: 'prod-espresso-beanie.webp',
        filePath: 'catalog/prod-espresso-beanie.webp',
        isPrimary: true,
      },
    ],
    variants: [
      { sku: 'VST-EBN-ESP-OS', size: 'One Size', color: 'Espresso', stockOnHand: 18 },
    ],
  },
  {
    name: 'Optical & Scarf',
    slug: 'optical-and-scarf',
    description:
      'Slim dark-tortoise optical frames curated together with a hand-rolled midnight navy printed silk neckerchief.',
    categorySlug: 'women',
    subcategorySlug: 'accessories',
    basePrice: 449000,
    images: [
      {
        fileName: 'prod-optical-and-scarf.webp',
        filePath: 'catalog/prod-optical-and-scarf.webp',
        isPrimary: true,
      },
    ],
    variants: [
      { sku: 'VST-OAS-NVY-OS', size: 'One Size', color: 'Navy', stockOnHand: 11 },
    ],
  },
  {
    name: 'Tortoise Aviators',
    slug: 'tortoise-aviators',
    description:
      'Sculpted warm amber tortoise-shell aviator sunglasses fitted with gradient smoked mineral lenses.',
    categorySlug: 'women',
    subcategorySlug: 'accessories',
    basePrice: 389000,
    images: [
      {
        fileName: 'prod-tortoise-aviators.webp',
        filePath: 'catalog/prod-tortoise-aviators.webp',
        isPrimary: true,
      },
    ],
    variants: [
      { sku: 'VST-TAV-TRT-OS', size: 'One Size', color: 'Tortoise', stockOnHand: 13 },
    ],
  },
  {
    name: 'Navy Twill Hat',
    slug: 'navy-twill-hat',
    description:
      'Minimalist structured bucket hat tailored in water-repellent midnight navy Japanese cotton twill.',
    categorySlug: 'men',
    subcategorySlug: 'accessories',
    basePrice: 249000,
    images: [
      {
        fileName: 'prod-navy-twill-hat.webp',
        filePath: 'catalog/prod-navy-twill-hat.webp',
        isPrimary: true,
      },
    ],
    variants: [
      { sku: 'VST-NTH-NVY-OS', size: 'One Size', color: 'Navy', stockOnHand: 15 },
    ],
  },
  {
    name: 'Black Wool Beret',
    slug: 'black-wool-beret',
    description:
      'Classic Parisian silhouette beret felted from 100% Australian merino wool in deep matte black.',
    categorySlug: 'women',
    subcategorySlug: 'accessories',
    basePrice: 209000,
    images: [
      {
        fileName: 'prod-black-wool-beret.webp',
        filePath: 'catalog/prod-black-wool-beret.webp',
        isPrimary: true,
      },
    ],
    variants: [
      { sku: 'VST-BWB-BLK-OS', size: 'One Size', color: 'Black', stockOnHand: 14 },
    ],
  },
  {
    name: 'Ivory Studio Cap',
    slug: 'ivory-studio-cap',
    description:
      'Unstructured tonal ivory cotton twill studio cap featuring curved brim and brushed metal rear buckle.',
    categorySlug: 'women',
    subcategorySlug: 'accessories',
    basePrice: 219000,
    images: [
      {
        fileName: 'prod-ivory-studio-cap.webp',
        filePath: 'catalog/prod-ivory-studio-cap.webp',
        isPrimary: true,
      },
    ],
    variants: [
      { sku: 'VST-ISC-IVR-OS', size: 'One Size', color: 'Ivory', stockOnHand: 16 },
    ],
  },
  {
    name: 'Atelier Steel Watch',
    slug: 'atelier-steel-watch',
    description:
      'Brushed 316L stainless steel minimalist dress watch with crisp silver sunburst dial and sapphire glass.',
    categorySlug: 'men',
    subcategorySlug: 'accessories',
    basePrice: 849000,
    images: [
      {
        fileName: 'prod-atelier-steel-watch.webp',
        filePath: 'catalog/prod-atelier-steel-watch.webp',
        isPrimary: true,
      },
    ],
    variants: [
      { sku: 'VST-ASW-SLV-OS', size: 'One Size', color: 'Silver', stockOnHand: 9 },
    ],
  },
  {
    name: 'Espresso Timepiece',
    slug: 'espresso-timepiece',
    description:
      'Warm brushed gold bezel timepiece with ivory minimalist dial paired with hand-stitched espresso calfskin strap.',
    categorySlug: 'women',
    subcategorySlug: 'accessories',
    basePrice: 879000,
    images: [
      {
        fileName: 'prod-espresso-timepiece.webp',
        filePath: 'catalog/prod-espresso-timepiece.webp',
        isPrimary: true,
      },
    ],
    variants: [
      { sku: 'VST-ETP-ESP-OS', size: 'One Size', color: 'Espresso', stockOnHand: 8 },
    ],
  },
  {
    name: 'Noir Ceramic Watch',
    slug: 'noir-ceramic-watch',
    description:
      'Stealth monochrome timepiece sculpted in scratch-resistant matte black ceramic with tonal hands and matte strap.',
    categorySlug: 'men',
    subcategorySlug: 'accessories',
    basePrice: 899000,
    images: [
      {
        fileName: 'prod-noir-ceramic-watch.webp',
        filePath: 'catalog/prod-noir-ceramic-watch.webp',
        isPrimary: true,
      },
    ],
    variants: [
      { sku: 'VST-NCW-BLK-OS', size: 'One Size', color: 'Black', stockOnHand: 7 },
    ],
  },
  {
    name: 'Champagne Mesh Watch',
    slug: 'champagne-mesh-watch',
    description:
      'Ultra-slim dress watch pairing a warm champagne sunburst dial with a fine woven silver Milanese steel mesh band.',
    categorySlug: 'women',
    subcategorySlug: 'accessories',
    basePrice: 799000,
    images: [
      {
        fileName: 'prod-champagne-mesh-watch.webp',
        filePath: 'catalog/prod-champagne-mesh-watch.webp',
        isPrimary: true,
      },
    ],
    variants: [
      { sku: 'VST-CMW-SLV-OS', size: 'One Size', color: 'Silver', stockOnHand: 10 },
    ],
  },
  {
    name: 'Olive Leather Tote',
    slug: 'olive-leather-tote',
    description:
      'Architectural structured tote crafted in supple muted olive-green pebbled calfskin with dual rolled handles.',
    categorySlug: 'women',
    subcategorySlug: 'accessories',
    basePrice: 649000,
    images: [
      {
        fileName: 'prod-olive-leather-tote.webp',
        filePath: 'catalog/prod-olive-leather-tote.webp',
        isPrimary: true,
      },
    ],
    variants: [
      { sku: 'VST-OLT-OLV-OS', size: 'One Size', color: 'Olive', stockOnHand: 11 },
    ],
  },
  {
    name: 'Navy Crossbody Bag',
    slug: 'navy-crossbody-bag',
    description:
      'Compact vertical flap crossbody bag cut from smooth midnight navy calfskin leather with brushed silver clasp.',
    categorySlug: 'men',
    subcategorySlug: 'accessories',
    basePrice: 549000,
    images: [
      {
        fileName: 'prod-navy-crossbody-bag.webp',
        filePath: 'catalog/prod-navy-crossbody-bag.webp',
        isPrimary: true,
      },
    ],
    variants: [
      { sku: 'VST-NCB-NVY-OS', size: 'One Size', color: 'Navy', stockOnHand: 12 },
    ],
  },
  {
    name: 'Sand Canvas Weekender',
    slug: 'sand-canvas-weekender',
    description:
      'Overnight travel duffel constructed from heavyweight warm sand cotton canvas reinforced with espresso leather handles and base.',
    categorySlug: 'men',
    subcategorySlug: 'accessories',
    basePrice: 749000,
    images: [
      {
        fileName: 'prod-sand-canvas-weekender.webp',
        filePath: 'catalog/prod-sand-canvas-weekender.webp',
        isPrimary: true,
      },
    ],
    variants: [
      { sku: 'VST-SCW-SND-OS', size: 'One Size', color: 'Sand', stockOnHand: 8 },
    ],
  },
  // --- Extracted Pieces from the 4 Primary Try-the-Look & Popular Outfits Models ---
  {
    name: 'Heather Off-Shoulder Knit',
    slug: 'heather-off-shoulder-knit',
    description:
      'Oversized chunky-ribbed heather grey sweater with an asymmetric off-shoulder neckline and relaxed folded cuffs.',
    categorySlug: 'women',
    subcategorySlug: 'tops',
    basePrice: 429000,
    images: [
      {
        fileName: 'prod-heather-off-shoulder-knit.webp',
        filePath: 'catalog/prod-heather-off-shoulder-knit.webp',
        isPrimary: true,
      },
    ],
    variants: [
      { sku: 'VST-HOK-GRY-S', size: 'S', color: 'Heather Grey', stockOnHand: 12 },
      { sku: 'VST-HOK-GRY-M', size: 'M', color: 'Heather Grey', stockOnHand: 14 },
      { sku: 'VST-HOK-GRY-L', size: 'L', color: 'Heather Grey', stockOnHand: 8 },
    ],
  },
  {
    name: 'Midnight Navy Oxford Shirt',
    slug: 'midnight-navy-oxford-shirt',
    description:
      'Crisp heavyweight cotton Oxford button-down in deep midnight navy with pearlescent white buttons, chest pocket, and rolled-sleeve styling.',
    categorySlug: 'men',
    subcategorySlug: 'tops',
    basePrice: 399000,
    images: [
      {
        fileName: 'prod-midnight-navy-oxford-shirt.webp',
        filePath: 'catalog/prod-midnight-navy-oxford-shirt.webp',
        isPrimary: true,
      },
    ],
    variants: [
      { sku: 'VST-MNO-NVY-S', size: 'S', color: 'Midnight Navy', stockOnHand: 10 },
      { sku: 'VST-MNO-NVY-M', size: 'M', color: 'Midnight Navy', stockOnHand: 16 },
      { sku: 'VST-MNO-NVY-L', size: 'L', color: 'Midnight Navy', stockOnHand: 12 },
    ],
  },
  {
    name: 'Sky Blue Poplin Knit Set',
    slug: 'sky-blue-poplin-knit-shirt',
    description:
      'Tailored sky-blue cotton poplin shirt paired with a soft draped cream merino knit knotted effortlessly over the shoulders.',
    categorySlug: 'women',
    subcategorySlug: 'tops',
    basePrice: 529000,
    images: [
      {
        fileName: 'prod-sky-blue-poplin-knit-shirt.webp',
        filePath: 'catalog/prod-sky-blue-poplin-knit-shirt.webp',
        isPrimary: true,
      },
    ],
    variants: [
      { sku: 'VST-SBP-SKY-S', size: 'S', color: 'Sky Blue', stockOnHand: 10 },
      { sku: 'VST-SBP-SKY-M', size: 'M', color: 'Sky Blue', stockOnHand: 14 },
      { sku: 'VST-SBP-SKY-L', size: 'L', color: 'Sky Blue', stockOnHand: 9 },
    ],
  },
  {
    name: 'Matte Black Harrington Jacket',
    slug: 'matte-black-harrington-jacket',
    description:
      'Structured matte-black cotton-twill Harrington zip blouson featuring a sharp spread collar, brushed silver front zipper, and zipped chest pocket.',
    categorySlug: 'men',
    subcategorySlug: 'tops',
    basePrice: 699000,
    images: [
      {
        fileName: 'prod-matte-black-harrington-jacket.webp',
        filePath: 'catalog/prod-matte-black-harrington-jacket.webp',
        isPrimary: true,
      },
    ],
    variants: [
      { sku: 'VST-MBH-BLK-M', size: 'M', color: 'Black', stockOnHand: 11 },
      { sku: 'VST-MBH-BLK-L', size: 'L', color: 'Black', stockOnHand: 14 },
      { sku: 'VST-MBH-BLK-XL', size: 'XL', color: 'Black', stockOnHand: 7 },
    ],
  },
  {
    name: 'Pleated Black Mini Skirt',
    slug: 'pleated-black-mini-skirt',
    description:
      'High-waisted matte-black box-pleated mini skirt tailored from structured suiting twill for crisp A-line movement.',
    categorySlug: 'women',
    subcategorySlug: 'bottoms',
    basePrice: 339000,
    images: [
      {
        fileName: 'prod-pleated-black-mini-skirt.webp',
        filePath: 'catalog/prod-pleated-black-mini-skirt.webp',
        isPrimary: true,
      },
    ],
    variants: [
      { sku: 'VST-PBM-BLK-S', size: 'S', color: 'Black', stockOnHand: 14 },
      { sku: 'VST-PBM-BLK-M', size: 'M', color: 'Black', stockOnHand: 16 },
      { sku: 'VST-PBM-BLK-L', size: 'L', color: 'Black', stockOnHand: 9 },
    ],
  },
  {
    name: 'Ivory Straight Chino Trouser',
    slug: 'ivory-straight-chino-trouser',
    description:
      'Clean straight-leg cotton twill chinos in warm ivory with a relaxed tailored rise and minimalist tonal stitching.',
    categorySlug: 'men',
    subcategorySlug: 'bottoms',
    basePrice: 429000,
    images: [
      {
        fileName: 'prod-ivory-straight-chino-trouser.webp',
        filePath: 'catalog/prod-ivory-straight-chino-trouser.webp',
        isPrimary: true,
      },
    ],
    variants: [
      { sku: 'VST-ISC-IVR-M', size: 'M', color: 'Ivory', stockOnHand: 13 },
      { sku: 'VST-ISC-IVR-L', size: 'L', color: 'Ivory', stockOnHand: 15 },
      { sku: 'VST-ISC-IVR-XL', size: 'XL', color: 'Ivory', stockOnHand: 8 },
    ],
  },
  {
    name: 'White Flared Wide Trouser',
    slug: 'white-flared-wide-trouser',
    description:
      'High-waisted crisp white tailored flared wide-leg trousers finished with elongated front seams and a slim cognac leather waist belt.',
    categorySlug: 'women',
    subcategorySlug: 'bottoms',
    basePrice: 529000,
    images: [
      {
        fileName: 'prod-white-flared-wide-trouser.webp',
        filePath: 'catalog/prod-white-flared-wide-trouser.webp',
        isPrimary: true,
      },
    ],
    variants: [
      { sku: 'VST-WFW-WHT-S', size: 'S', color: 'White', stockOnHand: 11 },
      { sku: 'VST-WFW-WHT-M', size: 'M', color: 'White', stockOnHand: 14 },
      { sku: 'VST-WFW-WHT-L', size: 'L', color: 'White', stockOnHand: 7 },
    ],
  },
  {
    name: 'Washed Charcoal Wide Denim',
    slug: 'washed-charcoal-wide-denim',
    description:
      'Relaxed wide-leg vintage-washed charcoal denim jeans cut from heavyweight 13oz cotton with subtle faded thigh whiskers.',
    categorySlug: 'men',
    subcategorySlug: 'bottoms',
    basePrice: 499000,
    images: [
      {
        fileName: 'prod-washed-charcoal-wide-denim.webp',
        filePath: 'catalog/prod-washed-charcoal-wide-denim.webp',
        isPrimary: true,
      },
    ],
    variants: [
      { sku: 'VST-WCW-CHR-M', size: 'M', color: 'Charcoal', stockOnHand: 12 },
      { sku: 'VST-WCW-CHR-L', size: 'L', color: 'Charcoal', stockOnHand: 16 },
      { sku: 'VST-WCW-CHR-XL', size: 'XL', color: 'Charcoal', stockOnHand: 9 },
    ],
  },
  {
    name: 'Round Wire Optical Frames',
    slug: 'round-wire-optical-frames',
    description:
      'Featherweight gunmetal titanium round wire-frame optical glasses fitted with clear anti-reflective lenses.',
    categorySlug: 'men',
    subcategorySlug: 'accessories',
    basePrice: 319000,
    images: [
      {
        fileName: 'prod-round-wire-optical-frames.webp',
        filePath: 'catalog/prod-round-wire-optical-frames.webp',
        isPrimary: true,
      },
    ],
    variants: [
      { sku: 'VST-RWO-GNM-OS', size: 'One Size', color: 'Gunmetal', stockOnHand: 14 },
    ],
  },
  {
    name: 'Mini Black Flap Crossbody',
    slug: 'mini-black-flap-crossbody',
    description:
      'Compact rounded smooth black calfskin saddle crossbody bag featuring a silver clasp closure and dark chain-and-leather strap.',
    categorySlug: 'women',
    subcategorySlug: 'accessories',
    basePrice: 449000,
    images: [
      {
        fileName: 'prod-mini-black-flap-crossbody.webp',
        filePath: 'catalog/prod-mini-black-flap-crossbody.webp',
        isPrimary: true,
      },
    ],
    variants: [
      { sku: 'VST-MBF-BLK-OS', size: 'One Size', color: 'Black', stockOnHand: 12 },
    ],
  },
  {
    name: 'Structured Black Mini Bag',
    slug: 'structured-black-top-handle-bag',
    description:
      'Architectural glossy black calfskin mini top-handle handbag finished with twin rolled handles and a sculptural silver turn-lock clasp.',
    categorySlug: 'women',
    subcategorySlug: 'accessories',
    basePrice: 629000,
    images: [
      {
        fileName: 'prod-structured-black-top-handle-bag.webp',
        filePath: 'catalog/prod-structured-black-top-handle-bag.webp',
        isPrimary: true,
      },
    ],
    variants: [
      { sku: 'VST-SBT-BLK-OS', size: 'One Size', color: 'Black', stockOnHand: 10 },
    ],
  },
  {
    name: 'Black Leather Keychain Belt',
    slug: 'black-leather-keychain-belt',
    description:
      'Full-grain matte black Italian leather dress belt with a brushed silver buckle and detachable leather keychain tag fob.',
    categorySlug: 'men',
    subcategorySlug: 'accessories',
    basePrice: 219000,
    images: [
      {
        fileName: 'prod-black-leather-keychain-belt.webp',
        filePath: 'catalog/prod-black-leather-keychain-belt.webp',
        isPrimary: true,
      },
    ],
    variants: [
      { sku: 'VST-BKB-BLK-M', size: 'M', color: 'Black', stockOnHand: 14 },
      { sku: 'VST-BKB-BLK-L', size: 'L', color: 'Black', stockOnHand: 12 },
    ],
  },
  {
    name: 'Chunky Lace-Up Platform Boot',
    slug: 'chunky-lace-up-platform-boot',
    description:
      'Matte black calfskin lace-up ankle platform boots grounded on a bold lugged rubber tread and architectural block heel.',
    categorySlug: 'women',
    subcategorySlug: 'shoes',
    basePrice: 849000,
    images: [
      {
        fileName: 'prod-chunky-lace-up-platform-boot.webp',
        filePath: 'catalog/prod-chunky-lace-up-platform-boot.webp',
        isPrimary: true,
      },
    ],
    variants: [
      { sku: 'VST-CLP-BLK-37', size: '37', color: 'Black', stockOnHand: 8 },
      { sku: 'VST-CLP-BLK-38', size: '38', color: 'Black', stockOnHand: 10 },
      { sku: 'VST-CLP-BLK-39', size: '39', color: 'Black', stockOnHand: 8 },
    ],
  },
  {
    name: 'Pointed Ivory Stiletto Pump',
    slug: 'pointed-ivory-stiletto-pump',
    description:
      'Sleek pointed-toe stiletto pump sculpted from crisp ivory calfskin leather with a slender balanced 85mm heel.',
    categorySlug: 'women',
    subcategorySlug: 'shoes',
    basePrice: 729000,
    images: [
      {
        fileName: 'prod-pointed-ivory-stiletto-pump.webp',
        filePath: 'catalog/prod-pointed-ivory-stiletto-pump.webp',
        isPrimary: true,
      },
    ],
    variants: [
      { sku: 'VST-PIS-IVR-37', size: '37', color: 'Ivory', stockOnHand: 9 },
      { sku: 'VST-PIS-IVR-38', size: '38', color: 'Ivory', stockOnHand: 11 },
      { sku: 'VST-PIS-IVR-39', size: '39', color: 'Ivory', stockOnHand: 7 },
    ],
  },
  // --- New Curated Try-the-Look Collection (6 New Models) ---
  {
    name: 'Ivory Long-Sleeve Henley',
    slug: 'ivory-long-sleeve-henley',
    description:
      'Relaxed soft-washed cotton jersey long-sleeve henley featuring a clean buttonless V-notch neckline and natural drape.',
    categorySlug: 'men',
    subcategorySlug: 'tops',
    basePrice: 349000,
    images: [
      {
        fileName: 'prod-ivory-long-sleeve-henley.webp',
        filePath: 'catalog/prod-ivory-long-sleeve-henley.webp',
        isPrimary: true,
      },
    ],
    variants: [
      { sku: 'VST-ILH-IVR-S', size: 'S', color: 'Ivory', stockOnHand: 10 },
      { sku: 'VST-ILH-IVR-M', size: 'M', color: 'Ivory', stockOnHand: 14 },
      { sku: 'VST-ILH-IVR-L', size: 'L', color: 'Ivory', stockOnHand: 12 },
      { sku: 'VST-ILH-IVR-XL', size: 'XL', color: 'Ivory', stockOnHand: 8 },
    ],
  },
  {
    name: 'White Ribbed Knit Polo',
    slug: 'white-ribbed-knit-polo',
    description:
      'Fine vertical-rib cotton-blend short-sleeve knit polo tailored with a crisp open resort collar and clean hem.',
    categorySlug: 'men',
    subcategorySlug: 'tops',
    basePrice: 389000,
    images: [
      {
        fileName: 'prod-white-ribbed-knit-polo.webp',
        filePath: 'catalog/prod-white-ribbed-knit-polo.webp',
        isPrimary: true,
      },
    ],
    variants: [
      { sku: 'VST-WRP-WHT-S', size: 'S', color: 'White', stockOnHand: 9 },
      { sku: 'VST-WRP-WHT-M', size: 'M', color: 'White', stockOnHand: 13 },
      { sku: 'VST-WRP-WHT-L', size: 'L', color: 'White', stockOnHand: 11 },
      { sku: 'VST-WRP-WHT-XL', size: 'XL', color: 'White', stockOnHand: 7 },
    ],
  },
  {
    name: 'Black Collared Zip Utility Jacket',
    slug: 'black-collared-zip-utility-jacket',
    description:
      'Oversized matte obsidian technical cotton-nylon blouson jacket with structured shirt collar, storm placket, and elasticated cuffs.',
    categorySlug: 'men',
    subcategorySlug: 'tops',
    basePrice: 729000,
    images: [
      {
        fileName: 'prod-black-collared-zip-utility-jacket.webp',
        filePath: 'catalog/prod-black-collared-zip-utility-jacket.webp',
        isPrimary: true,
      },
    ],
    variants: [
      { sku: 'VST-BCU-BLK-S', size: 'S', color: 'Obsidian Black', stockOnHand: 8 },
      { sku: 'VST-BCU-BLK-M', size: 'M', color: 'Obsidian Black', stockOnHand: 12 },
      { sku: 'VST-BCU-BLK-L', size: 'L', color: 'Obsidian Black', stockOnHand: 10 },
      { sku: 'VST-BCU-BLK-XL', size: 'XL', color: 'Obsidian Black', stockOnHand: 6 },
    ],
  },
  {
    name: 'Cropped Black Leather Moto Jacket',
    slug: 'cropped-black-leather-moto-jacket',
    description:
      'Supple matte-sheen black calfskin cropped jacket finished with a pointed shirt collar, silver front zip, and ribbed waist.',
    categorySlug: 'women',
    subcategorySlug: 'tops',
    basePrice: 889000,
    images: [
      {
        fileName: 'prod-cropped-black-leather-moto-jacket.webp',
        filePath: 'catalog/prod-cropped-black-leather-moto-jacket.webp',
        isPrimary: true,
      },
    ],
    variants: [
      { sku: 'VST-CBM-BLK-S', size: 'S', color: 'Black', stockOnHand: 9 },
      { sku: 'VST-CBM-BLK-M', size: 'M', color: 'Black', stockOnHand: 11 },
      { sku: 'VST-CBM-BLK-L', size: 'L', color: 'Black', stockOnHand: 7 },
    ],
  },
  {
    name: 'Midnight Navy Oversized Crewneck',
    slug: 'midnight-navy-oversized-crewneck',
    description:
      'Heavyweight brushed loopback cotton sweatshirt cut in a relaxed dropped-shoulder silhouette in deep midnight navy.',
    categorySlug: 'women',
    subcategorySlug: 'tops',
    basePrice: 429000,
    images: [
      {
        fileName: 'prod-midnight-navy-oversized-crewneck.webp',
        filePath: 'catalog/prod-midnight-navy-oversized-crewneck.webp',
        isPrimary: true,
      },
    ],
    variants: [
      { sku: 'VST-MNC-NVY-S', size: 'S', color: 'Midnight Navy', stockOnHand: 12 },
      { sku: 'VST-MNC-NVY-M', size: 'M', color: 'Midnight Navy', stockOnHand: 15 },
      { sku: 'VST-MNC-NVY-L', size: 'L', color: 'Midnight Navy', stockOnHand: 10 },
    ],
  },
  {
    name: 'Ivory Striped Zip Track Hoodie',
    slug: 'ivory-striped-zip-track-hoodie',
    description:
      'Cropped ivory-white cotton fleece zip hoodie accented with crisp twin black contrast stripes along both outer sleeves.',
    categorySlug: 'women',
    subcategorySlug: 'tops',
    basePrice: 499000,
    images: [
      {
        fileName: 'prod-ivory-striped-zip-track-hoodie.webp',
        filePath: 'catalog/prod-ivory-striped-zip-track-hoodie.webp',
        isPrimary: true,
      },
    ],
    variants: [
      { sku: 'VST-ISH-IVR-S', size: 'S', color: 'Ivory White', stockOnHand: 10 },
      { sku: 'VST-ISH-IVR-M', size: 'M', color: 'Ivory White', stockOnHand: 13 },
      { sku: 'VST-ISH-IVR-L', size: 'L', color: 'Ivory White', stockOnHand: 9 },
    ],
  },
  {
    name: 'Washed Black Baggy Denim',
    slug: 'washed-black-baggy-denim',
    description:
      'Heavyweight wide-leg baggy denim in subtle vintage-washed obsidian black with relaxed full-length stacking.',
    categorySlug: 'men',
    subcategorySlug: 'bottoms',
    basePrice: 599000,
    images: [
      {
        fileName: 'prod-washed-black-baggy-denim.webp',
        filePath: 'catalog/prod-washed-black-baggy-denim.webp',
        isPrimary: true,
      },
    ],
    variants: [
      { sku: 'VST-WBD-BLK-S', size: 'S', color: 'Washed Black', stockOnHand: 9 },
      { sku: 'VST-WBD-BLK-M', size: 'M', color: 'Washed Black', stockOnHand: 13 },
      { sku: 'VST-WBD-BLK-L', size: 'L', color: 'Washed Black', stockOnHand: 11 },
      { sku: 'VST-WBD-BLK-XL', size: 'XL', color: 'Washed Black', stockOnHand: 7 },
    ],
  },
  {
    name: 'Slim Tailored Black Slacks',
    slug: 'slim-tailored-black-slacks',
    description:
      'Clean-front slim tailored wool-blend dress trousers pressed with a sharp central crease and refined ankle taper.',
    categorySlug: 'men',
    subcategorySlug: 'bottoms',
    basePrice: 549000,
    images: [
      {
        fileName: 'prod-slim-tailored-black-slacks.webp',
        filePath: 'catalog/prod-slim-tailored-black-slacks.webp',
        isPrimary: true,
      },
    ],
    variants: [
      { sku: 'VST-SBS-BLK-S', size: 'S', color: 'Black', stockOnHand: 10 },
      { sku: 'VST-SBS-BLK-M', size: 'M', color: 'Black', stockOnHand: 14 },
      { sku: 'VST-SBS-BLK-L', size: 'L', color: 'Black', stockOnHand: 11 },
      { sku: 'VST-SBS-BLK-XL', size: 'XL', color: 'Black', stockOnHand: 8 },
    ],
  },
  {
    name: 'Light Heather Fleece Joggers',
    slug: 'light-heather-fleece-joggers',
    description:
      'Relaxed heavyweight cotton fleece joggers in soft light heather grey with tonal drawstring waist and cuffed ankles.',
    categorySlug: 'men',
    subcategorySlug: 'bottoms',
    basePrice: 429000,
    images: [
      {
        fileName: 'prod-light-heather-fleece-joggers.webp',
        filePath: 'catalog/prod-light-heather-fleece-joggers.webp',
        isPrimary: true,
      },
    ],
    variants: [
      { sku: 'VST-LFJ-GRY-S', size: 'S', color: 'Light Heather', stockOnHand: 11 },
      { sku: 'VST-LFJ-GRY-M', size: 'M', color: 'Light Heather', stockOnHand: 15 },
      { sku: 'VST-LFJ-GRY-L', size: 'L', color: 'Light Heather', stockOnHand: 12 },
      { sku: 'VST-LFJ-GRY-XL', size: 'XL', color: 'Light Heather', stockOnHand: 8 },
    ],
  },
  {
    name: 'Vintage Slate Wide Jeans',
    slug: 'vintage-slate-wide-jeans',
    description:
      'High-waisted wide-leg cotton denim finished in a stone-washed vintage slate blue with soft thigh fading.',
    categorySlug: 'women',
    subcategorySlug: 'bottoms',
    basePrice: 579000,
    images: [
      {
        fileName: 'prod-vintage-slate-wide-jeans.webp',
        filePath: 'catalog/prod-vintage-slate-wide-jeans.webp',
        isPrimary: true,
      },
    ],
    variants: [
      { sku: 'VST-VSW-SLT-S', size: 'S', color: 'Washed Slate', stockOnHand: 10 },
      { sku: 'VST-VSW-SLT-M', size: 'M', color: 'Washed Slate', stockOnHand: 13 },
      { sku: 'VST-VSW-SLT-L', size: 'L', color: 'Washed Slate', stockOnHand: 9 },
    ],
  },
  {
    name: 'Heather Grey Wide Sweatpants',
    slug: 'heather-grey-wide-sweatpants',
    description:
      'Drapey open-hem wide-leg sweatpants spun from plush heather grey cotton fleece with elasticated comfort waistband.',
    categorySlug: 'women',
    subcategorySlug: 'bottoms',
    basePrice: 449000,
    images: [
      {
        fileName: 'prod-heather-grey-wide-sweatpants.webp',
        filePath: 'catalog/prod-heather-grey-wide-sweatpants.webp',
        isPrimary: true,
      },
    ],
    variants: [
      { sku: 'VST-HGS-GRY-S', size: 'S', color: 'Heather Grey', stockOnHand: 12 },
      { sku: 'VST-HGS-GRY-M', size: 'M', color: 'Heather Grey', stockOnHand: 15 },
      { sku: 'VST-HGS-GRY-L', size: 'L', color: 'Heather Grey', stockOnHand: 10 },
    ],
  },
  {
    name: 'Charcoal Faded Ultra-Flare Jeans',
    slug: 'charcoal-faded-ultra-flare-jeans',
    description:
      'High-rise sweeping palazzo ultra-flare denim cut in faded washed charcoal for a bold elongated silhouette.',
    categorySlug: 'women',
    subcategorySlug: 'bottoms',
    basePrice: 599000,
    images: [
      {
        fileName: 'prod-charcoal-faded-ultra-flare-jeans.webp',
        filePath: 'catalog/prod-charcoal-faded-ultra-flare-jeans.webp',
        isPrimary: true,
      },
    ],
    variants: [
      { sku: 'VST-CFU-CHR-S', size: 'S', color: 'Washed Charcoal', stockOnHand: 9 },
      { sku: 'VST-CFU-CHR-M', size: 'M', color: 'Washed Charcoal', stockOnHand: 12 },
      { sku: 'VST-CFU-CHR-L', size: 'L', color: 'Washed Charcoal', stockOnHand: 8 },
    ],
  },
  {
    name: 'Obsidian Leather Penny Loafer',
    slug: 'obsidian-leather-penny-loafer',
    description:
      'Polished obsidian-black calfskin penny loafer set on a modern sculpted sole with hand-stitched apron detailing.',
    categorySlug: 'men',
    subcategorySlug: 'shoes',
    basePrice: 749000,
    images: [
      {
        fileName: 'prod-obsidian-leather-penny-loafer.webp',
        filePath: 'catalog/prod-obsidian-leather-penny-loafer.webp',
        isPrimary: true,
      },
    ],
    variants: [
      { sku: 'VST-OPL-BLK-40', size: '40', color: 'Obsidian Black', stockOnHand: 8 },
      { sku: 'VST-OPL-BLK-41', size: '41', color: 'Obsidian Black', stockOnHand: 10 },
      { sku: 'VST-OPL-BLK-42', size: '42', color: 'Obsidian Black', stockOnHand: 11 },
      { sku: 'VST-OPL-BLK-43', size: '43', color: 'Obsidian Black', stockOnHand: 7 },
    ],
  },
  {
    name: 'White Contrast-Sole Sneaker',
    slug: 'white-contrast-sole-sneaker',
    description:
      'Clean white smooth leather low-top court sneaker grounded by a crisp matte charcoal contrast outsole.',
    categorySlug: 'women',
    subcategorySlug: 'shoes',
    basePrice: 629000,
    images: [
      {
        fileName: 'prod-white-contrast-sole-sneaker.webp',
        filePath: 'catalog/prod-white-contrast-sole-sneaker.webp',
        isPrimary: true,
      },
    ],
    variants: [
      { sku: 'VST-WCS-WHT-37', size: '37', color: 'White', stockOnHand: 10 },
      { sku: 'VST-WCS-WHT-38', size: '38', color: 'White', stockOnHand: 12 },
      { sku: 'VST-WCS-WHT-39', size: '39', color: 'White', stockOnHand: 9 },
    ],
  },
  {
    name: 'Matte Black Square Glasses',
    slug: 'matte-black-square-glasses',
    description:
      'Lightweight matte-black square acetate optical frames crafted for clean everyday studio styling.',
    categorySlug: 'men',
    subcategorySlug: 'accessories',
    basePrice: 329000,
    images: [
      {
        fileName: 'prod-matte-black-square-glasses.webp',
        filePath: 'catalog/prod-matte-black-square-glasses.webp',
        isPrimary: true,
      },
    ],
    variants: [
      { sku: 'VST-MSG-BLK-OS', size: 'One Size', color: 'Matte Black', stockOnHand: 16 },
    ],
  },
  {
    name: 'Gloss Black Optical Glasses',
    slug: 'gloss-black-optical-glasses',
    description:
      'Bold oversized glossy-black thick-rim optical frames finished with subtle silver temple pins.',
    categorySlug: 'women',
    subcategorySlug: 'accessories',
    basePrice: 339000,
    images: [
      {
        fileName: 'prod-gloss-black-optical-glasses.webp',
        filePath: 'catalog/prod-gloss-black-optical-glasses.webp',
        isPrimary: true,
      },
    ],
    variants: [
      { sku: 'VST-GOG-BLK-OS', size: 'One Size', color: 'Gloss Black', stockOnHand: 15 },
    ],
  },
  {
    name: 'Black Nylon Messenger Sling',
    slug: 'black-nylon-messenger-sling',
    description:
      'Compact matte black technical nylon crossbody sling bag with front zip organizer and wide webbing strap.',
    categorySlug: 'men',
    subcategorySlug: 'accessories',
    basePrice: 429000,
    images: [
      {
        fileName: 'prod-black-nylon-messenger-sling.webp',
        filePath: 'catalog/prod-black-nylon-messenger-sling.webp',
        isPrimary: true,
      },
    ],
    variants: [
      { sku: 'VST-BNM-BLK-OS', size: 'One Size', color: 'Black', stockOnHand: 14 },
    ],
  },
  {
    name: 'Noir Leather Dress Watch',
    slug: 'noir-leather-dress-watch',
    description:
      'Minimalist 38mm brushed silver dress watch paired with a crisp white baton dial and smooth black calfskin strap.',
    categorySlug: 'men',
    subcategorySlug: 'accessories',
    basePrice: 499000,
    images: [
      {
        fileName: 'prod-noir-leather-dress-watch.webp',
        filePath: 'catalog/prod-noir-leather-dress-watch.webp',
        isPrimary: true,
      },
    ],
    variants: [
      { sku: 'VST-NLW-BLK-OS', size: 'One Size', color: 'Black', stockOnHand: 12 },
    ],
  },
  {
    name: 'Black Slouchy Leather Shoulder Bag',
    slug: 'black-slouchy-leather-shoulder-bag',
    description:
      'Soft pebbled black calfskin slouchy shoulder bag finished with polished silver ring hardware and top zip closure.',
    categorySlug: 'women',
    subcategorySlug: 'accessories',
    basePrice: 549000,
    images: [
      {
        fileName: 'prod-black-slouchy-leather-shoulder-bag.webp',
        filePath: 'catalog/prod-black-slouchy-leather-shoulder-bag.webp',
        isPrimary: true,
      },
    ],
    variants: [
      { sku: 'VST-BSB-BLK-OS', size: 'One Size', color: 'Black', stockOnHand: 11 },
    ],
  },
  {
    name: 'Silver Buckle Black Leather Belt',
    slug: 'silver-buckle-black-leather-belt',
    description:
      'Classic 28mm full-grain black calfskin waist belt anchored by a sleek brushed silver rectangular frame buckle.',
    categorySlug: 'women',
    subcategorySlug: 'accessories',
    basePrice: 269000,
    images: [
      {
        fileName: 'prod-silver-buckle-black-leather-belt.webp',
        filePath: 'catalog/prod-silver-buckle-black-leather-belt.webp',
        isPrimary: true,
      },
    ],
    variants: [
      { sku: 'VST-SBB-BLK-OS', size: 'One Size', color: 'Black', stockOnHand: 18 },
    ],
  },
  {
    name: 'Natural Canvas Everyday Tote',
    slug: 'natural-canvas-everyday-tote',
    description:
      'Heavyweight unbleached natural cotton canvas vertical tote with reinforced flat base and long shoulder straps.',
    categorySlug: 'women',
    subcategorySlug: 'accessories',
    basePrice: 289000,
    images: [
      {
        fileName: 'prod-natural-canvas-everyday-tote.webp',
        filePath: 'catalog/prod-natural-canvas-everyday-tote.webp',
        isPrimary: true,
      },
    ],
    variants: [
      { sku: 'VST-NCT-CRM-OS', size: 'One Size', color: 'Natural Cream', stockOnHand: 20 },
    ],
  },
  {
    name: 'Black Buckled Mini Shoulder Bag',
    slug: 'black-buckled-mini-shoulder-bag',
    description:
      'Structured smooth black calfskin mini flap shoulder bag accented with an adjustable silver pin-buckle strap.',
    categorySlug: 'women',
    subcategorySlug: 'accessories',
    basePrice: 479000,
    images: [
      {
        fileName: 'prod-black-buckled-mini-shoulder-bag.webp',
        filePath: 'catalog/prod-black-buckled-mini-shoulder-bag.webp',
        isPrimary: true,
      },
    ],
    variants: [
      { sku: 'VST-BMB-BLK-OS', size: 'One Size', color: 'Black', stockOnHand: 13 },
    ],
  },
  {
    name: 'Oversized Black Soft Messenger Tote',
    slug: 'oversized-black-soft-messenger-tote',
    description:
      'Spacious crinkled matte-black cotton-nylon everyday tote featuring exterior side pockets and soft wide straps.',
    categorySlug: 'men',
    subcategorySlug: 'accessories',
    basePrice: 459000,
    images: [
      {
        fileName: 'prod-oversized-black-soft-messenger-tote.webp',
        filePath: 'catalog/prod-oversized-black-soft-messenger-tote.webp',
        isPrimary: true,
      },
    ],
    variants: [
      { sku: 'VST-OMT-BLK-OS', size: 'One Size', color: 'Black', stockOnHand: 14 },
    ],
  },
];

async function main() {
  const adminName = process.env.ADMIN_SEED_NAME || 'VESTYLE Admin';
  const adminEmail = (
    process.env.ADMIN_SEED_EMAIL || 'admin@vestyle.local'
  ).toLowerCase();
  const adminPassword = process.env.ADMIN_SEED_PASSWORD || 'ChangeMeAdmin123!';

  const existingAdmin = await prisma.user.findUnique({
    where: { email: adminEmail },
  });

  if (!existingAdmin) {
    const passwordHash = await argon2.hash(adminPassword);
    await prisma.user.create({
      data: {
        name: adminName,
        email: adminEmail,
        passwordHash,
        role: UserRole.ADMIN,
      },
    });
    console.log(`Seeded admin account: ${adminEmail}`);
  } else {
    console.log(`Admin account already exists: ${adminEmail}`);
  }

  const categoryMap = new Map<string, string>();
  const subcategoryMap = new Map<string, string>();

  for (const cat of SEED_CATEGORIES) {
    const category = await prisma.category.upsert({
      where: { slug: cat.slug },
      update: { name: cat.name },
      create: {
        name: cat.name,
        slug: cat.slug,
      },
    });
    categoryMap.set(cat.slug, category.id);

    for (const sub of cat.subcategories) {
      const subcategory = await prisma.subcategory.upsert({
        where: {
          categoryId_slug: {
            categoryId: category.id,
            slug: sub.slug,
          },
        },
        update: { name: sub.name },
        create: {
          categoryId: category.id,
          name: sub.name,
          slug: sub.slug,
        },
      });
      subcategoryMap.set(`${cat.slug}:${sub.slug}`, subcategory.id);
    }
  }
  console.log('Seeded categories and subcategories.');

  const existingSetting = await prisma.storeSetting.findFirst();
  if (!existingSetting) {
    await prisma.storeSetting.create({
      data: {
        storeName: 'VESTYLE',
        currency: 'IDR',
        flatShippingFee: 15000,
        supportContact: 'support@vestyle.local',
        dispatchAddress: 'Jakarta, Indonesia',
      },
    });
    console.log('Seeded default store settings.');
  } else {
    console.log('Store settings already exist.');
  }

  // Safely archive legacy text-only seed products so the storefront displays
  // the exact 8 reference catalog pieces in order without breaking historical orders.
  await prisma.product.updateMany({
    where: { slug: { in: LEGACY_DEMO_PRODUCT_SLUGS } },
    data: { status: ProductStatus.ARCHIVED },
  });
  await prisma.outfit.updateMany({
    where: { slug: { in: LEGACY_DEMO_OUTFIT_SLUGS } },
    data: { status: ProductStatus.ARCHIVED },
  });

  // Deterministic descending timestamps so default createdAt DESC ordering
  // renders the exact 8-item 2x4 grid order from the design reference.
  const baseTimestamp = new Date('2026-12-01T12:00:00.000Z').getTime();

  let syncedProductCount = 0;
  for (let index = 0; index < REFERENCE_PRODUCTS.length; index += 1) {
    const item = REFERENCE_PRODUCTS[index];
    const categoryId = categoryMap.get(item.categorySlug);
    const subcategoryId = subcategoryMap.get(
      `${item.categorySlug}:${item.subcategorySlug}`,
    );

    if (!categoryId || !subcategoryId) {
      continue;
    }

    const orderedCreatedAt = new Date(baseTimestamp - index * 60_000);

    const existingProduct = await prisma.product.findUnique({
      where: { slug: item.slug },
      include: { images: true, variants: true },
    });

    let productId: string;

    if (!existingProduct) {
      const product = await prisma.product.create({
        data: {
          name: item.name,
          slug: item.slug,
          description: item.description,
          categoryId,
          subcategoryId,
          basePrice: item.basePrice,
          status: ProductStatus.ACTIVE,
          createdAt: orderedCreatedAt,
        },
      });
      productId = product.id;

      for (const variantSpec of item.variants) {
        const variant = await prisma.productVariant.create({
          data: {
            productId: product.id,
            sku: variantSpec.sku,
            size: variantSpec.size,
            color: variantSpec.color,
            price: variantSpec.price ?? item.basePrice,
            stockOnHand: variantSpec.stockOnHand,
            stockReserved: 0,
            isActive: true,
          },
        });

        if (variantSpec.stockOnHand > 0) {
          await prisma.inventoryMovement.create({
            data: {
              variantId: variant.id,
              movementType: InventoryMovementType.STOCK_IN,
              quantity: variantSpec.stockOnHand,
              referenceKey: `SEED_INIT_${variant.sku}`,
              note: 'Initial reference catalog seed inventory',
            },
          });
        }
      }
    } else {
      productId = existingProduct.id;
      await prisma.product.update({
        where: { id: productId },
        data: {
          name: item.name,
          description: item.description,
          categoryId,
          subcategoryId,
          basePrice: item.basePrice,
          status: ProductStatus.ACTIVE,
          createdAt: orderedCreatedAt,
        },
      });
    }

    // Ensure reference studio images are synced cleanly (remove stale non-WebP paths)
    const desiredPaths = new Set(item.images.map((img) => img.filePath));
    const existingImages = await prisma.productImage.findMany({
      where: { productId },
    });
    const staleIds = existingImages
      .filter((img) => !desiredPaths.has(img.filePath))
      .map((img) => img.id);
    if (staleIds.length > 0) {
      await prisma.productImage.deleteMany({
        where: { id: { in: staleIds } },
      });
    }
    const existingPaths = new Set(
      existingImages
        .filter((img) => desiredPaths.has(img.filePath))
        .map((img) => img.filePath),
    );
    for (let imgIdx = 0; imgIdx < item.images.length; imgIdx += 1) {
      const imgSpec = item.images[imgIdx];
      if (!existingPaths.has(imgSpec.filePath)) {
        await prisma.productImage.create({
          data: {
            productId,
            fileName: imgSpec.fileName,
            filePath: imgSpec.filePath,
            isPrimary: imgSpec.isPrimary,
            sortOrder: imgIdx,
          },
        });
      }
    }

    // Remove unreferenced phantom secondary-color variants so each single-color product stays 1-color in DB
    const desiredSkus = new Set(item.variants.map((v) => v.sku));
    const existingVariants = await prisma.productVariant.findMany({
      where: { productId },
      select: { id: true, sku: true, _count: { select: { orderItems: true } } },
    });
    const staleVariantIds = existingVariants
      .filter((v) => !desiredSkus.has(v.sku) && v._count.orderItems === 0)
      .map((v) => v.id);
    if (staleVariantIds.length > 0) {
      await prisma.inventoryMovement.deleteMany({
        where: { variantId: { in: staleVariantIds } },
      });
      await prisma.productVariant.deleteMany({
        where: { id: { in: staleVariantIds } },
      });
    }

    syncedProductCount += 1;
  }

  console.log(
    `Reference catalog seed complete (${syncedProductCount} active reference products synced).`,
  );

  // Seed the exact 4 Popular Outfits matching the reference homepage 1:1
  const adminAccount = await prisma.user.findUnique({
    where: { email: adminEmail },
    select: { id: true },
  });

  if (adminAccount) {
    const referenceOutfits: Array<{
      slug: string;
      name: string;
      description: string;
      genderTag: GenderTag;
      coverImagePath: string;
      productSlugs: string[];
    }> = [
      {
        slug: 'ivory-silk-look',
        name: 'Heather Knit Edit',
        description:
          'Relaxed off-shoulder heather-grey rib knit layered over a pleated black mini skirt, leather crossbody bag, and chunky platform boots.',
        genderTag: GenderTag.WOMEN,
        coverImagePath: 'catalog/outfit-ivory-silk-look.webp',
        productSlugs: [
          'heather-off-shoulder-knit',
          'pleated-black-mini-skirt',
          'mini-black-flap-crossbody',
          'chunky-lace-up-platform-boot',
        ],
      },
      {
        slug: 'charcoal-tailoring',
        name: 'Navy Ivory Daily',
        description:
          'Crisp midnight navy button-down with rolled sleeves paired with relaxed ivory straight trousers, round wire frames, steel watch, and clean white leather sneakers.',
        genderTag: GenderTag.MEN,
        coverImagePath: 'catalog/outfit-charcoal-tailoring.webp',
        productSlugs: [
          'midnight-navy-oxford-shirt',
          'ivory-straight-chino-trouser',
          'round-wire-optical-frames',
          'atelier-steel-watch',
          'crisp-white-leather-sneaker',
        ],
      },
      {
        slug: 'midnight-navy-edit',
        name: 'Sky Ivory Tailoring',
        description:
          'Breezy sky-blue shirting with a draped cream knit, crisp white flared wide-leg trousers, structured mini top-handle bag, and pointed ivory heels.',
        genderTag: GenderTag.WOMEN,
        coverImagePath: 'catalog/outfit-midnight-navy-edit.webp',
        productSlugs: [
          'sky-blue-poplin-knit-shirt',
          'white-flared-wide-trouser',
          'structured-black-top-handle-bag',
          'pointed-ivory-stiletto-pump',
        ],
      },
      {
        slug: 'oatmeal-cashmere',
        name: 'Noir Blouson Edit',
        description:
          'Matte black zip Harrington blouson over a crisp white tee, washed charcoal wide denim, leather keychain belt, acetate optical frames, and white leather sneakers.',
        genderTag: GenderTag.MEN,
        coverImagePath: 'catalog/outfit-oatmeal-cashmere.webp',
        productSlugs: [
          'matte-black-harrington-jacket',
          'washed-charcoal-wide-denim',
          'black-leather-keychain-belt',
          'acetate-frames',
          'crisp-white-leather-sneaker',
        ],
      },
      // --- Hero & New Collection Banner Extracted Outfits ---
      {
        slug: 'houndstooth-studio-look',
        name: 'Houndstooth Studio Look',
        description:
          'Signature Hero day edit pairing our houndstooth off-shoulder mini dress with slouchy knee-high leather boots.',
        genderTag: GenderTag.WOMEN,
        coverImagePath: 'catalog/outfit-houndstooth-studio-look.webp',
        productSlugs: [
          'houndstooth-off-shoulder-dress',
          'slouchy-knee-high-boot',
        ],
      },
      {
        slug: 'noir-overcoat-edit',
        name: 'Noir Overcoat Edit',
        description:
          'Evening monochrome layering combining a longline black wool overcoat, ivory ribbed turtleneck, mini skirt, quilted chain bag, and pointed boots.',
        genderTag: GenderTag.WOMEN,
        coverImagePath: 'catalog/outfit-noir-overcoat-edit.webp',
        productSlugs: [
          'tailored-black-wool-overcoat',
          'ivory-ribbed-turtleneck',
          'black-wool-mini-skirt',
          'quilted-chain-shoulder-bag',
          'pointed-knee-high-boot',
        ],
      },
      {
        slug: 'asymmetric-ivory-edit',
        name: 'Asymmetric Ivory Edit',
        description:
          'Draped black asymmetric tie-waist top contrasted with fluid embellished cream wide-leg trousers, monogram tote, and ivory leather sandals.',
        genderTag: GenderTag.WOMEN,
        coverImagePath: 'catalog/outfit-asymmetric-ivory-edit.webp',
        productSlugs: [
          'asymmetric-tie-waist-top',
          'cream-embellished-wide-trouser',
          'monogram-leather-shopper-tote',
          'ivory-cross-strap-sandal',
        ],
      },
      {
        slug: 'charcoal-street-edit',
        name: 'Charcoal Street Edit',
        description:
          'Relaxed Seoul streetwear uniform anchored by a washed charcoal zip blouson, black wide-leg trousers, matte nylon sling, and chunky derbies.',
        genderTag: GenderTag.MEN,
        coverImagePath: 'catalog/outfit-charcoal-street-edit.webp',
        productSlugs: [
          'washed-charcoal-zip-blouson',
          'relaxed-black-wide-trouser',
          'matte-black-crossbody-sling',
          'chunky-black-leather-derby',
        ],
      },
      {
        slug: 'soft-cream-knit-look',
        name: 'Soft Cream Knit Look',
        description:
          'Tonal monochrome cream knit ensemble featuring an off-shoulder cropped sweater, pleated knit mini skirt, mini shoulder bag, and court sneakers.',
        genderTag: GenderTag.WOMEN,
        coverImagePath: 'catalog/outfit-soft-cream-knit-look.webp',
        productSlugs: [
          'off-shoulder-cream-knit-top',
          'pleated-cream-knit-mini-skirt',
          'cream-mini-shoulder-bag',
          'cream-low-top-court-sneaker',
        ],
      },
      {
        slug: 'navy-preppy-edit',
        name: 'Navy Preppy Edit',
        description:
          'Clean smart-casual tailoring pairing a midnight navy half-zip knit polo, double-pleated black trousers, steel dress chronograph, and crisp white leather sneakers.',
        genderTag: GenderTag.MEN,
        coverImagePath: 'catalog/outfit-navy-preppy-edit.webp',
        productSlugs: [
          'navy-half-zip-knit-polo',
          'double-pleated-black-trouser',
          'steel-chrono-dress-watch',
          'crisp-white-leather-sneaker',
        ],
      },
      {
        slug: 'ivory-henley-street-look',
        name: 'Ivory Henley Street Look',
        description:
          'Relaxed ivory long-sleeve henley paired with washed black baggy denim, nylon crossbody sling, matte square frames, and chunky black leather derbies.',
        genderTag: GenderTag.MEN,
        coverImagePath: 'catalog/outfit-ivory-henley-street-look.webp',
        productSlugs: [
          'ivory-long-sleeve-henley',
          'washed-black-baggy-denim',
          'black-nylon-messenger-sling',
          'matte-black-square-glasses',
          'chunky-black-leather-derby',
        ],
      },
      {
        slug: 'ribbed-knit-smart-edit',
        name: 'Ribbed Knit Smart Edit',
        description:
          'Crisp white ribbed short-sleeve knit polo tucked into slim tailored black slacks with leather dress watch, dark frames, and obsidian penny loafers.',
        genderTag: GenderTag.MEN,
        coverImagePath: 'catalog/outfit-ribbed-knit-smart-edit.webp',
        productSlugs: [
          'white-ribbed-knit-polo',
          'slim-tailored-black-slacks',
          'noir-leather-dress-watch',
          'acetate-frames',
          'obsidian-leather-penny-loafer',
        ],
      },
      {
        slug: 'noir-moto-denim-edit',
        name: 'Noir Moto Denim Edit',
        description:
          'Cropped black calfskin moto jacket styled over vintage washed slate wide jeans, silver-buckle leather belt, slouchy leather shoulder bag, and lug ankle boots.',
        genderTag: GenderTag.WOMEN,
        coverImagePath: 'catalog/outfit-noir-moto-denim-edit.webp',
        productSlugs: [
          'cropped-black-leather-moto-jacket',
          'vintage-slate-wide-jeans',
          'black-slouchy-leather-shoulder-bag',
          'silver-buckle-black-leather-belt',
          'chelsea-boot',
        ],
      },
      {
        slug: 'midnight-lounge-daily',
        name: 'Midnight Lounge Daily',
        description:
          'Effortless off-duty pairing of an oversized midnight navy crewneck, heather grey wide sweatpants, natural canvas tote, gloss optical frames, and crisp white sneakers.',
        genderTag: GenderTag.WOMEN,
        coverImagePath: 'catalog/outfit-midnight-lounge-daily.webp',
        productSlugs: [
          'midnight-navy-oversized-crewneck',
          'heather-grey-wide-sweatpants',
          'natural-canvas-everyday-tote',
          'gloss-black-optical-glasses',
          'crisp-white-leather-sneaker',
        ],
      },
      {
        slug: 'track-stripe-flare-look',
        name: 'Track Stripe Flare Look',
        description:
          'Sport-editorial silhouette combining an ivory twin-stripe zip hoodie, dramatic charcoal faded ultra-flare jeans, buckled mini shoulder bag, and contrast-sole sneakers.',
        genderTag: GenderTag.WOMEN,
        coverImagePath: 'catalog/outfit-track-stripe-flare-look.webp',
        productSlugs: [
          'ivory-striped-zip-track-hoodie',
          'charcoal-faded-ultra-flare-jeans',
          'black-buckled-mini-shoulder-bag',
          'white-contrast-sole-sneaker',
        ],
      },
      {
        slug: 'obsidian-blouson-lounge',
        name: 'Obsidian Blouson Lounge',
        description:
          'Oversized black collared zip utility jacket layered with light heather fleece joggers, spacious black soft messenger tote, round wire frames, and white sneakers.',
        genderTag: GenderTag.MEN,
        coverImagePath: 'catalog/outfit-obsidian-blouson-lounge.webp',
        productSlugs: [
          'black-collared-zip-utility-jacket',
          'light-heather-fleece-joggers',
          'oversized-black-soft-messenger-tote',
          'round-wire-optical-frames',
          'crisp-white-leather-sneaker',
        ],
      },
    ];

    let syncedOutfits = 0;
    for (let idx = 0; idx < referenceOutfits.length; idx += 1) {
      const outfitSpec = referenceOutfits[idx];
      const orderedCreatedAt = new Date(baseTimestamp - idx * 60_000);

      const matchedProducts = await prisma.product.findMany({
        where: { slug: { in: outfitSpec.productSlugs } },
        select: { id: true, slug: true },
      });
      const orderedIds = outfitSpec.productSlugs
        .map((s) => matchedProducts.find((p) => p.slug === s)?.id)
        .filter((id): id is string => Boolean(id));

      if (orderedIds.length === 0) continue;

      const existing = await prisma.outfit.findUnique({
        where: { slug: outfitSpec.slug },
        select: { id: true },
      });

      if (!existing) {
        await prisma.outfit.create({
          data: {
            createdBy: adminAccount.id,
            name: outfitSpec.name,
            slug: outfitSpec.slug,
            description: outfitSpec.description,
            genderTag: outfitSpec.genderTag,
            coverImagePath: outfitSpec.coverImagePath,
            status: ProductStatus.ACTIVE,
            createdAt: orderedCreatedAt,
            outfitProducts: {
              create: orderedIds.map((productId, orderIndex) => ({
                productId,
                displayOrder: orderIndex,
              })),
            },
          },
        });
      } else {
        await prisma.outfit.update({
          where: { id: existing.id },
          data: {
            name: outfitSpec.name,
            description: outfitSpec.description,
            genderTag: outfitSpec.genderTag,
            coverImagePath: outfitSpec.coverImagePath,
            status: ProductStatus.ACTIVE,
            createdAt: orderedCreatedAt,
            outfitProducts: {
              deleteMany: {},
              create: orderedIds.map((productId, orderIndex) => ({
                productId,
                displayOrder: orderIndex,
              })),
            },
          },
        });
      }
      syncedOutfits += 1;
    }

    console.log(
      `Reference outfits seed complete (${syncedOutfits} active looks synced).`,
    );
  }
}

main()
  .catch((error) => {
    console.error('Seed failed:', error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
