import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { formatOrderDate } from '@/features/orders/order-status';
import { fetchProductReviews } from '@/services/reviews.service';

interface ProductReviewsSectionProps {
  productId: string;
}

export function ProductReviewsSection({
  productId,
}: ProductReviewsSectionProps) {
  const [ratingFilter, setRatingFilter] = useState<number | undefined>(
    undefined,
  );
  const [sortBy, setSortBy] = useState<'newest' | 'highest' | 'lowest'>(
    'newest',
  );
  const [page, setPage] = useState(1);

  const reviewsQuery = useQuery({
    queryKey: ['product-reviews', productId, ratingFilter, sortBy, page],
    queryFn: () =>
      fetchProductReviews(productId, {
        page,
        limit: 8,
        rating: ratingFilter,
        sortBy,
      }),
  });

  const reviews = reviewsQuery.data?.data ?? [];
  const meta = reviewsQuery.data?.meta;

  return (
    <section aria-labelledby="product-reviews-heading">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-outline pb-6">
        <div>
          <span className="text-[11px] font-medium uppercase tracking-[1.2px] text-primary">
            Verified Customer Feedback
          </span>
          <h2
            id="product-reviews-heading"
            className="mt-1 font-headline text-[30px] font-medium text-on-surface md:text-[36px]"
          >
            Reviews ({meta?.totalReviews ?? 0})
          </h2>
          {meta && meta.totalReviews > 0 ? (
            <p className="mt-1 text-[14px] tabular-nums text-on-surface-variant">
              Average Rating:{' '}
              <strong className="text-on-surface">
                {meta.averageRating.toFixed(1)} / 5.0
              </strong>
            </p>
          ) : null}
        </div>

        <div className="flex flex-wrap gap-2">
          <select
            aria-label="Filter reviews by rating"
            value={ratingFilter ?? ''}
            onChange={(e) => {
              setRatingFilter(
                e.target.value ? Number(e.target.value) : undefined,
              );
              setPage(1);
            }}
            className="min-h-11 border border-outline bg-surface-container-lowest px-4 py-2 text-[12px] font-medium uppercase tracking-[0.06em] text-on-surface focus:border-primary"
          >
            <option value="">All Ratings</option>
            {[5, 4, 3, 2, 1].map((star) => (
              <option key={star} value={star}>
                {star} Stars
              </option>
            ))}
          </select>

          <select
            aria-label="Sort reviews"
            value={sortBy}
            onChange={(e) => {
              setSortBy(e.target.value as 'newest' | 'highest' | 'lowest');
              setPage(1);
            }}
            className="min-h-11 border border-outline bg-surface-container-lowest px-4 py-2 text-[12px] font-medium uppercase tracking-[0.06em] text-on-surface focus:border-primary"
          >
            <option value="newest">Newest First</option>
            <option value="highest">Highest Rated</option>
            <option value="lowest">Lowest Rated</option>
          </select>
        </div>
      </div>

      <div className="mt-8">
        {reviewsQuery.isLoading ? (
          <p role="status" className="text-[14px] text-on-surface-variant">
            Loading verified customer reviews...
          </p>
        ) : reviewsQuery.isError ? (
          <p role="alert" className="text-[14px] text-error">
            Unable to load reviews for this product right now.
          </p>
        ) : reviews.length === 0 ? (
          <div className="border border-outline bg-surface p-8 text-center">
            <p className="text-[14px] text-on-surface-variant">
              No customer reviews yet. Verified buyers can share a review from
              My Orders once their delivery is completed.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {reviews.map((review) => (
              <article
                key={review.id}
                className="flex flex-col justify-between border border-outline bg-surface-container-lowest p-6"
              >
                <div>
                  <div className="flex flex-wrap items-start justify-between gap-2 border-b border-outline pb-3">
                    <div>
                      <p className="text-[14px] font-medium text-on-surface">
                        {review.customer.name}
                      </p>
                      {review.variantSummary ? (
                        <p className="mt-0.5 text-[11px] font-medium uppercase tracking-[1px] text-on-surface-variant">
                          {review.variantSummary}
                        </p>
                      ) : null}
                    </div>
                    <div className="text-right">
                      <div
                        className="flex items-center justify-end gap-0.5 text-primary"
                        aria-label={`${review.rating} out of 5 stars`}
                      >
                        {[1, 2, 3, 4, 5].map((star) => (
                          <span
                            key={star}
                            className="material-symbols-outlined text-[16px]"
                            aria-hidden="true"
                            style={
                              star <= review.rating
                                ? { fontVariationSettings: "'FILL' 1" }
                                : undefined
                            }
                          >
                            star
                          </span>
                        ))}
                      </div>
                      <p className="mt-0.5 text-[11px] tabular-nums text-on-surface-variant">
                        {formatOrderDate(review.createdAt)}
                      </p>
                    </div>
                  </div>

                  <p className="mt-4 text-[14px] leading-[1.65] text-on-surface">
                    {review.comment}
                  </p>
                </div>

                {review.adminReply ? (
                  <div className="mt-4 border-l-2 border-primary bg-surface p-4 text-[13px]">
                    <p className="text-[11px] font-medium uppercase tracking-[1.1px] text-primary">
                      VESTYLE Response
                    </p>
                    <p className="mt-1 leading-[1.6] text-on-surface">
                      {review.adminReply.comment}
                    </p>
                  </div>
                ) : null}
              </article>
            ))}
          </div>
        )}

        {meta && meta.totalPages > 1 ? (
          <div className="mt-6 flex items-center justify-between border-t border-outline pt-4 text-[13px]">
            <span className="text-on-surface-variant tabular-nums">
              Page {meta.page} of {meta.totalPages}
            </span>
            <div className="flex gap-2">
              <button
                type="button"
                disabled={meta.page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="min-h-10 border border-outline bg-surface-container-lowest px-4 py-1.5 text-[11px] font-medium uppercase tracking-[1px] text-on-surface transition-colors duration-150 hover:border-on-surface disabled:opacity-40"
              >
                Previous
              </button>
              <button
                type="button"
                disabled={meta.page >= meta.totalPages}
                onClick={() =>
                  setPage((p) => Math.min(meta.totalPages, p + 1))
                }
                className="min-h-10 border border-outline bg-surface-container-lowest px-4 py-1.5 text-[11px] font-medium uppercase tracking-[1px] text-on-surface transition-colors duration-150 hover:border-on-surface disabled:opacity-40"
              >
                Next
              </button>
            </div>
          </div>
        ) : null}
      </div>
    </section>
  );
}
