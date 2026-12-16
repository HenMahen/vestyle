import { useEffect } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { BrowserRouter } from 'react-router-dom';
import { OpeningCurtain } from '@/components/shared/OpeningCurtain';
import { RouteTransitionCurtain } from '@/components/shared/RouteTransitionCurtain';
import { AppRoutes } from '@/routes/AppRoutes';
import { useAuthStore } from '@/stores/auth.store';
import { useCartStore } from '@/stores/cart.store';
import { useWishlistStore } from '@/stores/wishlist.store';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      refetchOnWindowFocus: false,
    },
  },
});

export function App() {
  const initializeSession = useAuthStore((state) => state.initializeSession);
  const user = useAuthStore((state) => state.user);
  const loadCartForUser = useCartStore((state) => state.loadForUser);
  const clearCart = useCartStore((state) => state.clearInMemory);
  const loadWishlistForUser = useWishlistStore((state) => state.loadForUser);
  const clearWishlist = useWishlistStore((state) => state.clearInMemory);

  useEffect(() => {
    void initializeSession();
  }, [initializeSession]);

  useEffect(() => {
    if (user && user.role === 'CUSTOMER') {
      loadCartForUser(user.id);
      loadWishlistForUser(user.id);
    } else {
      clearCart();
      clearWishlist();
    }
  }, [user, loadCartForUser, clearCart, loadWishlistForUser, clearWishlist]);

  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <OpeningCurtain />
        <RouteTransitionCurtain />
        <AppRoutes />
      </BrowserRouter>
    </QueryClientProvider>
  );
}

export default App;
