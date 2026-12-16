import { useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ApiClientError } from '@/services/api-client';
import { loginUser } from '@/services/auth.service';
import { useAuthStore } from '@/stores/auth.store';

interface LocationState {
  from?: string;
}

export function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const setAuthenticated = useAuthStore((state) => state.setAuthenticated);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const redirectFrom = (location.state as LocationState | null)?.from;

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage(null);

    const trimmedEmail = email.trim();
    if (!trimmedEmail || !password) {
      setErrorMessage('Please enter both your email address and password.');
      return;
    }

    setIsSubmitting(true);
    try {
      const result = await loginUser({
        email: trimmedEmail,
        password,
        rememberMe,
      });

      setAuthenticated(result.user, result.accessToken);

      if (redirectFrom && redirectFrom !== '/login') {
        navigate(redirectFrom, { replace: true });
      } else if (result.user.role === 'ADMIN') {
        navigate('/admin', { replace: true });
      } else {
        navigate('/account', { replace: true });
      }
    } catch (error) {
      if (error instanceof ApiClientError) {
        setErrorMessage(error.message);
      } else {
        setErrorMessage('Sign in failed. Please try again.');
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <section aria-labelledby="login-heading" className="flex flex-col gap-6">
      <div className="flex flex-col gap-1.5 border-b border-outline pb-4">
        <span className="text-[11px] font-medium uppercase tracking-[1.2px] text-primary">
          Client Access
        </span>
        <h1
          id="login-heading"
          className="font-headline text-[34px] font-medium leading-[1.15] text-on-surface"
        >
          Sign In to VESTYLE
        </h1>
        <p className="text-[14px] leading-[1.6] text-on-surface-variant">
          Access your saved wishlist, order tracking, and Indonesian delivery
          addresses.
        </p>
      </div>

      <form
        onSubmit={(e) => void handleSubmit(e)}
        className="flex flex-col gap-4"
        noValidate
      >
        <div className="flex flex-col gap-1.5">
          <label
            htmlFor="login-email"
            className="text-[11px] font-medium uppercase tracking-[1.1px] text-on-surface-variant"
          >
            Email
          </label>
          <input
            id="login-email"
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            aria-invalid={errorMessage ? true : undefined}
            className="min-h-11 w-full rounded-xl border border-outline bg-surface-container-lowest px-4 py-2.5 text-[14px] text-on-surface placeholder:text-on-surface-variant/70 focus:border-on-surface focus:outline-none"
          />
        </div>

        <div className="flex flex-col gap-1.5">
          <div className="flex items-center justify-between gap-2">
            <label
              htmlFor="login-password"
              className="text-[12px] font-medium text-on-surface-variant"
            >
              Password
            </label>
            <Link
              to="/forgot-password"
              className="inline-flex min-h-8 items-center text-[12px] font-medium text-on-surface-variant transition-colors duration-150 hover:text-accent"
            >
              Forgot?
            </Link>
          </div>
          <div className="relative flex items-center">
            <input
              id="login-password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="current-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your password"
              aria-invalid={errorMessage ? true : undefined}
              className="min-h-11 w-full rounded-xl border border-outline bg-surface-container-lowest px-4 py-2.5 pr-12 text-[14px] text-on-surface placeholder:text-on-surface-variant/70 focus:border-on-surface focus:outline-none"
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              aria-pressed={showPassword}
              className="absolute right-0 inline-flex h-11 w-11 items-center justify-center text-on-surface-variant transition-colors duration-150 hover:text-on-surface"
            >
              <span
                className="material-symbols-outlined text-[20px]"
                aria-hidden="true"
              >
                {showPassword ? 'visibility_off' : 'visibility'}
              </span>
            </button>
          </div>
        </div>

        <label
          htmlFor="remember-me"
          className="inline-flex min-h-11 items-center gap-2.5 text-[14px] text-on-surface"
        >
          <input
            id="remember-me"
            type="checkbox"
            checked={rememberMe}
            onChange={(e) => setRememberMe(e.target.checked)}
            className="h-4 w-4 rounded accent-primary"
          />
          <span>Remember Me</span>
        </label>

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
          className="mt-1 inline-flex min-h-12 w-full items-center justify-center rounded-full bg-primary px-6 py-3 text-[13px] font-medium text-on-primary transition-colors duration-150 hover:bg-secondary disabled:opacity-50"
        >
          {isSubmitting ? 'Signing In...' : 'Sign In'}
        </button>
      </form>

      <div className="flex flex-col gap-3 border-t border-outline pt-4 text-[14px]">
        <div className="flex items-center justify-between gap-3">
          <span className="text-on-surface-variant">New to VESTYLE?</span>
          <Link
            to="/register"
            className="inline-flex min-h-11 items-center border-b border-on-surface text-[13px] font-medium uppercase tracking-[0.08em] text-on-surface transition-colors duration-150 hover:border-primary hover:text-primary"
          >
            Create Account
          </Link>
        </div>

        <div className="flex items-center justify-between gap-2 pt-1 text-[12px] text-on-surface-variant">
          <span>Store Administrator?</span>
          <Link
            to="/admin/login"
            className="inline-flex items-center gap-1 font-medium text-on-surface-variant transition-colors duration-150 hover:text-on-surface"
          >
            <span
              className="material-symbols-outlined text-[15px]"
              aria-hidden="true"
            >
              shield_person
            </span>
            <span>Admin Portal</span>
          </Link>
        </div>
      </div>
    </section>
  );
}
