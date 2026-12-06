import { create } from 'zustand';
import {
  setAccessToken,
  setUnauthorizedHandler,
} from '@/services/api-client';
import {
  fetchCurrentUser,
  logoutUser,
  refreshAccessToken,
} from '@/services/auth.service';
import type { AuthUser } from '@/types/auth.types';

export type AuthStatus = 'idle' | 'loading' | 'authenticated' | 'unauthenticated';

interface AuthState {
  user: AuthUser | null;
  status: AuthStatus;
  initializeSession: () => Promise<void>;
  setAuthenticated: (user: AuthUser, accessToken: string) => void;
  setUser: (user: AuthUser) => void;
  clearSession: () => void;
  logout: () => Promise<void>;
}

export const useAuthStore = create<AuthState>((set, get) => {
  setUnauthorizedHandler(() => {
    setAccessToken(null);
    set({ user: null, status: 'unauthenticated' });
  });

  return {
    user: null,
    status: 'idle',

    initializeSession: async () => {
      if (get().status !== 'idle') {
        return;
      }

      set({ status: 'loading' });

      try {
        const { accessToken } = await refreshAccessToken();
        setAccessToken(accessToken);
        const user = await fetchCurrentUser();
        set({ user, status: 'authenticated' });
      } catch {
        setAccessToken(null);
        set({ user: null, status: 'unauthenticated' });
      }
    },

    setAuthenticated: (user, accessToken) => {
      setAccessToken(accessToken);
      set({ user, status: 'authenticated' });
    },

    setUser: (user) => {
      set({ user });
    },

    clearSession: () => {
      setAccessToken(null);
      set({ user: null, status: 'unauthenticated' });
    },

    logout: async () => {
      try {
        await logoutUser();
      } catch {
        // Always clear client session state even if network logout fails.
      } finally {
        setAccessToken(null);
        set({ user: null, status: 'unauthenticated' });
      }
    },
  };
});
