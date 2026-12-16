export type OrderStatus =
  | 'UNPAID'
  | 'PAID'
  | 'PROCESSING'
  | 'SHIPPED'
  | 'DELIVERED'
  | 'CANCELLED'
  | 'EXPIRED';

export type PaymentStatus = 'PENDING' | 'PAID' | 'FAILED' | 'EXPIRED';

export type OrderRefundStatus =
  | 'NOT_REQUESTED'
  | 'REFUND_PENDING'
  | 'REFUNDED'
  | 'REFUND_REJECTED';

export type PaymentMethod = 'BANK_TRANSFER' | 'E_WALLET';

export type RefundStatus = 'PENDING' | 'APPROVED' | 'REJECTED' | 'COMPLETED';

export interface OrderCustomerSummary {
  id: string;
  name: string;
  email: string;
  phoneNumber: string | null;
}

export interface OrderShippingAddressSnapshot {
  recipientName: string;
  phoneNumber: string;
  addressLine: string;
  city: string;
  province: string;
  postalCode: string;
}

export interface OrderItemReviewSummary {
  id: string;
  rating: number;
  comment: string;
  createdAt: string;
  updatedAt: string;
}

export interface OrderItemSnapshot {
  id: string;
  productId: string;
  variantId: string;
  productName: string;
  sku: string;
  size: string | null;
  color: string | null;
  unitPrice: number;
  quantity: number;
  subtotal: number;
  review?: OrderItemReviewSummary | null;
}

export interface OrderPaymentInfo {
  id: string;
  method: PaymentMethod;
  status: PaymentStatus;
  amount: number;
  paidAt: string | null;
}

export interface OrderRefundInfo {
  id: string;
  status: RefundStatus;
  reason: string;
  adminNote: string | null;
  amount: number;
  reviewedAt: string | null;
  completedAt: string | null;
  createdAt: string;
}

export interface OrderDetail {
  id: string;
  orderNumber: string;
  userId: string;
  customer: OrderCustomerSummary;
  status: OrderStatus;
  paymentStatus: PaymentStatus;
  refundStatus: OrderRefundStatus;
  subtotal: number;
  shippingFee: number;
  total: number;
  cancellationReason: string | null;
  shippingAddress: OrderShippingAddressSnapshot;
  reservationExpiresAt: string | null;
  paidAt: string | null;
  shippedAt: string | null;
  deliveredAt: string | null;
  cancelledAt: string | null;
  createdAt: string;
  updatedAt: string;
  items: OrderItemSnapshot[];
  payment: OrderPaymentInfo | null;
  refund: OrderRefundInfo | null;
}

export interface PriceChangeItem {
  variantId: string;
  productName: string;
  oldPrice: number;
  newPrice: number;
}

export interface CreateOrderItemInput {
  variantId: string;
  quantity: number;
  expectedUnitPrice?: number;
}

export interface CreateOrderInput {
  addressId: string;
  paymentMethod: PaymentMethod;
  items: CreateOrderItemInput[];
}

export interface OrdersQueryParams {
  page?: number;
  limit?: number;
  status?: OrderStatus;
  paymentStatus?: PaymentStatus;
  search?: string;
  startDate?: string;
  endDate?: string;
}

export interface SimulatePaymentResult {
  paymentId: string;
  paymentStatus: PaymentStatus;
  orderId: string;
  orderStatus: OrderStatus;
}

export interface MidtransSnapSession {
  token: string;
  redirectUrl: string;
  clientKey: string;
  isProduction: boolean;
  orderNumber: string;
}

export interface MidtransSyncResult extends SimulatePaymentResult {
  midtransStatus: string;
}

export interface RefundRecord {
  id: string;
  orderId: string;
  requestedBy: string;
  reviewedBy: string | null;
  reason: string;
  adminNote: string | null;
  status: RefundStatus;
  amount: number;
  reviewedAt: string | null;
  completedAt: string | null;
  createdAt: string;
}
