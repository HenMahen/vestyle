export interface AddressItem {
  id: string;
  userId: string;
  label: string;
  recipientName: string;
  phoneNumber: string;
  addressLine: string;
  city: string;
  province: string;
  postalCode: string;
  isDefault: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CreateAddressInput {
  label: string;
  recipientName: string;
  phoneNumber: string;
  addressLine: string;
  city: string;
  province: string;
  postalCode: string;
  isDefault?: boolean;
}

export interface StoredCartItem {
  productId: string;
  variantId: string;
  quantity: number;
  selected: boolean;
  // Last price approved by the customer; used to detect backend price changes.
  approvedPrice: number;
}

export interface StoredWishlistItem {
  productId: string;
  addedAt: string;
}
