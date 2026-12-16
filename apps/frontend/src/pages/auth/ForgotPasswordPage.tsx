import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { ApiClientError } from '@/services/api-client';
import { requestPasswordReset } from '@/services/auth.service';

export function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage(null);
    setStatusMessage(null);

    const trimmedEmail = email.trim();
    if (!trimmedEmail) {
      setErrorMessage('Please enter your registered email address.');
      return;
    }

    setIsSubmitting(true);
    try {
      const message = await requestPasswordReset(trimmedEmail);
      setStatusMessage(
        `${message}. Please check your Gmail inbox (or Spam folder). Reset links remain valid for 5 minutes and can be used once.`,
      );
    } catch (error) {
      if (error instanceof ApiClientError) {
        setErrorMessage(error.message);
      } else {
        setErrorMessage('Unable to process your request. Please try again.');
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <section aria-labelledby="forgot-heading" className="flex flex-col gap-6">
      <div className="flex flex-col gap-1.5 border-b border-outline pb-4">
        <span className="text-[11px] font-medium uppercase tracking-[1.2px] text-primary">
          Account Recovery
        </span>
        <h1
          id="forgot-heading"
          className="font-headline text-[34px] font-medium leading-[1.15] text-on-surface"
        >
          Reset Your Password
        </h1>
        <p className="text-[14px] leading-[1.6] text-on-surface-variant">
          Enter your email address and we will send a single-use password reset
          link valid for 5 minutes.
        </p>
      </div>

      <form
        onSubmit={(e) => void handleSubmit(e)}
        className="flex flex-col gap-4"
        noValidate
      >
        <div className="flex flex-col gap-1.5">
          <label
            htmlFor="forgot-email"
            className="text-[11px] font-medium uppercase tracking-[1.1px] text-on-surface-variant"
          >
            Email
          </label>
          <input
            id="forgot-email"
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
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

        {statusMessage ? (
          <div
            role="status"
            className="bg-primary-container px-4 py-3 text-[13px] leading-[1.5] text-on-primary-container"
          >
            {statusMessage}
          </div>
        ) : null}

        <button
          type="submit"
          disabled={isSubmitting}
          className="mt-1 inline-flex min-h-12 w-full items-center justify-center bg-primary px-6 py-3 text-[13px] font-medium uppercase tracking-[0.08em] text-on-primary transition-colors duration-150 hover:bg-secondary disabled:opacity-50"
        >
          {isSubmitting ? 'Sending Link...' : 'Send Reset Link'}
        </button>
      </form>

      <div className="flex items-center justify-between gap-3 border-t border-outline pt-4 text-[14px]">
        <span className="text-on-surface-variant">
          Remembered your password?
        </span>
        <Link
          to="/login"
          className="inline-flex min-h-11 items-center border-b border-on-surface text-[13px] font-medium uppercase tracking-[0.08em] text-on-surface transition-colors duration-150 hover:border-primary hover:text-primary"
        >
          Back to Sign In
        </Link>
      </div>
    </section>
  );
}
