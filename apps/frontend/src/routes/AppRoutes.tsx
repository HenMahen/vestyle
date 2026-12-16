import { lazy, Suspense, useEffect } from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { VestyleWaveLoader } from '@/components/shared/VestyleWaveLoader';
import { AuthLayout } from '@/layouts/AuthLayout';
import { StorefrontLayout } from '@/layouts/StorefrontLayout';
import { CatalogPage } from '@/pages/CatalogPage';
import { GuestOnlyRoute, ProtectedRoute } from '@/routes/ProtectedRoute';

const OutfitsPage = lazy(() =>
  import('@/pages/OutfitsPage').then((m) => ({ default: m.OutfitsPage })),
);
const ProductDetailPage = lazy(() =>
  import('@/pages/ProductDetailPage').then((m) => ({
    default: m.ProductDetailPage,
  })),
);
const CartPage = lazy(() =>
  import('@/pages/CartPage').then((m) => ({ default: m.CartPage })),
);
const CheckoutPage = lazy(() =>
  import('@/pages/CheckoutPage').then((m) => ({ default: m.CheckoutPage })),
);
const OrdersPage = lazy(() =>
  import('@/pages/OrdersPage').then((m) => ({ default: m.OrdersPage })),
);
const AccountPage = lazy(() =>
  import('@/pages/AccountPage').then((m) => ({ default: m.AccountPage })),
);
const WishlistPage = lazy(() =>
  import('@/pages/WishlistPage').then((m) => ({ default: m.WishlistPage })),
);
const LoginPage = lazy(() =>
  import('@/pages/auth/LoginPage').then((m) => ({ default: m.LoginPage })),
);
const AdminLoginPage = lazy(() =>
  import('@/pages/auth/AdminLoginPage').then((m) => ({
    default: m.AdminLoginPage,
  })),
);
const RegisterPage = lazy(() =>
  import('@/pages/auth/RegisterPage').then((m) => ({
    default: m.RegisterPage,
  })),
);
const ForgotPasswordPage = lazy(() =>
  import('@/pages/auth/ForgotPasswordPage').then((m) => ({
    default: m.ForgotPasswordPage,
  })),
);
const ResetPasswordPage = lazy(() =>
  import('@/pages/auth/ResetPasswordPage').then((m) => ({
    default: m.ResetPasswordPage,
  })),
);

const AdminLayout = lazy(() =>
  import('@/layouts/AdminLayout').then((m) => ({ default: m.AdminLayout })),
);
const AdminDashboardPage = lazy(() =>
  import('@/pages/admin/AdminDashboardPage').then((m) => ({
    default: m.AdminDashboardPage,
  })),
);
const AdminProductsPage = lazy(() =>
  import('@/pages/admin/AdminProductsPage').then((m) => ({
    default: m.AdminProductsPage,
  })),
);
const AdminInventoryPage = lazy(() =>
  import('@/pages/admin/AdminInventoryPage').then((m) => ({
    default: m.AdminInventoryPage,
  })),
);
const AdminOrdersPage = lazy(() =>
  import('@/pages/admin/AdminOrdersPage').then((m) => ({
    default: m.AdminOrdersPage,
  })),
);
const AdminCustomersPage = lazy(() =>
  import('@/pages/admin/AdminCustomersPage').then((m) => ({
    default: m.AdminCustomersPage,
  })),
);
const AdminOutfitsPage = lazy(() =>
  import('@/pages/admin/AdminOutfitsPage').then((m) => ({
    default: m.AdminOutfitsPage,
  })),
);
const AdminReviewsPage = lazy(() =>
  import('@/pages/admin/AdminReviewsPage').then((m) => ({
    default: m.AdminReviewsPage,
  })),
);
const AdminReportsPage = lazy(() =>
  import('@/pages/admin/AdminReportsPage').then((m) => ({
    default: m.AdminReportsPage,
  })),
);
const AdminSettingsPage = lazy(() =>
  import('@/pages/admin/AdminSettingsPage').then((m) => ({
    default: m.AdminSettingsPage,
  })),
);

const STATIC_ROUTE_TITLES: Record<string, string> = {
  '/': 'VESTYLE | Contemporary Wardrobe',
  '/categories/tops': 'Tops | VESTYLE',
  '/categories/bottoms': 'Bottoms | VESTYLE',
  '/categories/shoes': 'Shoes | VESTYLE',
  '/categories/accessories': 'Accessories | VESTYLE',
  '/outfits': 'Try the Look | VESTYLE',
  '/wishlist': 'Wishlist | VESTYLE',
  '/cart': 'Shopping Bag | VESTYLE',
  '/checkout': 'Checkout | VESTYLE',
  '/orders': 'My Orders | VESTYLE',
  '/account': 'My Account | VESTYLE',
  '/login': 'Sign In | VESTYLE',
  '/register': 'Create Account | VESTYLE',
  '/forgot-password': 'Forgot Password | VESTYLE',
  '/reset-password': 'Reset Password | VESTYLE',
  '/admin/login': 'Admin Sign In | VESTYLE',
  '/admin/dashboard': 'Admin Dashboard | VESTYLE',
  '/admin/products': 'Products | VESTYLE Admin',
  '/admin/inventory': 'Inventory | VESTYLE Admin',
  '/admin/orders': 'Orders | VESTYLE Admin',
  '/admin/customers': 'Customers | VESTYLE Admin',
  '/admin/outfits': 'Outfits | VESTYLE Admin',
  '/admin/reviews': 'Reviews | VESTYLE Admin',
  '/admin/reports': 'Sales & Reports | VESTYLE Admin',
  '/admin/settings': 'Store Settings | VESTYLE Admin',
};

function RouteTitleSync() {
  const location = useLocation();

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });

    const exact = STATIC_ROUTE_TITLES[location.pathname];
    if (exact) {
      document.title = exact;
      return;
    }
    if (location.pathname.startsWith('/products/')) {
      return;
    }
    document.title = 'VESTYLE';
  }, [location.pathname]);

  return null;
}

function PageLoadingFallback({ label = 'Loading page...' }: { label?: string }) {
  return (
    <div
      role="status"
      aria-label={label}
      className="flex min-h-[60vh] flex-col items-center justify-center px-4 text-center"
    >
      <VestyleWaveLoader label={label} />
    </div>
  );
}

export function AppRoutes() {
  return (
    <>
      <RouteTitleSync />
      <Routes>
        <Route
          path="/"
          element={
            <StorefrontLayout>
              <CatalogPage />
            </StorefrontLayout>
          }
        />
        <Route
          path="/categories/:subcategorySlug"
          element={
            <StorefrontLayout>
              <CatalogPage />
            </StorefrontLayout>
          }
        />
        <Route
          path="/outfits"
          element={
            <StorefrontLayout>
              <Suspense fallback={<PageLoadingFallback label="Loading Try the Look..." />}>
                <OutfitsPage />
              </Suspense>
            </StorefrontLayout>
          }
        />
        <Route
          path="/products/:slug"
          element={
            <StorefrontLayout>
              <Suspense fallback={<PageLoadingFallback label="Loading product details..." />}>
                <ProductDetailPage />
              </Suspense>
            </StorefrontLayout>
          }
        />

        <Route
          path="/login"
          element={
            <GuestOnlyRoute>
              <AuthLayout>
                <Suspense fallback={<PageLoadingFallback label="Loading sign in..." />}>
                  <LoginPage />
                </Suspense>
              </AuthLayout>
            </GuestOnlyRoute>
          }
        />
        <Route
          path="/admin/login"
          element={
            <GuestOnlyRoute>
              <AuthLayout>
                <Suspense fallback={<PageLoadingFallback label="Loading admin sign in..." />}>
                  <AdminLoginPage />
                </Suspense>
              </AuthLayout>
            </GuestOnlyRoute>
          }
        />
        <Route
          path="/register"
          element={
            <GuestOnlyRoute>
              <AuthLayout>
                <Suspense fallback={<PageLoadingFallback label="Loading registration..." />}>
                  <RegisterPage />
                </Suspense>
              </AuthLayout>
            </GuestOnlyRoute>
          }
        />
        <Route
          path="/forgot-password"
          element={
            <AuthLayout>
              <Suspense fallback={<PageLoadingFallback label="Loading password reset..." />}>
                <ForgotPasswordPage />
              </Suspense>
            </AuthLayout>
          }
        />
        <Route
          path="/reset-password"
          element={
            <AuthLayout>
              <Suspense fallback={<PageLoadingFallback label="Loading password reset..." />}>
                <ResetPasswordPage />
              </Suspense>
            </AuthLayout>
          }
        />

        <Route
          path="/wishlist"
          element={
            <ProtectedRoute allowedRoles={['CUSTOMER']}>
              <StorefrontLayout surfaceTone="ivory">
                <Suspense fallback={<PageLoadingFallback label="Loading wishlist..." />}>
                  <WishlistPage />
                </Suspense>
              </StorefrontLayout>
            </ProtectedRoute>
          }
        />

        <Route
          path="/cart"
          element={
            <ProtectedRoute allowedRoles={['CUSTOMER']}>
              <StorefrontLayout surfaceTone="gallery">
                <Suspense fallback={<PageLoadingFallback label="Loading shopping bag..." />}>
                  <CartPage />
                </Suspense>
              </StorefrontLayout>
            </ProtectedRoute>
          }
        />

        <Route
          path="/checkout"
          element={
            <ProtectedRoute allowedRoles={['CUSTOMER']}>
              <Suspense fallback={<PageLoadingFallback label="Loading checkout..." />}>
                <CheckoutPage />
              </Suspense>
            </ProtectedRoute>
          }
        />

        <Route
          path="/orders"
          element={
            <ProtectedRoute allowedRoles={['CUSTOMER']}>
              <StorefrontLayout surfaceTone="ivory">
                <Suspense fallback={<PageLoadingFallback label="Loading orders..." />}>
                  <OrdersPage />
                </Suspense>
              </StorefrontLayout>
            </ProtectedRoute>
          }
        />

        <Route
          path="/account"
          element={
            <ProtectedRoute>
              <StorefrontLayout surfaceTone="ivory">
                <Suspense fallback={<PageLoadingFallback label="Loading account..." />}>
                  <AccountPage />
                </Suspense>
              </StorefrontLayout>
            </ProtectedRoute>
          }
        />

        <Route
          path="/admin"
          element={<Navigate to="/admin/dashboard" replace />}
        />
        <Route
          path="/admin/dashboard"
          element={
            <ProtectedRoute allowedRoles={['ADMIN']}>
              <Suspense fallback={<PageLoadingFallback label="Loading Admin Studio..." />}>
                <AdminLayout>
                  <AdminDashboardPage />
                </AdminLayout>
              </Suspense>
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/products"
          element={
            <ProtectedRoute allowedRoles={['ADMIN']}>
              <Suspense fallback={<PageLoadingFallback label="Loading Admin Studio..." />}>
                <AdminLayout>
                  <AdminProductsPage />
                </AdminLayout>
              </Suspense>
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/inventory"
          element={
            <ProtectedRoute allowedRoles={['ADMIN']}>
              <Suspense fallback={<PageLoadingFallback label="Loading Admin Studio..." />}>
                <AdminLayout>
                  <AdminInventoryPage />
                </AdminLayout>
              </Suspense>
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/orders"
          element={
            <ProtectedRoute allowedRoles={['ADMIN']}>
              <Suspense fallback={<PageLoadingFallback label="Loading Admin Studio..." />}>
                <AdminLayout>
                  <AdminOrdersPage />
                </AdminLayout>
              </Suspense>
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/customers"
          element={
            <ProtectedRoute allowedRoles={['ADMIN']}>
              <Suspense fallback={<PageLoadingFallback label="Loading Admin Studio..." />}>
                <AdminLayout>
                  <AdminCustomersPage />
                </AdminLayout>
              </Suspense>
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/outfits"
          element={
            <ProtectedRoute allowedRoles={['ADMIN']}>
              <Suspense fallback={<PageLoadingFallback label="Loading Admin Studio..." />}>
                <AdminLayout>
                  <AdminOutfitsPage />
                </AdminLayout>
              </Suspense>
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/reviews"
          element={
            <ProtectedRoute allowedRoles={['ADMIN']}>
              <Suspense fallback={<PageLoadingFallback label="Loading Admin Studio..." />}>
                <AdminLayout>
                  <AdminReviewsPage />
                </AdminLayout>
              </Suspense>
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/reports"
          element={
            <ProtectedRoute allowedRoles={['ADMIN']}>
              <Suspense fallback={<PageLoadingFallback label="Loading Admin Studio..." />}>
                <AdminLayout>
                  <AdminReportsPage />
                </AdminLayout>
              </Suspense>
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/settings"
          element={
            <ProtectedRoute allowedRoles={['ADMIN']}>
              <Suspense fallback={<PageLoadingFallback label="Loading Admin Studio..." />}>
                <AdminLayout>
                  <AdminSettingsPage />
                </AdminLayout>
              </Suspense>
            </ProtectedRoute>
          }
        />

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </>
  );
}
