import { useState, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { formatOrderDate } from '@/features/orders/order-status';
import { ApiClientError } from '@/services/api-client';
import {
  createAdminReply,
  deleteAdminReply,
  deleteReview,
  fetchAdminReviews,
  updateAdminReply,
} from '@/services/reviews.service';
import type { ReviewItem } from '@/types/admin-analytics.types';

export function AdminReviewsPage() {
  const queryClient = useQueryClient();

  const [ratingFilter, setRatingFilter] = useState<number | undefined>(
    undefined,
  );
  const [unrepliedOnly, setUnrepliedOnly] = useState(false);
  const [searchInput, setSearchInput] = useState('');
  const [appliedSearch, setAppliedSearch] = useState('');
  const [page, setPage] = useState(1);

  const [replyingId, setReplyingId] = useState<string | null>(null);
  const [replyText, setReplyText] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const reviewsQuery = useQuery({
    queryKey: [
      'admin-reviews',
      ratingFilter,
      unrepliedOnly,
      appliedSearch,
      page,
    ],
    queryFn: () =>
      fetchAdminReviews({
        page,
        limit: 12,
        rating: ratingFilter,
        unrepliedOnly,
        search: appliedSearch || undefined,
      }),
  });

  const reviews = reviewsQuery.data?.data ?? [];
  const meta = reviewsQuery.data?.meta;

  function invalidateReviews() {
    void queryClient.invalidateQueries({ queryKey: ['admin-reviews'] });
    void queryClient.invalidateQueries({ queryKey: ['product-reviews'] });
  }

  const saveReplyMutation = useMutation({
    mutationFn: ({
      review,
      comment,
    }: {
      review: ReviewItem;
      comment: string;
    }) =>
      review.adminReply
        ? updateAdminReply(review.id, comment)
        : createAdminReply(review.id, comment),
    onSuccess: () => {
      setReplyingId(null);
      setReplyText('');
      setErrorMsg(null);
      setFeedback('Admin reply saved.');
      invalidateReviews();
    },
    onError: (err) => {
      setFeedback(null);
      setErrorMsg(
        err instanceof ApiClientError ? err.message : 'Unable to save reply.',
      );
    },
  });

  const deleteReplyMutation = useMutation({
    mutationFn: deleteAdminReply,
    onSuccess: () => {
      setFeedback('Admin reply removed.');
      invalidateReviews();
    },
  });

  const deleteReviewMutation = useMutation({
    mutationFn: deleteReview,
    onSuccess: () => {
      setConfirmDeleteId(null);
      setFeedback('Customer review removed.');
      invalidateReviews();
    },
  });

  function handleSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPage(1);
    setAppliedSearch(searchInput.trim());
  }

  return (
    <div className="mx-auto flex w-full max-w-[1280px] flex-col gap-8 p-4 md:p-8">
      <header className="border-b border-outline pb-6">
        <p className="text-[11px] font-medium uppercase tracking-[1.2px] text-primary">
          Community Moderation
        </p>
        <h1 className="mt-1 font-headline text-[32px] font-medium leading-[1.12] text-on-surface md:text-[36px]">
          Product Reviews &amp; Replies
        </h1>
      </header>

      <section className="flex flex-col gap-3 border border-outline bg-surface-container-lowest p-5 sm:flex-row sm:items-center">
        <form onSubmit={handleSearch} className="flex flex-1 gap-2">
          <label htmlFor="admin-reviews-search" className="sr-only">
            Search reviews by product, customer, or comment
          </label>
          <input
            id="admin-reviews-search"
            type="search"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Search product name, customer, or review text..."
            className="min-h-11 flex-1 border border-outline bg-surface px-3.5 py-2 text-[14px] text-on-surface focus:border-primary focus-visible:ring-2 focus-visible:ring-accent/30"
          />
          <button
            type="submit"
            className="min-h-11 bg-primary px-5 py-2 text-[12px] font-medium uppercase tracking-[0.08em] text-on-primary transition-colors hover:bg-secondary"
          >
            Search
          </button>
        </form>

        <div className="flex flex-wrap items-center gap-3">
          <select
            aria-label="Filter by star rating"
            value={ratingFilter ?? ''}
            onChange={(e) => {
              setRatingFilter(
                e.target.value ? Number(e.target.value) : undefined,
              );
              setPage(1);
            }}
            className="min-h-11 border border-outline bg-surface px-3 py-2 text-[13px] text-on-surface focus:border-primary focus-visible:ring-2 focus-visible:ring-accent/30"
          >
            <option value="">All Ratings</option>
            {[5, 4, 3, 2, 1].map((star) => (
              <option key={star} value={star}>
                {star} Stars
              </option>
            ))}
          </select>

          <label className="inline-flex min-h-11 cursor-pointer items-center gap-2 border border-outline bg-surface px-3.5 text-[13px] text-on-surface">
            <input
              type="checkbox"
              checked={unrepliedOnly}
              onChange={(e) => {
                setUnrepliedOnly(e.target.checked);
                setPage(1);
              }}
              className="h-4 w-4 accent-primary"
            />
            <span>Unreplied only</span>
          </label>
        </div>
      </section>

      {feedback ? (
        <p
          role="status"
          className="border border-primary/30 bg-primary-container px-4 py-3 text-[13px] text-on-primary-container"
        >
          {feedback}
        </p>
      ) : null}
      {errorMsg ? (
        <p
          role="alert"
          className="border border-error bg-surface px-4 py-3 text-[13px] text-error"
        >
          {errorMsg}
        </p>
      ) : null}

      <div className="space-y-4">
        {reviewsQuery.isLoading ? (
          <p role="status" className="py-8 text-[14px] text-on-surface-variant">
            Loading reviews...
          </p>
        ) : reviews.length === 0 ? (
          <div className="border border-outline bg-surface-container-lowest p-12 text-center">
            <p className="font-headline text-[22px] font-medium text-on-surface">
              No reviews to moderate
            </p>
            <p className="mt-1 text-[13px] text-on-surface-variant">
              Customer reviews submitted after order delivery will appear here.
            </p>
          </div>
        ) : (
          reviews.map((review) => {
            const isReplying = replyingId === review.id;
            return (
              <article
                key={review.id}
                className="border border-outline bg-surface-container-lowest p-6"
              >
                <div className="flex flex-wrap items-start justify-between gap-4 border-b border-outline/70 pb-4">
                  <div>
                    <p className="text-[11px] font-medium uppercase tracking-[0.08em] text-on-surface-variant">
                      Order #{review.orderNumber}
                      {review.variantSummary
                        ? ` · ${review.variantSummary}`
                        : ''}
                    </p>
                    <h2 className="mt-1 font-headline text-[22px] font-medium leading-snug text-on-surface">
                      {review.productName}
                    </h2>
                    <div className="mt-2 flex flex-wrap items-center gap-3">
                      <span
                        className="inline-flex items-center gap-0.5 text-primary"
                        aria-label={`${review.rating} out of 5 stars`}
                      >
                        {[1, 2, 3, 4, 5].map((starIndex) => (
                          <span
                            key={starIndex}
                            className="material-symbols-outlined text-[16px]"
                            style={{
                              fontVariationSettings:
                                starIndex <= review.rating
                                  ? "'FILL' 1, 'wght' 400"
                                  : "'FILL' 0, 'wght' 300",
                            }}
                            aria-hidden="true"
                          >
                            star
                          </span>
                        ))}
                      </span>
                      <span className="text-[13px] font-medium text-on-surface">
                        {review.customer.name}
                      </span>
                      <span className="text-[12px] text-on-surface-variant">
                        {formatOrderDate(review.createdAt)}
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setReplyingId(review.id);
                        setReplyText(review.adminReply?.comment ?? '');
                        setErrorMsg(null);
                      }}
                      className="min-h-10 border border-on-surface px-4 py-1.5 text-[11px] font-medium uppercase tracking-[0.08em] text-on-surface transition-colors hover:bg-secondary hover:text-on-secondary"
                    >
                      {review.adminReply ? 'Edit Reply' : 'Reply'}
                    </button>

                    {confirmDeleteId === review.id ? (
                      <>
                        <button
                          type="button"
                          disabled={deleteReviewMutation.isPending}
                          onClick={() => deleteReviewMutation.mutate(review.id)}
                          className="min-h-10 bg-error px-3.5 py-1.5 text-[11px] font-medium uppercase tracking-[0.08em] text-on-error"
                        >
                          Confirm Delete
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="min-h-10 border border-outline px-3.5 py-1.5 text-[11px] font-medium uppercase tracking-[0.08em] text-on-surface"
                        >
                          Cancel
                        </button>
                      </>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(review.id)}
                        className="min-h-10 border border-error px-4 py-1.5 text-[11px] font-medium uppercase tracking-[0.08em] text-error transition-colors hover:bg-error hover:text-on-error"
                      >
                        Delete Review
                      </button>
                    )}
                  </div>
                </div>

                <p className="mt-4 text-[14px] leading-[1.65] text-on-surface">
                  {review.comment}
                </p>

                {review.adminReply && !isReplying ? (
                  <div className="mt-4 flex flex-wrap items-start justify-between gap-3 border-l-2 border-primary bg-surface p-4 text-[13px]">
                    <div>
                      <p className="text-[11px] font-medium uppercase tracking-[0.08em] text-primary">
                        VESTYLE Response ({review.adminReply.adminName})
                      </p>
                      <p className="mt-1.5 leading-relaxed text-on-surface">
                        {review.adminReply.comment}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => deleteReplyMutation.mutate(review.id)}
                      className="min-h-9 text-[11px] font-medium uppercase tracking-[0.08em] text-on-surface-variant transition-colors hover:text-error"
                    >
                      Remove Reply
                    </button>
                  </div>
                ) : null}

                {isReplying ? (
                  <div className="mt-4 space-y-3 border-t border-outline pt-4">
                    <label
                      htmlFor={`reply-input-${review.id}`}
                      className="block text-[11px] font-medium uppercase tracking-[0.08em] text-on-surface-variant"
                    >
                      Admin Reply (max 1 reply per review)
                    </label>
                    <textarea
                      id={`reply-input-${review.id}`}
                      rows={3}
                      value={replyText}
                      onChange={(e) => setReplyText(e.target.value)}
                      placeholder="Write an official VESTYLE response..."
                      className="w-full border border-outline bg-surface p-3 text-[13px] text-on-surface focus:border-primary focus-visible:ring-2 focus-visible:ring-accent/30"
                    />
                    <div className="flex gap-2">
                      <button
                        type="button"
                        disabled={
                          saveReplyMutation.isPending ||
                          replyText.trim().length < 2
                        }
                        onClick={() =>
                          saveReplyMutation.mutate({
                            review,
                            comment: replyText.trim(),
                          })
                        }
                        className="min-h-10 bg-primary px-5 py-1.5 text-[11px] font-medium uppercase tracking-[0.08em] text-on-primary transition-colors hover:bg-secondary disabled:opacity-50"
                      >
                        Save Reply
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setReplyingId(null);
                          setReplyText('');
                        }}
                        className="min-h-10 border border-outline px-4 py-1.5 text-[11px] font-medium uppercase tracking-[0.08em] text-on-surface"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                ) : null}
              </article>
            );
          })
        )}

        {meta && meta.totalPages > 1 ? (
          <div className="flex items-center justify-between pt-2 text-[13px]">
            <span className="tabular-nums text-on-surface-variant">
              Page {meta.page} of {meta.totalPages}
            </span>
            <div className="flex gap-2">
              <button
                type="button"
                disabled={meta.page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="min-h-10 border border-outline bg-surface-container-lowest px-4 py-1.5 text-[12px] font-medium uppercase tracking-[0.08em] text-on-surface transition-colors hover:border-on-surface disabled:opacity-40"
              >
                Previous
              </button>
              <button
                type="button"
                disabled={meta.page >= meta.totalPages}
                onClick={() => setPage((p) => Math.min(meta.totalPages, p + 1))}
                className="min-h-10 border border-outline bg-surface-container-lowest px-4 py-1.5 text-[12px] font-medium uppercase tracking-[0.08em] text-on-surface transition-colors hover:border-on-surface disabled:opacity-40"
              >
                Next
              </button>
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}
