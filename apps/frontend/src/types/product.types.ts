export type ProductStatus = 'DRAFT' | 'ACTIVE' | 'ARCHIVED';

export interface SubcategoryItem {
  id: string;
  categoryId: string;
  name: string;
  slug: string;
  activeProductCount: number;
}

export interface CategoryTreeItem {
  id: string;
  name: string;
  slug: string;
  activeProductCount: number;
  subcategories: SubcategoryItem[];
}

export interface ProductImage {
  id: string;
  fileName: string;
  url: string;
  isPrimary: boolean;
  sortOrder: number;
}

export interface ProductVariant {
  id: string;
  productId: string;
  sku: string;
  size: string | null;
  color: string | null;
  price: number;
  stockOnHand: number;
  stockReserved: number;
  availableStock: number;
  isActive: boolean;
}

export interface ProductItem {
  id: string;
  name: string;
  slug: string;
  description: string;
  price: number;
  basePrice: number;
  status: ProductStatus;
  inStock: boolean;
  totalAvailableStock: number;
  category: { id: string; name: string; slug: string };
  subcategory: { id: string; name: string; slug: string };
  images: ProductImage[];
  variants: ProductVariant[];
  createdAt: string;
  updatedAt: string;
}

export interface ProductQueryParams {
  page?: number;
  limit?: number;
  search?: string;
  categoryId?: string;
  categorySlug?: string;
  subcategoryId?: string;
  subcategorySlug?: string;
  minPrice?: number;
  maxPrice?: number;
  size?: string;
  color?: string;
  availability?: 'all' | 'in_stock' | 'out_of_stock';
  sortBy?: 'createdAt' | 'price' | 'name' | 'popularity';
  sortOrder?: 'ASC' | 'DESC';
  status?: ProductStatus;
}

export interface InventoryItem {
  variantId: string;
  productId: string;
  productName: string;
  productStatus: ProductStatus;
  sku: string;
  size: string | null;
  color: string | null;
  price: number;
  stockOnHand: number;
  stockReserved: number;
  availableStock: number;
  status: 'IN_STOCK' | 'LOW_STOCK' | 'OUT_OF_STOCK';
}
