import { create } from 'zustand';
import type { StoredCartItem } from '@/types/customer.types';

function cartStorageKey(userId: string): string {
  return `vestyle:customer:${userId}:cart`;
}

function readCartFromStorage(userId: string): StoredCartItem[] {
  try {
    const raw = window.localStorage.getItem(cartStorageKey(userId));
    if (!raw) return [];
    const parsed = JSON.parse(raw) as { userId?: string; items?: StoredCartItem[] };
    if (parsed.userId !== userId || !Array.isArray(parsed.items)) {
      return [];
    }
    return parsed.items.filter(
      (item) =>
        typeof item.productId === 'string' &&
        typeof item.variantId === 'string' &&
        typeof item.quantity === 'number' &&
        item.quantity > 0,
    );
  } catch {
    return [];
  }
}

function writeCartToStorage(userId: string, items: StoredCartItem[]): void {
  try {
    window.localStorage.setItem(
      cartStorageKey(userId),
      JSON.stringify({ userId, items }),
    );
  } catch {
    // Ignore storage quota errors gracefully.
  }
}

interface AddToCartParams {
  productId: string;
  variantId: string;
  quantity: number;
  maxStock: number;
  currentPrice: number;
}

interface CartState {
  ownerUserId: string | null;
  items: StoredCartItem[];
  loadForUser: (userId: string) => void;
  clearInMemory: () => void;
  addItem: (params: AddToCartParams) => { ok: boolean; reason?: string };
  updateQuantity: (variantId: string, quantity: number, maxStock: number) => void;
  toggleSelected: (variantId: string) => void;
  setAllSelected: (selected: boolean) => void;
  acceptUpdatedPrice: (variantId: string, newPrice: number) => void;
  removeItem: (variantId: string) => void;
  removeItems: (variantIds: string[]) => void;
}

export const useCartStore = create<CartState>((set, get) => ({
  ownerUserId: null,
  items: [],

  loadForUser: (userId) => {
    const items = readCartFromStorage(userId);
    set({ ownerUserId: userId, items });
  },

  clearInMemory: () => {
    set({ ownerUserId: null, items: [] });
  },

  addItem: ({ productId, variantId, quantity, maxStock, currentPrice }) => {
    const { ownerUserId, items } = get();
    if (!ownerUserId) {
      return { ok: false, reason: 'Please sign in as a customer to add items to your cart.' };
    }
    if (maxStock <= 0) {
      return { ok: false, reason: 'This variant is currently out of stock.' };
    }

    const existing = items.find((i) => i.variantId === variantId);
    const desiredQty = (existing?.quantity ?? 0) + quantity;
    if (desiredQty > maxStock) {
      return {
        ok: false,
        reason: `Only ${maxStock} unit(s) available for this variant.`,
      };
    }

    const nextItems = existing
      ? items.map((i) =>
          i.variantId === variantId
            ? { ...i, quantity: desiredQty, approvedPrice: currentPrice }
            : i,
        )
      : [
          ...items,
          {
            productId,
            variantId,
            quantity: desiredQty,
            selected: true,
            approvedPrice: currentPrice,
          },
        ];

    writeCartToStorage(ownerUserId, nextItems);
    set({ items: nextItems });
    return { ok: true };
  },

  updateQuantity: (variantId, quantity, maxStock) => {
    const { ownerUserId, items } = get();
    if (!ownerUserId) return;

    const clamped = Math.max(1, Math.min(quantity, Math.max(1, maxStock)));
    const nextItems = items.map((i) =>
      i.variantId === variantId ? { ...i, quantity: clamped } : i,
    );
    writeCartToStorage(ownerUserId, nextItems);
    set({ items: nextItems });
  },

  toggleSelected: (variantId) => {
    const { ownerUserId, items } = get();
    if (!ownerUserId) return;

    const nextItems = items.map((i) =>
      i.variantId === variantId ? { ...i, selected: !i.selected } : i,
    );
    writeCartToStorage(ownerUserId, nextItems);
    set({ items: nextItems });
  },

  setAllSelected: (selected) => {
    const { ownerUserId, items } = get();
    if (!ownerUserId) return;

    const nextItems = items.map((i) => ({ ...i, selected }));
    writeCartToStorage(ownerUserId, nextItems);
    set({ items: nextItems });
  },

  acceptUpdatedPrice: (variantId, newPrice) => {
    const { ownerUserId, items } = get();
    if (!ownerUserId) return;

    const nextItems = items.map((i) =>
      i.variantId === variantId ? { ...i, approvedPrice: newPrice } : i,
    );
    writeCartToStorage(ownerUserId, nextItems);
    set({ items: nextItems });
  },

  removeItem: (variantId) => {
    const { ownerUserId, items } = get();
    if (!ownerUserId) return;

    const nextItems = items.filter((i) => i.variantId !== variantId);
    writeCartToStorage(ownerUserId, nextItems);
    set({ items: nextItems });
  },

  removeItems: (variantIds) => {
    const { ownerUserId, items } = get();
    if (!ownerUserId) return;

    const removeSet = new Set(variantIds);
    const nextItems = items.filter((i) => !removeSet.has(i.variantId));
    writeCartToStorage(ownerUserId, nextItems);
    set({ items: nextItems });
  },
}));
