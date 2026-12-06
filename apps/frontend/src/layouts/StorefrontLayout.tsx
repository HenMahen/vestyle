import { useEffect, useState, type FormEvent, type ReactNode } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ToastContainer } from '@/components/shared/ToastContainer';
import { useAuthStore } from '@/stores/auth.store';
import { useCartStore } from '@/stores/cart.store';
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
  const cartItems = useCartStore((state) => state.items);
  const wishlistItems = useWishlistStore((state) => state.items);

  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');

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
      <header
        className={`sticky top-0 z-30 w-full bg-surface-container-lowest/95 backdrop-blur-md ${
          isHome ? '' : 'border-b border-outline/80'
        }`}
      >
        <div className="mx-auto flex h-20 max-w-[1440px] items-center justify-between gap-4 px-4 sm:px-8 lg:px-12">
          <Link
            to="/"
            className="inline-flex min-h-11 items-center gap-2 font-headline text-[20px] font-bold uppercase tracking-[0.18em] text-on-surface transition-opacity duration-150 hover:opacity-75 md:text-[22px]"
          >
            <span>VESTYLE</span>
          </Link>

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
                      aria-label={`Wishlist (${wishlistItems.length} saved)`}
                      aria-current={isWishlist ? 'page' : undefined}
                      className={`inline-flex h-11 w-11 items-center justify-center rounded-full transition-colors duration-150 ${
                        isWishlist
                          ? 'bg-surface-container text-accent'
                          : 'text-on-surface hover:bg-surface-container-low'
                      }`}
                    >
                      <span
                        className="material-symbols-outlined text-[20px]"
                        aria-hidden="true"
                        style={
                          isWishlist
                            ? { fontVariationSettings: "'FILL' 1" }
                            : undefined
                        }
                      >
                        favorite
                      </span>
                    </Link>

                    <Link
                      to="/cart"
                      aria-label={`Shopping Bag (${cartCount} items)`}
                      aria-current={isCart ? 'page' : undefined}
                      className={`inline-flex min-h-11 items-center gap-1.5 rounded-full px-3.5 text-[13px] font-medium transition-colors duration-150 ${
                        isCart
                          ? 'bg-primary text-on-primary'
                          : 'text-on-surface hover:bg-surface-container-low'
                      }`}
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

                <Link
                  to="/account"
                  aria-label="Account"
                  aria-current={isAccount ? 'page' : undefined}
                  className={`inline-flex h-11 w-11 items-center justify-center rounded-full transition-colors duration-150 ${
                    isAccount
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
                </Link>
              </>
            ) : (
              <>
                <Link
                  to="/wishlist"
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

        {/* Clean Pill Inline Search Bar */}
        {isSearchOpen ? (
          <div className="motion-dropdown-pop border-t border-b border-outline/80 bg-surface-container-lowest">
            <form
              onSubmit={handleSearchSubmit}
              className="mx-auto flex max-w-[1440px] items-center gap-3 px-4 py-3.5 sm:px-8 lg:px-12"
            >
              <div className="flex flex-1 items-center gap-3 rounded-full bg-surface-container-low px-5">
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

      <main key={location.pathname} className="motion-page-enter flex-1">
        {children}
      </main>

      <ToastContainer />
    </div>
  );
}
