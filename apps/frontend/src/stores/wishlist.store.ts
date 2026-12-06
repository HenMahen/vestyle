import { create } from 'zustand';
import type { StoredWishlistItem } from '@/types/customer.types';

function wishlistStorageKey(userId: string): string {
  return `vestyle:customer:${userId}:wishlist`;
}

function readWishlistFromStorage(userId: string): StoredWishlistItem[] {
  try {
    const raw = window.localStorage.getItem(wishlistStorageKey(userId));
    if (!raw) return [];
    const parsed = JSON.parse(raw) as {
      userId?: string;
      items?: StoredWishlistItem[];
    };
    if (parsed.userId !== userId || !Array.isArray(parsed.items)) {
      return [];
    }
    return parsed.items.filter((item) => typeof item.productId === 'string');
  } catch {
    return [];
  }
}

function writeWishlistToStorage(
  userId: string,
  items: StoredWishlistItem[],
): void {
  try {
    window.localStorage.setItem(
      wishlistStorageKey(userId),
      JSON.stringify({ userId, items }),
    );
  } catch {
    // Ignore storage quota errors gracefully.
  }
}

interface WishlistState {
  ownerUserId: string | null;
  items: StoredWishlistItem[];
  loadForUser: (userId: string) => void;
  clearInMemory: () => void;
  toggleItem: (productId: string) => { saved: boolean; requiresAuth?: boolean };
  removeItem: (productId: string) => void;
  hasProduct: (productId: string) => boolean;
}

export const useWishlistStore = create<WishlistState>((set, get) => ({
  ownerUserId: null,
  items: [],

  loadForUser: (userId) => {
    set({ ownerUserId: userId, items: readWishlistFromStorage(userId) });
  },

  clearInMemory: () => {
    set({ ownerUserId: null, items: [] });
  },

  toggleItem: (productId) => {
    const { ownerUserId, items } = get();
    if (!ownerUserId) {
      return { saved: false, requiresAuth: true };
    }

    const exists = items.some((i) => i.productId === productId);
    const nextItems = exists
      ? items.filter((i) => i.productId !== productId)
      : [...items, { productId, addedAt: new Date().toISOString() }];

    writeWishlistToStorage(ownerUserId, nextItems);
    set({ items: nextItems });
    return { saved: !exists };
  },

  removeItem: (productId) => {
    const { ownerUserId, items } = get();
    if (!ownerUserId) return;

    const nextItems = items.filter((i) => i.productId !== productId);
    writeWishlistToStorage(ownerUserId, nextItems);
    set({ items: nextItems });
  },

  hasProduct: (productId) => {
    return get().items.some((i) => i.productId === productId);
  },
}));
