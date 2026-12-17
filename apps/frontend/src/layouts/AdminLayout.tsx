import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { ToastContainer } from '@/components/shared/ToastContainer';
import { useAuthStore } from '@/stores/auth.store';

interface AdminLayoutProps {
  children: ReactNode;
}

const ADMIN_NAV_GROUPS = [
  {
    heading: 'Operations',
    items: [
      { label: 'Dashboard', to: '/admin/dashboard', icon: 'dashboard' },
      { label: 'Orders', to: '/admin/orders', icon: 'receipt_long' },
      { label: 'Sales & Reports', to: '/admin/reports', icon: 'bar_chart' },
    ],
  },
  {
    heading: 'Catalog',
    items: [
      { label: 'Products', to: '/admin/products', icon: 'checkroom' },
      { label: 'Inventory', to: '/admin/inventory', icon: 'inventory_2' },
      { label: 'Outfits', to: '/admin/outfits', icon: 'style' },
      { label: 'Reviews', to: '/admin/reviews', icon: 'rate_review' },
    ],
  },
  {
    heading: 'Management',
    items: [
      { label: 'Customers', to: '/admin/customers', icon: 'group' },
      { label: 'Settings', to: '/admin/settings', icon: 'settings' },
    ],
  },
];

export function AdminLayout({ children }: AdminLayoutProps) {
  const navigate = useNavigate();
  const user = useAuthStore((state) => state.user);
  const logout = useAuthStore((state) => state.logout);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const mobileMenuTriggerRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (!mobileMenuOpen) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        setMobileMenuOpen(false);
        mobileMenuTriggerRef.current?.focus();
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
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[250] focus:rounded-full focus:bg-primary focus:px-4 focus:py-2 focus:text-[13px] focus:font-medium focus:text-on-primary focus:shadow-lg"
      >
        Skip to content
      </a>

      {/* Mobile header */}
      <div className="flex h-16 items-center justify-between border-b border-outline bg-surface-container-lowest px-4 lg:hidden">
        <div>
          <Link
            to="/admin/dashboard"
            className="inline-flex items-center gap-2 font-headline text-[22px] font-bold uppercase leading-none tracking-[0.16em] text-on-surface"
          >
            <img
              src="/images/brand/vestyle-logo.png"
              alt=""
              width={26}
              height={26}
              aria-hidden="true"
              className="h-6 w-6 shrink-0 object-contain"
            />
            <span>VESTYLE</span>
          </Link>
          <span className="mt-0.5 block text-[10px] font-medium uppercase tracking-[1.2px] text-primary">
            Admin Console
          </span>
        </div>

        <button
          ref={mobileMenuTriggerRef}
          type="button"
          onClick={() => setMobileMenuOpen((prev) => !prev)}
          aria-expanded={mobileMenuOpen}
          aria-controls="admin-sidebar-nav"
          aria-label={mobileMenuOpen ? 'Close admin navigation' : 'Open admin navigation'}
          className="inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-outline-variant bg-surface-container-lowest px-3.5 text-[12px] font-medium text-on-surface transition-colors duration-150 hover:border-on-surface"
        >
          <span
            className="material-symbols-outlined text-[20px]"
            aria-hidden="true"
          >
            {mobileMenuOpen ? 'close' : 'menu'}
          </span>
          <span>{mobileMenuOpen ? 'Close' : 'Menu'}</span>
        </button>
      </div>

      {/* Grouped admin sidebar navigation */}
      <aside
        id="admin-sidebar-nav"
        aria-label="Admin navigation"
        className={`${
          mobileMenuOpen ? 'flex' : 'hidden'
        } w-full shrink-0 flex-col justify-between border-b border-outline bg-surface-container-lowest lg:flex lg:w-64 lg:border-b-0 lg:border-r`}
      >
        <div>
          <div className="hidden border-b border-outline px-6 py-6 lg:block">
            <Link
              to="/admin/dashboard"
              className="inline-flex items-center gap-2.5 font-headline text-[24px] font-bold uppercase leading-tight tracking-[0.16em] text-on-surface transition-colors duration-150 hover:text-primary"
            >
              <img
                src="/images/brand/vestyle-logo.png"
                alt=""
                width={30}
                height={30}
                aria-hidden="true"
                className="h-7 w-7 shrink-0 object-contain"
              />
              <span>VESTYLE</span>
            </Link>
            <span className="mt-0.5 block text-[11px] font-medium uppercase tracking-[1.2px] text-primary">
              Admin Console
            </span>
          </div>

          <nav className="flex flex-col gap-5 p-4">
            {ADMIN_NAV_GROUPS.map((group) => (
              <div key={group.heading} className="flex flex-col gap-1">
                <span className="px-4 pb-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-on-surface-variant">
                  {group.heading}
                </span>
                {group.items.map((item) => (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    onClick={() => setMobileMenuOpen(false)}
                    className={({ isActive }) =>
                      `inline-flex min-h-11 items-center gap-2.5 rounded-lg px-4 py-2.5 text-[13px] whitespace-nowrap transition-colors duration-150 ${
                        isActive
                          ? 'bg-primary font-semibold text-on-primary'
                          : 'font-medium text-on-surface hover:bg-surface-container-low'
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
              </div>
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

      <main id="main-content" tabIndex={-1} className="min-w-0 flex-1 bg-surface focus:outline-none">
        {children}
      </main>

      <ToastContainer />
    </div>
  );
}
