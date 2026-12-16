import { useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ApiClientError } from '@/services/api-client';
import { loginAdmin } from '@/services/auth.service';
import { useAuthStore } from '@/stores/auth.store';

interface LocationState {
  from?: string;
}

export function AdminLoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const setAuthenticated = useAuthStore((state) => state.setAuthenticated);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const redirectFrom = (location.state as LocationState | null)?.from;

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage(null);

    const trimmedEmail = email.trim();
    if (!trimmedEmail || !password) {
      setErrorMessage('Enter both administrator email and password.');
      return;
    }

    setIsSubmitting(true);
    try {
      const result = await loginAdmin({
        email: trimmedEmail,
        password,
        rememberMe: false,
      });

      setAuthenticated(result.user, result.accessToken);

      if (redirectFrom && redirectFrom.startsWith('/admin')) {
        navigate(redirectFrom, { replace: true });
      } else {
        navigate('/admin/dashboard', { replace: true });
      }
    } catch (error) {
      if (error instanceof ApiClientError) {
        setErrorMessage(error.message);
      } else {
        setErrorMessage('Administrator sign in failed. Please try again.');
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <section aria-labelledby="admin-login-heading" className="flex flex-col gap-6">
      <div className="flex flex-col gap-1.5 border-b border-outline pb-4">
        <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[1.2px] text-primary">
          <span
            className="material-symbols-outlined text-[15px]"
            aria-hidden="true"
          >
            shield_person
          </span>
          Restricted Access
        </span>
        <h1
          id="admin-login-heading"
          className="font-headline text-[32px] font-medium leading-[1.15] text-on-surface"
        >
          VESTYLE Admin Portal
        </h1>
        <p className="text-[14px] leading-[1.6] text-on-surface-variant">
          Sign in with your authorized administrator email and password to
          manage catalog, orders, and store operations.
        </p>
      </div>

      <form
        onSubmit={(e) => void handleSubmit(e)}
        className="flex flex-col gap-4"
        noValidate
      >
        <div className="flex flex-col gap-1.5">
          <label
            htmlFor="admin-login-email"
            className="text-[11px] font-medium uppercase tracking-[1.1px] text-on-surface-variant"
          >
            Admin Email
          </label>
          <input
            id="admin-login-email"
            type="email"
            autoComplete="username"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="admin@vestyle.local"
            className="min-h-11 w-full rounded-xl border border-outline-variant bg-surface-container-lowest px-4 py-2.5 text-[14px] text-on-surface placeholder:text-on-surface-variant focus:border-primary focus-visible:ring-2 focus-visible:ring-accent/30"
          />
        </div>

        <div className="flex flex-col gap-1.5">
          <label
            htmlFor="admin-login-password"
            className="text-[11px] font-medium uppercase tracking-[1.1px] text-on-surface-variant"
          >
            Password
          </label>
          <div className="relative">
            <input
              id="admin-login-password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="current-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter administrator password"
              className="min-h-11 w-full rounded-xl border border-outline-variant bg-surface-container-lowest py-2.5 pl-4 pr-12 text-[14px] text-on-surface placeholder:text-on-surface-variant focus:border-primary focus-visible:ring-2 focus-visible:ring-accent/30"
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              className="absolute right-1 top-1/2 inline-flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full text-on-surface-variant transition-colors hover:text-on-surface"
            >
              <span
                className="material-symbols-outlined text-[19px]"
                aria-hidden="true"
              >
                {showPassword ? 'visibility_off' : 'visibility'}
              </span>
            </button>
          </div>
        </div>

        {errorMessage ? (
          <div
            role="alert"
            className="rounded-xl border border-error/30 bg-surface px-4 py-2.5 text-[13px] leading-[1.5] text-error"
          >
            {errorMessage}
          </div>
        ) : null}

        <button
          type="submit"
          disabled={isSubmitting}
          className="mt-1 inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-primary px-6 py-3 text-[13px] font-medium text-on-primary transition-colors duration-150 hover:bg-secondary disabled:opacity-50"
        >
          <span>
            {isSubmitting ? 'Verifying Credentials...' : 'Sign In to Admin Console'}
          </span>
          <span
            className="material-symbols-outlined text-[17px]"
            aria-hidden="true"
          >
            arrow_forward
          </span>
        </button>
      </form>

      <div className="flex items-center justify-between gap-3 border-t border-outline pt-4 text-[13px]">
        <span className="text-on-surface-variant">Looking for customer login?</span>
        <Link
          to="/login"
          className="inline-flex min-h-10 items-center font-medium text-on-surface underline-offset-4 transition-colors hover:text-primary hover:underline"
        >
          Customer Sign In
        </Link>
      </div>
    </section>
  );
}
