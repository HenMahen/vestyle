import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ApiClientError } from '@/services/api-client';
import { loginUser, registerUser } from '@/services/auth.service';
import { useAuthStore } from '@/stores/auth.store';
import { useToastStore } from '@/stores/toast.store';

export function RegisterPage() {
  const navigate = useNavigate();
  const setAuthenticated = useAuthStore((state) => state.setAuthenticated);
  const pushToast = useToastStore((state) => state.pushToast);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage(null);

    const trimmedName = name.trim();
    const trimmedEmail = email.trim();

    if (trimmedName.length < 2) {
      setErrorMessage('Name must be at least 2 characters.');
      return;
    }

    if (!trimmedEmail) {
      setErrorMessage('Please enter a valid email address.');
      return;
    }

    if (password.length < 8) {
      setErrorMessage('Password must be at least 8 characters.');
      return;
    }

    if (password !== confirmPassword) {
      setErrorMessage('Passwords do not match. Please verify and try again.');
      return;
    }

    setIsSubmitting(true);
    try {
      await registerUser({
        name: trimmedName,
        email: trimmedEmail,
        password,
      });

      const loginResult = await loginUser({
        email: trimmedEmail,
        password,
        rememberMe: true,
      });

      setAuthenticated(loginResult.user, loginResult.accessToken);
      pushToast(
        'Welcome to VESTYLE! A welcome notification has been sent to your email.',
        'success',
      );
      navigate('/account', { replace: true });
    } catch (error) {
      if (error instanceof ApiClientError) {
        const firstFieldError = error.errors?.[0]?.message;
        setErrorMessage(firstFieldError || error.message);
      } else {
        setErrorMessage('Account registration failed. Please try again.');
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <section aria-labelledby="register-heading" className="flex flex-col gap-6">
      <div className="flex flex-col gap-1.5 border-b border-outline pb-4">
        <h1
          id="register-heading"
          className="font-headline text-[32px] font-semibold leading-[1.15] tracking-[-0.02em] text-on-surface"
        >
          Create VESTYLE Account
        </h1>
        <p className="text-[14px] leading-[1.6] text-on-surface-variant">
          Join VESTYLE for curated wardrobe releases, saved wishlist items, and
          order tracking.
        </p>
      </div>

      <form
        onSubmit={(e) => void handleSubmit(e)}
        className="flex flex-col gap-4"
        noValidate
      >
        <div className="flex flex-col gap-1.5">
          <label
            htmlFor="register-name"
            className="text-[11px] font-medium uppercase tracking-[1.1px] text-on-surface-variant"
          >
            Name
          </label>
          <input
            id="register-name"
            type="text"
            autoComplete="name"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Your full name"
            className="min-h-11 w-full rounded-xl border border-outline-variant bg-surface-container-lowest px-4 py-2.5 text-[14px] text-on-surface placeholder:text-on-surface-variant focus:border-on-surface focus-visible:ring-2 focus-visible:ring-accent/30"
          />
        </div>

        <div className="flex flex-col gap-1.5">
          <label
            htmlFor="register-email"
            className="text-[12px] font-medium text-on-surface-variant"
          >
            Email
          </label>
          <input
            id="register-email"
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Enter your email address"
            className="min-h-11 w-full rounded-xl border border-outline-variant bg-surface-container-lowest px-4 py-2.5 text-[14px] text-on-surface placeholder:text-on-surface-variant focus:border-on-surface focus-visible:ring-2 focus-visible:ring-accent/30"
          />
        </div>

        <div className="flex flex-col gap-1.5">
          <label
            htmlFor="register-password"
            className="text-[12px] font-medium text-on-surface-variant"
          >
            Password
          </label>
          <div className="relative flex items-center">
            <input
              id="register-password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="new-password"
              required
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Minimum 8 characters"
              className="min-h-11 w-full rounded-xl border border-outline-variant bg-surface-container-lowest px-4 py-2.5 pr-12 text-[14px] text-on-surface placeholder:text-on-surface-variant focus:border-on-surface focus-visible:ring-2 focus-visible:ring-accent/30"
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

        <div className="flex flex-col gap-1.5">
          <label
            htmlFor="register-confirm-password"
            className="text-[12px] font-medium text-on-surface-variant"
          >
            Confirm Password
          </label>
          <input
            id="register-confirm-password"
            type={showPassword ? 'text' : 'password'}
            autoComplete="new-password"
            required
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            placeholder="Re-enter password"
            className="min-h-11 w-full rounded-xl border border-outline-variant bg-surface-container-lowest px-4 py-2.5 text-[14px] text-on-surface placeholder:text-on-surface-variant focus:border-on-surface focus-visible:ring-2 focus-visible:ring-accent/30"
          />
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
          className="mt-1 inline-flex min-h-12 w-full items-center justify-center rounded-full bg-primary px-6 py-3 text-[13px] font-medium text-on-primary transition-colors duration-150 hover:bg-secondary disabled:opacity-50"
        >
          {isSubmitting ? 'Creating Account...' : 'Register Account'}
        </button>
      </form>

      <div className="flex items-center justify-between gap-3 border-t border-outline pt-4 text-[14px]">
        <span className="text-on-surface-variant">
          Already have an account?
        </span>
        <Link
          to="/login"
          className="inline-flex min-h-11 items-center border-b border-on-surface text-[13px] font-medium uppercase tracking-[0.08em] text-on-surface transition-colors duration-150 hover:border-primary hover:text-primary"
        >
          Sign In
        </Link>
      </div>
    </section>
  );
}
