import { useState, type FormEvent } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ApiClientError } from '@/services/api-client';
import { resetPassword } from '@/services/auth.service';

export function ResetPasswordPage() {
  const [searchParams] = useSearchParams();
  const initialToken = searchParams.get('token') ?? '';

  const [token, setToken] = useState(initialToken);
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);

    if (!token.trim()) {
      setErrorMessage(
        'Reset token is missing. Open the link from your reset email.',
      );
      return;
    }

    if (newPassword.length < 8) {
      setErrorMessage('New password must be at least 8 characters.');
      return;
    }

    if (newPassword !== confirmPassword) {
      setErrorMessage('Passwords do not match. Please verify and try again.');
      return;
    }

    setIsSubmitting(true);
    try {
      const message = await resetPassword(token.trim(), newPassword);
      setSuccessMessage(
        `${message}. You can now sign in with your new password.`,
      );
      setNewPassword('');
      setConfirmPassword('');
    } catch (error) {
      if (error instanceof ApiClientError) {
        setErrorMessage(error.message);
      } else {
        setErrorMessage('Unable to reset password. Request a new reset link.');
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <section aria-labelledby="reset-heading" className="flex flex-col gap-6">
      <div className="flex flex-col gap-1.5 border-b border-outline pb-4">
        <span className="text-[11px] font-medium uppercase tracking-[1.2px] text-primary">
          Security Update
        </span>
        <h1
          id="reset-heading"
          className="font-headline text-[34px] font-medium leading-[1.15] text-on-surface"
        >
          Set a New Password
        </h1>
        <p className="text-[14px] leading-[1.6] text-on-surface-variant">
          Choose a new password with at least 8 characters. Active sessions will
          be signed out after reset.
        </p>
      </div>

      <form
        onSubmit={(e) => void handleSubmit(e)}
        className="flex flex-col gap-4"
        noValidate
      >
        {!initialToken ? (
          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="reset-token"
              className="text-[11px] font-medium uppercase tracking-[1.1px] text-on-surface-variant"
            >
              Reset Token
            </label>
            <input
              id="reset-token"
              type="text"
              required
              value={token}
              onChange={(e) => setToken(e.target.value)}
              placeholder="Paste the token from your reset email"
              className="min-h-11 w-full border border-outline bg-surface-container-lowest px-4 py-2.5 text-[14px] text-on-surface placeholder:text-on-surface-variant/70 focus:border-primary"
            />
          </div>
        ) : null}

        <div className="flex flex-col gap-1.5">
          <label
            htmlFor="reset-new-password"
            className="text-[11px] font-medium uppercase tracking-[1.1px] text-on-surface-variant"
          >
            New Password
          </label>
          <input
            id="reset-new-password"
            type="password"
            autoComplete="new-password"
            required
            minLength={8}
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            placeholder="Minimum 8 characters"
            className="min-h-11 w-full border border-outline bg-surface-container-lowest px-4 py-2.5 text-[14px] text-on-surface placeholder:text-on-surface-variant/70 focus:border-primary"
          />
        </div>

        <div className="flex flex-col gap-1.5">
          <label
            htmlFor="reset-confirm-password"
            className="text-[11px] font-medium uppercase tracking-[1.1px] text-on-surface-variant"
          >
            Confirm New Password
          </label>
          <input
            id="reset-confirm-password"
            type="password"
            autoComplete="new-password"
            required
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            placeholder="Re-enter your new password"
            className="min-h-11 w-full border border-outline bg-surface-container-lowest px-4 py-2.5 text-[14px] text-on-surface placeholder:text-on-surface-variant/70 focus:border-primary"
          />
        </div>

        {errorMessage ? (
          <div
            role="alert"
            className="border border-error bg-surface px-4 py-2.5 text-[13px] leading-[1.5] text-error"
          >
            {errorMessage}
          </div>
        ) : null}

        {successMessage ? (
          <div
            role="status"
            className="bg-primary-container px-4 py-3 text-[13px] leading-[1.5] text-on-primary-container"
          >
            {successMessage}
          </div>
        ) : null}

        <button
          type="submit"
          disabled={isSubmitting}
          className="mt-1 inline-flex min-h-12 w-full items-center justify-center bg-primary px-6 py-3 text-[13px] font-medium uppercase tracking-[0.08em] text-on-primary transition-colors duration-150 hover:bg-secondary disabled:opacity-50"
        >
          {isSubmitting ? 'Updating Password...' : 'Update Password'}
        </button>
      </form>

      <div className="flex items-center justify-between gap-3 border-t border-outline pt-4 text-[14px]">
        <span className="text-on-surface-variant">Ready to continue?</span>
        <Link
          to="/login"
          className="inline-flex min-h-11 items-center border-b border-on-surface text-[13px] font-medium uppercase tracking-[0.08em] text-on-surface transition-colors duration-150 hover:border-primary hover:text-primary"
        >
          Go to Sign In
        </Link>
      </div>
    </section>
  );
}
