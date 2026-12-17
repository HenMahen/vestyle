import type { ReactNode } from 'react';
import { Link, useLocation } from 'react-router-dom';

interface AuthLayoutProps {
  children: ReactNode;
}

export function AuthLayout({ children }: AuthLayoutProps) {
  const location = useLocation();
  return (
    <div className="flex min-h-screen flex-col justify-between bg-surface text-on-surface">
      <header className="w-full border-b border-outline/80 bg-surface-container-lowest">
        <div className="mx-auto flex h-20 max-w-[1440px] items-center justify-between px-4 sm:px-8 lg:px-12">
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

          <Link
            to="/"
            className="inline-flex min-h-10 items-center gap-1.5 rounded-full bg-surface-container-low px-4 py-2 text-[12px] font-medium text-on-surface transition-colors duration-150 hover:bg-surface-container"
          >
            <span
              className="material-symbols-outlined text-[17px]"
              aria-hidden="true"
            >
              arrow_back
            </span>
            <span>Return to Store</span>
          </Link>
        </div>
      </header>

      <main
        key={location.pathname}
        className="motion-page-enter flex flex-1 items-center justify-center px-4 py-12 sm:py-16"
      >
        <div className="w-full max-w-md rounded-2xl border border-outline bg-surface-container-lowest p-6 shadow-xs sm:p-8">
          {children}
        </div>
      </main>
    </div>
  );
}
