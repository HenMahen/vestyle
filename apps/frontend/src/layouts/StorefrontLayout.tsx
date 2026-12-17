import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { StorefrontMotionOverlay } from '@/components/shared/StorefrontMotionOverlay';
import { ToastContainer } from '@/components/shared/ToastContainer';
import { useAuthStore } from '@/stores/auth.store';
import { useCartStore } from '@/stores/cart.store';
import { useMotionStore } from '@/stores/motion.store';
import { useToastStore } from '@/stores/toast.store';
import { useWishlistStore } from '@/stores/wishlist.store';

interface StorefrontLayoutProps {
  children: ReactNode;
  surfaceTone?: 'gallery' | 'ivory';
}

const NAV_LINKS = [
  { label: 'Home', to: '/' },
  { label: 'Try the Look', to: '/outfits' },
  { label: 'Tops', to: '/categories/tops' },
  { label: 'Bottoms', to: '/categories/bottoms' },
  { label: 'Shoes', to: '/categories/shoes' },
  { label: 'Accessories', to: '/categories/accessories' },
];

export function StorefrontLayout({
  children,
  surfaceTone = 'gallery',
}: StorefrontLayoutProps) {
  const navigate = useNavigate();
  const location = useLocation();
  const user = useAuthStore((state) => state.user);
  const status = useAuthStore((state) => state.status);
  const logout = useAuthStore((state) => state.logout);
  const cartItems = useCartStore((state) => state.items);
  const wishlistItems = useWishlistStore((state) => state.items);
  const bagCatchNonce = useMotionStore((state) => state.bagCatchNonce);
  const heartCatchNonce = useMotionStore((state) => state.heartCatchNonce);
  const pushToast = useToastStore((state) => state.pushToast);

  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [isMobileNavOpen, setIsMobileNavOpen] = useState(false);
  const [isAccountMenuOpen, setIsAccountMenuOpen] = useState(false);
  const [isSigningOut, setIsSigningOut] = useState(false);
  const [bagBouncing, setBagBouncing] = useState(false);
  const [heartBouncing, setHeartBouncing] = useState(false);
  const accountMenuRef = useRef<HTMLDivElement | null>(null);
  const mobileNavTriggerRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (bagCatchNonce === 0) return;
    setBagBouncing(true);
    const t = window.setTimeout(() => setBagBouncing(false), 460);
    return () => window.clearTimeout(t);
  }, [bagCatchNonce]);

  useEffect(() => {
    if (heartCatchNonce === 0) return;
    setHeartBouncing(true);
    const t = window.setTimeout(() => setHeartBouncing(false), 460);
    return () => window.clearTimeout(t);
  }, [heartCatchNonce]);

  const cartCount = cartItems.reduce((sum, item) => sum + item.quantity, 0);
  const isHome = location.pathname === '/' && !location.search;
  const isWishlist = location.pathname === '/wishlist';
  const isCart = location.pathname === '/cart';
  const isOrders = location.pathname === '/orders';
  const isAccount = location.pathname === '/account';

  useEffect(() => {
    if (!isSearchOpen) return;
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setIsSearchOpen(false);
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isSearchOpen]);

  useEffect(() => {
    setIsAccountMenuOpen(false);
    setIsMobileNavOpen(false);
  }, [location.pathname, location.search]);

  useEffect(() => {
    if (!isMobileNavOpen) return;
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setIsMobileNavOpen(false);
        mobileNavTriggerRef.current?.focus();
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isMobileNavOpen]);

  useEffect(() => {
    if (!isAccountMenuOpen) return;
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setIsAccountMenuOpen(false);
      }
    }
    function onPointerDown(event: MouseEvent) {
      if (
        accountMenuRef.current &&
        !accountMenuRef.current.contains(event.target as Node)
      ) {
        setIsAccountMenuOpen(false);
      }
    }
    window.addEventListener('keydown', onKeyDown);
    document.addEventListener('mousedown', onPointerDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('mousedown', onPointerDown);
    };
  }, [isAccountMenuOpen]);

  async function handleQuickLogout() {
    setIsSigningOut(true);
    try {
      await logout();
      setIsAccountMenuOpen(false);
      pushToast('Signed out successfully.', 'info');
      navigate('/', { replace: true });
    } finally {
      setIsSigningOut(false);
    }
  }

  function handleSearchSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmed = searchTerm.trim();
    if (trimmed) {
      navigate(`/?search=${encodeURIComponent(trimmed)}`);
    } else {
      navigate('/');
    }
    setIsSearchOpen(false);
  }

  return (
    <div
      className={`flex min-h-screen flex-col text-on-surface ${
        surfaceTone === 'ivory' ? 'bg-surface' : 'bg-surface-container-lowest'
      }`}
    >
      {/* Skip to main content link for keyboard navigation */}
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[250] focus:rounded-full focus:bg-primary focus:px-4 focus:py-2 focus:text-[13px] focus:font-medium focus:text-on-primary focus:shadow-lg"
      >
        Skip to content
      </a>

      {/* Top 2px hairline route transition progress bar */}
      <div
        key={`route-bar-${location.pathname}-${location.search}`}
        aria-hidden="true"
        className="route-progress-bar pointer-events-none fixed top-0 inset-x-0 z-[120] h-[2px] bg-[#141416]"
      />

      <header
        className={`sticky top-0 z-50 w-full bg-surface-container-lowest/98 ${
          isHome ? '' : 'border-b border-outline/80'
        }`}
      >
        <div className="mx-auto flex h-20 max-w-[1440px] items-center justify-between gap-3 px-4 sm:px-8 lg:px-12">
          <div className="flex items-center gap-2">
            <button
              ref={mobileNavTriggerRef}
              type="button"
              onClick={() => setIsMobileNavOpen((prev) => !prev)}
              aria-expanded={isMobileNavOpen}
              aria-controls="mobile-storefront-nav"
              aria-label={isMobileNavOpen ? 'Close navigation menu' : 'Open navigation menu'}
              className="inline-flex min-h-11 items-center gap-1.5 rounded-full border border-outline bg-surface-container-lowest px-3 text-[12px] font-medium text-on-surface transition-colors duration-150 hover:border-on-surface lg:hidden"
            >
              <span
                className="material-symbols-outlined text-[20px]"
                aria-hidden="true"
              >
                {isMobileNavOpen ? 'close' : 'menu'}
              </span>
              <span>{isMobileNavOpen ? 'Close' : 'Menu'}</span>
            </button>

            <Link
              to="/"
              className="inline-flex min-h-11 items-center gap-2.5 font-headline text-[20px] font-bold uppercase tracking-[0.18em] text-on-surface transition-opacity duration-150 hover:opacity-75 md:text-[22px]"
            >
              <img
                src="/images/brand/vestyle-logo.png"
                alt=""
                width={30}
                height={30}
                aria-hidden="true"
                className="h-7 w-7 shrink-0 object-contain md:h-[30px] md:w-[30px]"
              />
              <span>VESTYLE</span>
            </Link>
          </div>

          <nav
            aria-label="Storefront collections"
            className="hidden items-center gap-7 lg:flex"
          >
            {NAV_LINKS.map((item) => {
              const active =
                item.to === '/'
                  ? location.pathname === '/' && !location.search
                  : location.pathname === item.to;
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  aria-current={active ? 'page' : undefined}
                  className={`relative inline-flex min-h-11 items-center text-[13px] font-medium transition-colors duration-150 ${
                    active
                      ? 'text-on-surface'
                      : 'text-on-surface-variant hover:text-on-surface'
                  }`}
                >
                  <span>{item.label}</span>
                  {active ? (
                    <span
                      className="absolute bottom-2 left-1/2 h-1 w-1 -translate-x-1/2 rounded-full bg-accent"
                      aria-hidden="true"
                    />
                  ) : null}
                </Link>
              );
            })}
          </nav>

          <nav
            aria-label="Utility navigation"
            className="flex items-center gap-1 sm:gap-2"
          >
            <button
              type="button"
              onClick={() => setIsSearchOpen((prev) => !prev)}
              aria-expanded={isSearchOpen}
              aria-label="Search collection"
              className={`inline-flex h-11 w-11 items-center justify-center rounded-full transition-colors duration-150 ${
                isSearchOpen
                  ? 'bg-primary text-on-primary'
                  : 'text-on-surface hover:bg-surface-container-low'
              }`}
            >
              <span
                className="material-symbols-outlined text-[20px]"
                aria-hidden="true"
              >
                search
              </span>
            </button>

            {status === 'loading' || status === 'idle' ? (
              <span className="px-2 text-[12px] text-on-surface-variant">
                ...
              </span>
            ) : user ? (
              <>
                {user.role === 'ADMIN' ? (
                  <Link
                    to="/admin/dashboard"
                    className="inline-flex min-h-10 items-center gap-1.5 rounded-full bg-surface-container-low px-4 py-2 text-[12px] font-medium text-on-surface transition-colors duration-150 hover:bg-surface-container"
                  >
                    <span
                      className="material-symbols-outlined text-[18px]"
                      aria-hidden="true"
                    >
                      dashboard
                    </span>
                    <span className="hidden sm:inline">Admin</span>
                  </Link>
                ) : (
                  <>
                    <Link
                      to="/orders"
                      aria-label="My Orders"
                      aria-current={isOrders ? 'page' : undefined}
                      className={`inline-flex h-11 w-11 items-center justify-center rounded-full transition-colors duration-150 ${
                        isOrders
                          ? 'bg-surface-container text-on-surface'
                          : 'text-on-surface hover:bg-surface-container-low'
                      }`}
                    >
                      <span
                        className="material-symbols-outlined text-[20px]"
                        aria-hidden="true"
                      >
                        receipt_long
                      </span>
                    </Link>

                    <Link
                      to="/wishlist"
                      data-nav-wishlist-target="true"
                      aria-label={`Wishlist (${wishlistItems.length} saved)`}
                      aria-current={isWishlist ? 'page' : undefined}
                      className={`relative inline-flex h-11 w-11 items-center justify-center rounded-full transition-colors duration-150 ${
                        isWishlist
                          ? 'bg-surface-container text-[#BE2447]'
                          : heartBouncing
                            ? 'bg-[#BE2447]/10 text-[#BE2447]'
                            : 'text-on-surface hover:bg-surface-container-low'
                      } ${heartBouncing ? 'nav-heart-catch' : ''}`}
                    >
                      <span
                        className="material-symbols-outlined text-[20px]"
                        aria-hidden="true"
                        style={
                          isWishlist || heartBouncing
                            ? { fontVariationSettings: "'FILL' 1" }
                            : undefined
                        }
                      >
                        favorite
                      </span>
                    </Link>

                    <Link
                      to="/cart"
                      data-nav-cart-target="true"
                      aria-label={`Shopping Bag (${cartCount} items)`}
                      aria-current={isCart ? 'page' : undefined}
                      className={`relative inline-flex min-h-11 items-center gap-1.5 rounded-full px-3.5 text-[13px] font-medium transition-colors duration-150 ${
                        isCart
                          ? 'bg-primary text-on-primary'
                          : bagBouncing
                            ? 'bg-primary text-on-primary'
                            : 'text-on-surface hover:bg-surface-container-low'
                      } ${bagBouncing ? 'nav-bag-catch' : ''}`}
                    >
                      <span
                        className="material-symbols-outlined text-[20px]"
                        aria-hidden="true"
                      >
                        shopping_bag
                      </span>
                      <span className="tabular-nums">{cartCount}</span>
                    </Link>
                  </>
                )}

                <div ref={accountMenuRef} className="relative">
                  <button
                    type="button"
                    onClick={() => setIsAccountMenuOpen((prev) => !prev)}
                    aria-label="Account menu"
                    aria-expanded={isAccountMenuOpen}
                    aria-haspopup="menu"
                    className={`inline-flex h-11 w-11 items-center justify-center rounded-full transition-colors duration-150 ${
                      isAccount || isAccountMenuOpen
                        ? 'bg-primary text-on-primary'
                        : 'text-on-surface hover:bg-surface-container-low'
                    }`}
                  >
                    <span
                      className="material-symbols-outlined text-[20px]"
                      aria-hidden="true"
                    >
                      person
                    </span>
                  </button>

                  {isAccountMenuOpen ? (
                    <div
                      role="menu"
                      aria-label="User account summary"
                      className="motion-dropdown-pop absolute right-0 top-[calc(100%+10px)] z-50 w-72 overflow-hidden rounded-2xl border border-outline/90 bg-surface-container-lowest shadow-[0_18px_42px_rgba(20,20,22,0.12)]"
                    >
                      <div className="flex items-center gap-3 border-b border-outline/70 bg-surface px-4 py-3.5">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary text-[14px] font-semibold uppercase text-on-primary">
                          {(user.name || user.email).charAt(0)}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5">
                            <p className="truncate text-[13px] font-semibold text-on-surface">
                              {user.name}
                            </p>
                            <span className="shrink-0 rounded-full bg-surface-container-low px-2 py-0.5 text-[9px] font-semibold uppercase tracking-[0.06em] text-on-surface-variant">
                              {user.role === 'ADMIN' ? 'Admin' : 'Customer'}
                            </span>
                          </div>
                          <p className="truncate text-[12px] text-on-surface-variant">
                            {user.email}
                          </p>
                        </div>
                      </div>

                      <div className="flex flex-col py-1.5">
                        <Link
                          to="/account"
                          role="menuitem"
                          onClick={() => setIsAccountMenuOpen(false)}
                          className="flex min-h-10 items-center gap-2.5 px-4 py-2 text-[13px] font-medium text-on-surface transition-colors hover:bg-surface-container-low"
                        >
                          <span
                            className="material-symbols-outlined text-[18px] text-on-surface-variant"
                            aria-hidden="true"
                          >
                            manage_accounts
                          </span>
                          <span>My Account</span>
                        </Link>

                        {user.role === 'ADMIN' ? (
                          <Link
                            to="/admin/dashboard"
                            role="menuitem"
                            onClick={() => setIsAccountMenuOpen(false)}
                            className="flex min-h-10 items-center gap-2.5 px-4 py-2 text-[13px] font-medium text-on-surface transition-colors hover:bg-surface-container-low"
                          >
                            <span
                              className="material-symbols-outlined text-[18px] text-on-surface-variant"
                              aria-hidden="true"
                            >
                              dashboard
                            </span>
                            <span>Admin Console</span>
                          </Link>
                        ) : (
                          <>
                            <Link
                              to="/orders"
                              role="menuitem"
                              onClick={() => setIsAccountMenuOpen(false)}
                              className="flex min-h-10 items-center gap-2.5 px-4 py-2 text-[13px] font-medium text-on-surface transition-colors hover:bg-surface-container-low"
                            >
                              <span
                                className="material-symbols-outlined text-[18px] text-on-surface-variant"
                                aria-hidden="true"
                              >
                                receipt_long
                              </span>
                              <span>My Orders</span>
                            </Link>
                            <Link
                              to="/wishlist"
                              role="menuitem"
                              onClick={() => setIsAccountMenuOpen(false)}
                              className="flex min-h-10 items-center justify-between gap-2.5 px-4 py-2 text-[13px] font-medium text-on-surface transition-colors hover:bg-surface-container-low"
                            >
                              <span className="flex items-center gap-2.5">
                                <span
                                  className="material-symbols-outlined text-[18px] text-on-surface-variant"
                                  aria-hidden="true"
                                >
                                  favorite
                                </span>
                                <span>Wishlist</span>
                              </span>
                              <span className="rounded-full bg-surface-container-low px-2 py-0.5 text-[11px] tabular-nums text-on-surface-variant">
                                {wishlistItems.length}
                              </span>
                            </Link>
                          </>
                        )}
                      </div>

                      <div className="border-t border-outline/70 p-2">
                        <button
                          type="button"
                          role="menuitem"
                          disabled={isSigningOut}
                          onClick={() => void handleQuickLogout()}
                          className="flex min-h-10 w-full items-center gap-2.5 rounded-xl px-3 py-2 text-[13px] font-medium text-error transition-colors hover:bg-error/10 disabled:opacity-50"
                        >
                          <span
                            className="material-symbols-outlined text-[18px]"
                            aria-hidden="true"
                          >
                            logout
                          </span>
                          <span>{isSigningOut ? 'Signing out...' : 'Sign Out'}</span>
                        </button>
                      </div>
                    </div>
                  ) : null}
                </div>
              </>
            ) : (
              <>
                <Link
                  to="/wishlist"
                  data-nav-wishlist-target="true"
                  aria-label="Wishlist"
                  className="inline-flex h-11 w-11 items-center justify-center rounded-full text-on-surface transition-colors duration-150 hover:bg-surface-container-low"
                >
                  <span
                    className="material-symbols-outlined text-[20px]"
                    aria-hidden="true"
                  >
                    favorite
                  </span>
                </Link>

                <Link
                  to="/cart"
                  data-nav-cart-target="true"
                  aria-label="Bag (0)"
                  className="inline-flex min-h-11 items-center gap-1.5 rounded-full px-3 text-[13px] font-medium text-on-surface transition-colors duration-150 hover:bg-surface-container-low"
                >
                  <span
                    className="material-symbols-outlined text-[20px]"
                    aria-hidden="true"
                  >
                    shopping_bag
                  </span>
                  <span className="tabular-nums">0</span>
                </Link>

                <Link
                  to="/login"
                  className="ml-1 inline-flex min-h-10 items-center rounded-full bg-primary px-5 py-2 text-[13px] font-medium text-on-primary transition-colors duration-150 hover:bg-secondary"
                >
                  Login
                </Link>
              </>
            )}
          </nav>
        </div>

        {/* Mobile and tablet navigation drawer */}
        {isMobileNavOpen ? (
          <nav
            id="mobile-storefront-nav"
            aria-label="Mobile storefront collections"
            className="motion-dropdown-pop border-t border-b border-outline/80 bg-surface-container-lowest px-4 py-3 sm:px-8 lg:hidden"
          >
            <div className="mx-auto grid max-w-[1440px] grid-cols-2 gap-1.5 sm:grid-cols-3">
              {NAV_LINKS.map((item) => {
                const active =
                  item.to === '/'
                    ? location.pathname === '/' && !location.search
                    : location.pathname === item.to;
                return (
                  <Link
                    key={item.to}
                    to={item.to}
                    aria-current={active ? 'page' : undefined}
                    onClick={() => setIsMobileNavOpen(false)}
                    className={`flex min-h-11 items-center justify-between rounded-xl px-4 py-2.5 text-[14px] font-medium transition-colors duration-150 ${
                      active
                        ? 'bg-primary text-on-primary'
                        : 'bg-surface text-on-surface hover:bg-surface-container-low'
                    }`}
                  >
                    <span>{item.label}</span>
                    {active ? (
                      <span
                        className="h-1.5 w-1.5 rounded-full bg-on-primary"
                        aria-hidden="true"
                      />
                    ) : null}
                  </Link>
                );
              })}
            </div>
          </nav>
        ) : null}

        {/* Inline search bar */}
        {isSearchOpen ? (
          <div className="motion-dropdown-pop border-t border-b border-outline/80 bg-surface-container-lowest">
            <form
              onSubmit={handleSearchSubmit}
              className="mx-auto flex max-w-[1440px] items-center gap-3 px-4 py-3.5 sm:px-8 lg:px-12"
            >
              <div className="flex flex-1 items-center gap-3 rounded-full border border-outline-variant bg-surface-container-low px-5 focus-within:border-on-surface focus-within:ring-2 focus-within:ring-accent/30">
                <span
                  className="material-symbols-outlined text-[20px] text-on-surface-variant"
                  aria-hidden="true"
                >
                  search
                </span>
                <label htmlFor="header-search-input" className="sr-only">
                  Search garments, fabrics, or silhouettes
                </label>
                <input
                  id="header-search-input"
                  type="search"
                  autoFocus
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Search wool blazer, raw silk, cardigan, loafer..."
                  className="min-h-11 flex-1 border-0 bg-transparent p-0 text-[14px] text-on-surface placeholder:text-on-surface-variant focus:outline-none"
                />
              </div>
              <button
                type="submit"
                className="press-scale inline-flex min-h-11 items-center rounded-full bg-primary px-6 py-2 text-[13px] font-medium text-on-primary hover:bg-secondary"
              >
                Search
              </button>
              <button
                type="button"
                onClick={() => setIsSearchOpen(false)}
                aria-label="Close search"
                className="press-scale inline-flex h-11 w-11 items-center justify-center rounded-full text-on-surface-variant hover:bg-surface-container-low hover:text-on-surface"
              >
                <span
                  className="material-symbols-outlined text-[20px]"
                  aria-hidden="true"
                >
                  close
                </span>
              </button>
            </form>
          </div>
        ) : null}
      </header>

      <main
        id="main-content"
        tabIndex={-1}
        key={location.pathname}
        className="motion-page-enter flex-1 focus:outline-none"
      >
        {children}
      </main>

      <StorefrontMotionOverlay />
      <ToastContainer />
    </div>
  );
}
