import { create } from 'zustand';

export interface FlyingBagItem {
  id: string;
  imageUrl: string | null;
  productName: string;
  price?: number;
  startX: number;
  startY: number;
  endX: number;
  endY: number;
}

export interface MiniBagNotice {
  id: string;
  imageUrl: string | null;
  productName: string;
  subtitle?: string;
}

export interface WishlistLovePopup {
  id: string;
  imageUrl: string | null;
  productName: string;
}

export interface HeartBurstEvent {
  id: string;
  x: number;
  y: number;
}

interface FlyToBagPayload {
  imageUrl: string | null;
  productName: string;
  price?: number;
  subtitle?: string;
  sourceEl?: HTMLElement | null;
  sourcePoint?: { x: number; y: number };
}

interface WishlistLovePayload {
  imageUrl: string | null;
  productName: string;
  sourceEl?: HTMLElement | null;
  sourcePoint?: { x: number; y: number };
}

interface MotionState {
  flyingItems: FlyingBagItem[];
  bagCatchNonce: number;
  miniBagNotice: MiniBagNotice | null;
  lovePopup: WishlistLovePopup | null;
  heartCatchNonce: number;
  heartBursts: HeartBurstEvent[];
  triggerFlyToBag: (payload: FlyToBagPayload) => void;
  completeFlyItem: (id: string, notice: MiniBagNotice) => void;
  dismissMiniBagNotice: () => void;
  triggerWishlistLove: (payload: WishlistLovePayload) => void;
  dismissLovePopup: (id: string) => void;
  removeHeartBurst: (id: string) => void;
}

function getElementCenter(el?: HTMLElement | null): { x: number; y: number } | null {
  if (!el) return null;
  const rect = el.getBoundingClientRect();
  if (rect.width === 0 && rect.height === 0) return null;
  return {
    x: rect.left + rect.width / 2,
    y: rect.top + rect.height / 2,
  };
}

function getNavbarTargetCenter(selector: string): { x: number; y: number } {
  if (typeof document !== 'undefined') {
    const target = document.querySelector<HTMLElement>(selector);
    const center = getElementCenter(target);
    if (center) return center;
  }
  const vw = typeof window !== 'undefined' ? window.innerWidth : 1280;
  return { x: vw - 110, y: 40 };
}

let miniBagTimer: number | null = null;
let lovePopupTimer: number | null = null;

export const useMotionStore = create<MotionState>((set) => ({
  flyingItems: [],
  bagCatchNonce: 0,
  miniBagNotice: null,
  lovePopup: null,
  heartCatchNonce: 0,
  heartBursts: [],

  triggerFlyToBag: ({
    imageUrl,
    productName,
    price,
    subtitle,
    sourceEl,
    sourcePoint,
  }) => {
    const id = `fly-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    const reduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    const end = getNavbarTargetCenter('[data-nav-cart-target="true"]');

    if (reduced) {
      set((state) => ({
        bagCatchNonce: state.bagCatchNonce + 1,
        miniBagNotice: { id, imageUrl, productName, subtitle },
      }));
      if (miniBagTimer) window.clearTimeout(miniBagTimer);
      miniBagTimer = window.setTimeout(() => {
        set((state) =>
          state.miniBagNotice?.id === id ? { miniBagNotice: null } : state,
        );
      }, 2400);
      return;
    }

    const vw = typeof window !== 'undefined' ? window.innerWidth : 1280;
    const vh = typeof window !== 'undefined' ? window.innerHeight : 800;
    const start = sourcePoint ??
      getElementCenter(sourceEl) ?? { x: vw * 0.5, y: vh * 0.52 };

    set((state) => ({
      flyingItems: [
        ...state.flyingItems,
        {
          id,
          imageUrl,
          productName,
          price,
          startX: start.x,
          startY: start.y,
          endX: end.x,
          endY: end.y,
        },
      ],
    }));

    // Fallback cleanup in case RAF never completes (background tab)
    window.setTimeout(() => {
      set((state) => {
        if (!state.flyingItems.some((item) => item.id === id)) return state;
        return {
          flyingItems: state.flyingItems.filter((item) => item.id !== id),
          bagCatchNonce: state.bagCatchNonce + 1,
        };
      });
    }, 1100);
  },

  completeFlyItem: (id, notice) => {
    set((state) => ({
      flyingItems: state.flyingItems.filter((item) => item.id !== id),
      bagCatchNonce: state.bagCatchNonce + 1,
      miniBagNotice: notice,
    }));

    if (miniBagTimer) window.clearTimeout(miniBagTimer);
    miniBagTimer = window.setTimeout(() => {
      set((state) =>
        state.miniBagNotice?.id === notice.id ? { miniBagNotice: null } : state,
      );
    }, 2600);
  },

  dismissMiniBagNotice: () => {
    if (miniBagTimer) window.clearTimeout(miniBagTimer);
    set({ miniBagNotice: null });
  },

  triggerWishlistLove: ({ imageUrl, productName, sourceEl, sourcePoint }) => {
    const id = `love-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    const pt = sourcePoint ?? getElementCenter(sourceEl);

    set((state) => ({
      heartCatchNonce: state.heartCatchNonce + 1,
      lovePopup: { id, imageUrl, productName },
      heartBursts: pt
        ? [...state.heartBursts, { id, x: pt.x, y: pt.y }]
        : state.heartBursts,
    }));

    if (pt) {
      window.setTimeout(() => {
        set((state) => ({
          heartBursts: state.heartBursts.filter((b) => b.id !== id),
        }));
      }, 650);
    }

    if (lovePopupTimer) window.clearTimeout(lovePopupTimer);
    lovePopupTimer = window.setTimeout(() => {
      set((state) => (state.lovePopup?.id === id ? { lovePopup: null } : state));
    }, 1900);
  },

  dismissLovePopup: (id) => {
    set((state) => (state.lovePopup?.id === id ? { lovePopup: null } : state));
  },

  removeHeartBurst: (id) => {
    set((state) => ({
      heartBursts: state.heartBursts.filter((b) => b.id !== id),
    }));
  },
}));
