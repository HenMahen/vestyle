import type {
  OrderRefundStatus,
  OrderStatus,
  PaymentMethod,
  PaymentStatus,
} from './order.types';
import type { ProductStatus } from './product.types';

export type DashboardPeriod = 'daily' | 'weekly' | 'monthly';
export type GenderTag = 'MEN' | 'WOMEN';

export interface DashboardSummary {
  totalRevenue: number;
  totalOrders: number;
  validOrdersCount: number;
  totalProductsSold: number;
  averageOrderValue: number;
  cancellationRate: number;
  pendingOrders: number;
  paidOrders: number;
  processingOrders: number;
  shippedOrders: number;
  deliveredOrders: number;
  cancelledOrders: number;
  expiredOrders: number;
  pendingRefundsCount: number;
  activeProductsCount: number;
  totalCategoriesCount: number;
  totalCustomersCount: number;
  lowStockCount: number;
  revenueByCategory: Array<{
    category: string;
    revenue: number;
    sharePercent: number;
  }>;
  recentOrders: Array<{
    id: string;
    orderNumber: string;
    customerName: string;
    customerEmail: string;
    paymentMethod: PaymentMethod | null;
    status: OrderStatus;
    refundStatus: OrderRefundStatus;
    total: number;
    createdAt: string;
  }>;
}

export interface SalesTrendPoint {
  date: string;
  revenue: number;
  orders: number;
}

export interface TopProductMetric {
  productId: string;
  productName: string;
  slug: string;
  categoryName: string;
  subcategoryName: string;
  unitsSold: number;
  grossRevenue: number;
}

export interface LowStockVariantAlert {
  variantId: string;
  productId: string;
  productName: string;
  productSlug: string;
  productStatus: ProductStatus;
  sku: string;
  size: string | null;
  color: string | null;
  stockOnHand: number;
  stockReserved: number;
  availableStock: number;
}

export interface StoreSettings {
  id?: string;
  storeName: string;
  currency: string;
  flatShippingFee: number;
  supportContact: string | null;
  dispatchAddress?: string | null;
  updatedAt?: string;
}

export interface AdminCustomerRow {
  id: string;
  name: string;
  email: string;
  phoneNumber: string | null;
  city: string | null;
  ordersCount: number;
  totalSpend: number;
  createdAt: string;
}

export interface AdminCustomerDetail {
  id: string;
  name: string;
  email: string;
  phoneNumber: string | null;
  createdAt: string;
  ordersCount: number;
  totalSpend: number;
  primaryAddress: {
    id: string;
    label: string;
    recipientName: string;
    phoneNumber: string;
    addressLine: string;
    city: string;
    province: string;
    postalCode: string;
    isDefault: boolean;
  } | null;
  orders: Array<{
    id: string;
    orderNumber: string;
    status: OrderStatus;
    paymentStatus: PaymentStatus;
    refundStatus: OrderRefundStatus;
    total: number;
    createdAt: string;
  }>;
}

export interface ReviewReplyItem {
  id: string;
  comment: string;
  adminName: string;
  createdAt: string;
  updatedAt: string;
}

export interface ReviewItem {
  id: string;
  orderItemId: string;
  productId: string;
  productName: string;
  variantSummary: string;
  orderNumber: string;
  customer: {
    id: string;
    name: string;
  };
  rating: number;
  comment: string;
  adminReply: ReviewReplyItem | null;
  createdAt: string;
  updatedAt: string;
}

export interface OutfitProductVariant {
  id: string;
  sku: string;
  size: string | null;
  color: string | null;
  price: number;
  availableStock: number;
}

export interface OutfitProductItem {
  id: string;
  name: string;
  slug: string;
  status: ProductStatus;
  price: number;
  inStock: boolean;
  categoryName: string;
  subcategoryName: string;
  primaryImageUrl: string | null;
  displayOrder: number;
  variants: OutfitProductVariant[];
}

export interface OutfitDetail {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  genderTag: GenderTag;
  status: ProductStatus;
  coverImageUrl: string | null;
  totalPrice: number;
  products: OutfitProductItem[];
  createdAt: string;
  updatedAt: string;
}
