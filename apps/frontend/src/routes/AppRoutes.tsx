import { lazy, Suspense } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { AuthLayout } from '@/layouts/AuthLayout';
import { StorefrontLayout } from '@/layouts/StorefrontLayout';
import { AccountPage } from '@/pages/AccountPage';
import { CartPage } from '@/pages/CartPage';
import { CatalogPage } from '@/pages/CatalogPage';
import { CheckoutPage } from '@/pages/CheckoutPage';
import { OrdersPage } from '@/pages/OrdersPage';
import { OutfitsPage } from '@/pages/OutfitsPage';
import { ProductDetailPage } from '@/pages/ProductDetailPage';
import { WishlistPage } from '@/pages/WishlistPage';
import { AdminLoginPage } from '@/pages/auth/AdminLoginPage';
import { ForgotPasswordPage } from '@/pages/auth/ForgotPasswordPage';
import { LoginPage } from '@/pages/auth/LoginPage';
import { RegisterPage } from '@/pages/auth/RegisterPage';
import { ResetPasswordPage } from '@/pages/auth/ResetPasswordPage';
import { GuestOnlyRoute, ProtectedRoute } from '@/routes/ProtectedRoute';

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

function AdminLoadingFallback() {
  return (
    <div
      role="status"
      className="flex min-h-screen flex-col items-center justify-center gap-4 bg-surface px-4 text-center"
    >
      <span className="font-headline text-[22px] font-bold uppercase tracking-[0.22em] text-on-surface">
        VESTYLE
      </span>
      <div className="h-[2px] w-40 overflow-hidden rounded-full bg-outline">
        <div className="boutique-shimmer h-full w-full bg-primary" />
      </div>
      <span className="text-[11px] font-medium uppercase tracking-[0.14em] text-on-surface-variant">
        Loading Admin Studio...
      </span>
    </div>
  );
}

export function AppRoutes() {
  return (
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
            <OutfitsPage />
          </StorefrontLayout>
        }
      />
      <Route
        path="/products/:slug"
        element={
          <StorefrontLayout>
            <ProductDetailPage />
          </StorefrontLayout>
        }
      />

      <Route
        path="/login"
        element={
          <GuestOnlyRoute>
            <AuthLayout>
              <LoginPage />
            </AuthLayout>
          </GuestOnlyRoute>
        }
      />
      <Route
        path="/admin/login"
        element={
          <GuestOnlyRoute>
            <AuthLayout>
              <AdminLoginPage />
            </AuthLayout>
          </GuestOnlyRoute>
        }
      />
      <Route
        path="/register"
        element={
          <GuestOnlyRoute>
            <AuthLayout>
              <RegisterPage />
            </AuthLayout>
          </GuestOnlyRoute>
        }
      />
      <Route
        path="/forgot-password"
        element={
          <AuthLayout>
            <ForgotPasswordPage />
          </AuthLayout>
        }
      />
      <Route
        path="/reset-password"
        element={
          <AuthLayout>
            <ResetPasswordPage />
          </AuthLayout>
        }
      />

      <Route
        path="/wishlist"
        element={
          <ProtectedRoute allowedRoles={['CUSTOMER']}>
            <StorefrontLayout surfaceTone="ivory">
              <WishlistPage />
            </StorefrontLayout>
          </ProtectedRoute>
        }
      />

      <Route
        path="/cart"
        element={
          <ProtectedRoute allowedRoles={['CUSTOMER']}>
            <StorefrontLayout surfaceTone="gallery">
              <CartPage />
            </StorefrontLayout>
          </ProtectedRoute>
        }
      />

      <Route
        path="/checkout"
        element={
          <ProtectedRoute allowedRoles={['CUSTOMER']}>
            <CheckoutPage />
          </ProtectedRoute>
        }
      />

      <Route
        path="/orders"
        element={
          <ProtectedRoute allowedRoles={['CUSTOMER']}>
            <StorefrontLayout surfaceTone="ivory">
              <OrdersPage />
            </StorefrontLayout>
          </ProtectedRoute>
        }
      />

      <Route
        path="/account"
        element={
          <ProtectedRoute>
            <StorefrontLayout surfaceTone="ivory">
              <AccountPage />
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
            <Suspense fallback={<AdminLoadingFallback />}>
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
            <Suspense fallback={<AdminLoadingFallback />}>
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
            <Suspense fallback={<AdminLoadingFallback />}>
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
            <Suspense fallback={<AdminLoadingFallback />}>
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
            <Suspense fallback={<AdminLoadingFallback />}>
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
            <Suspense fallback={<AdminLoadingFallback />}>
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
            <Suspense fallback={<AdminLoadingFallback />}>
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
            <Suspense fallback={<AdminLoadingFallback />}>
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
            <Suspense fallback={<AdminLoadingFallback />}>
              <AdminLayout>
                <AdminSettingsPage />
              </AdminLayout>
            </Suspense>
          </ProtectedRoute>
        }
      />

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
