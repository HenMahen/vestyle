import { useEffect, useState, type ReactNode } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { ToastContainer } from '@/components/shared/ToastContainer';
import { useAuthStore } from '@/stores/auth.store';

interface AdminLayoutProps {
  children: ReactNode;
}

const ADMIN_NAV_ITEMS = [
  { label: 'Dashboard', to: '/admin/dashboard', icon: 'dashboard' },
  { label: 'Products', to: '/admin/products', icon: 'checkroom' },
  { label: 'Inventory', to: '/admin/inventory', icon: 'inventory_2' },
  { label: 'Orders', to: '/admin/orders', icon: 'receipt_long' },
  { label: 'Customers', to: '/admin/customers', icon: 'group' },
  { label: 'Outfits', to: '/admin/outfits', icon: 'style' },
  { label: 'Reviews', to: '/admin/reviews', icon: 'rate_review' },
  { label: 'Sales & Reports', to: '/admin/reports', icon: 'bar_chart' },
  { label: 'Settings', to: '/admin/settings', icon: 'settings' },
];

export function AdminLayout({ children }: AdminLayoutProps) {
  const navigate = useNavigate();
  const user = useAuthStore((state) => state.user);
  const logout = useAuthStore((state) => state.logout);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    if (!mobileMenuOpen) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        setMobileMenuOpen(false);
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mobileMenuOpen]);

  async function handleLogout() {
    await logout();
    navigate('/admin/login', { replace: true });
  }

  return (
    <div className="min-h-screen flex flex-col bg-surface text-on-surface lg:flex-row">
      {/* Mobile Header */}
      <div className="flex h-16 items-center justify-between border-b border-outline bg-surface-container-lowest px-4 lg:hidden">
        <div>
          <Link
            to="/admin/dashboard"
            className="block font-headline text-[24px] font-medium uppercase leading-none tracking-[0.16em] text-on-surface"
          >
            VESTYLE
          </Link>
          <span className="mt-0.5 block text-[10px] font-medium uppercase tracking-[1.2px] text-primary">
            Admin Console
          </span>
        </div>

        <button
          type="button"
          onClick={() => setMobileMenuOpen((prev) => !prev)}
          aria-expanded={mobileMenuOpen}
          aria-label="Toggle admin navigation"
          className="inline-flex h-11 w-11 items-center justify-center border border-outline bg-surface-container-lowest text-on-surface transition-colors duration-150 hover:border-on-surface"
        >
          <span
            className="material-symbols-outlined text-[22px]"
            aria-hidden="true"
          >
            {mobileMenuOpen ? 'close' : 'menu'}
          </span>
        </button>
      </div>

      {/* Editorial Admin Sidebar matching docs/design-reference/admin/*.html */}
      <aside
        aria-label="Admin navigation"
        className={`${
          mobileMenuOpen ? 'flex' : 'hidden'
        } w-full shrink-0 flex-col justify-between border-b border-outline bg-surface-container-lowest lg:flex lg:w-64 lg:border-b-0 lg:border-r`}
      >
        <div>
          <div className="hidden border-b border-outline px-6 py-6 lg:block">
            <Link
              to="/admin/dashboard"
              className="block font-headline text-[28px] font-medium uppercase leading-tight tracking-[0.16em] text-on-surface transition-colors duration-150 hover:text-primary"
            >
              VESTYLE
            </Link>
            <span className="mt-0.5 block text-[11px] font-medium uppercase tracking-[1.2px] text-primary">
              Admin Console
            </span>
          </div>

          <nav className="flex flex-col gap-1 p-4">
            {ADMIN_NAV_ITEMS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={() => setMobileMenuOpen(false)}
                className={({ isActive }) =>
                  `inline-flex min-h-11 items-center gap-2.5 px-4 py-2.5 text-[13px] font-medium uppercase tracking-[0.06em] whitespace-nowrap transition-colors duration-150 ${
                    isActive
                      ? 'bg-primary text-on-primary'
                      : 'text-on-surface hover:bg-surface-container-low'
                  }`
                }
              >
                <span
                  className="material-symbols-outlined text-[18px]"
                  aria-hidden="true"
                >
                  {item.icon}
                </span>
                <span>{item.label}</span>
              </NavLink>
            ))}
          </nav>
        </div>

        <div className="flex flex-col gap-3 border-t border-outline p-6">
          <div className="flex flex-col">
            <span className="text-[11px] font-medium uppercase tracking-[1.1px] text-on-surface-variant">
              Signed in as
            </span>
            <span className="mt-0.5 truncate text-[14px] text-on-surface">
              {user?.name || 'Store Admin'}
            </span>
            <span className="truncate text-[12px] text-on-surface-variant">
              {user?.email}
            </span>
          </div>

          <Link
            to="/"
            className="inline-flex min-h-10 items-center gap-1.5 text-[11px] font-medium uppercase tracking-[1.1px] text-on-surface-variant transition-colors duration-150 hover:text-primary"
          >
            <span
              className="material-symbols-outlined text-[16px]"
              aria-hidden="true"
            >
              open_in_new
            </span>
            <span>View Storefront</span>
          </Link>

          <button
            type="button"
            onClick={() => void handleLogout()}
            className="inline-flex min-h-11 w-full items-center justify-center gap-1.5 border border-outline bg-surface-container-lowest px-4 py-2 text-[12px] font-medium uppercase tracking-[0.06em] text-on-surface transition-colors duration-150 hover:border-error hover:text-error"
          >
            <span
              className="material-symbols-outlined text-[16px]"
              aria-hidden="true"
            >
              logout
            </span>
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      <main className="min-w-0 flex-1 bg-surface">{children}</main>

      <ToastContainer />
    </div>
  );
}
