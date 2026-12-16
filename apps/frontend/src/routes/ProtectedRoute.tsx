import type { ReactNode } from 'react';
import { Link, Navigate, useLocation } from 'react-router-dom';
import { StorefrontLayout } from '@/layouts/StorefrontLayout';
import { useAuthStore } from '@/stores/auth.store';
import type { UserRole } from '@/types/auth.types';

interface ProtectedRouteProps {
  children: ReactNode;
  allowedRoles?: UserRole[];
}

export function ProtectedRoute({
  children,
  allowedRoles,
}: ProtectedRouteProps) {
  const location = useLocation();
  const status = useAuthStore((state) => state.status);
  const user = useAuthStore((state) => state.user);

  if (status === 'idle' || status === 'loading') {
    return (
      <StorefrontLayout>
        <div
          role="status"
          className="mx-auto max-w-[1440px] px-4 py-16 text-[14px] text-on-surface-variant sm:px-8 lg:px-12"
        >
          Verifying your session...
        </div>
      </StorefrontLayout>
    );
  }

  if (!user) {
    const isAdminOnlyRoute =
      Boolean(allowedRoles?.includes('ADMIN')) &&
      !allowedRoles?.includes('CUSTOMER');
    return (
      <Navigate
        to={isAdminOnlyRoute ? '/admin/login' : '/login'}
        replace
        state={{ from: location.pathname }}
      />
    );
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return (
      <StorefrontLayout surfaceTone="ivory">
        <section
          aria-labelledby="forbidden-heading"
          className="mx-auto max-w-xl px-4 py-16 sm:px-8"
        >
          <div className="border border-outline bg-surface-container-lowest p-8">
            <p className="text-[11px] font-medium uppercase tracking-[1.2px] text-primary">
              Permissions
            </p>
            <h1
              id="forbidden-heading"
              className="mt-1 font-headline text-[32px] font-medium text-on-surface"
            >
              Access Restricted
            </h1>
            <p className="mt-3 text-[14px] leading-[1.6] text-on-surface-variant">
              Your account role ({user.role}) does not have permission to open
              this area.
            </p>
            <div className="mt-6">
              <Link
                to="/account"
                className="inline-flex min-h-11 items-center justify-center bg-primary px-6 py-2.5 text-[12px] font-medium uppercase tracking-[0.08em] text-on-primary transition-colors duration-150 hover:bg-secondary"
              >
                Go to My Account
              </Link>
            </div>
          </div>
        </section>
      </StorefrontLayout>
    );
  }

  return <>{children}</>;
}

interface GuestOnlyRouteProps {
  children: ReactNode;
}

export function GuestOnlyRoute({ children }: GuestOnlyRouteProps) {
  const status = useAuthStore((state) => state.status);
  const user = useAuthStore((state) => state.user);

  if (status === 'authenticated' && user) {
    return (
      <Navigate
        to={user.role === 'ADMIN' ? '/admin' : '/account'}
        replace
      />
    );
  }

  return <>{children}</>;
}
