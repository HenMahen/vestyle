import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link, useSearchParams } from 'react-router-dom';
import {
  formatCountdown,
  formatOrderDate,
  formatOrderDateTime,
  formatPaymentMethod,
  getCompletedTimelineIndex,
  ORDER_STATUS_META,
  ORDER_TIMELINE_STAGES,
  REFUND_STATUS_META,
} from '@/features/orders/order-status';
import { ApiClientError } from '@/services/api-client';
import {
  cancelOrder,
  createMidtransToken,
  fetchMyOrders,
  fetchOrderDetail,
  requestRefund,
  simulatePaymentSuccess,
  syncMidtransPayment,
} from '@/services/orders.service';
import {
  createReview,
  deleteReview,
  updateReview,
} from '@/services/reviews.service';
import { useToastStore } from '@/stores/toast.store';
import type {
  OrderDetail,
  OrderItemSnapshot,
  OrderStatus,
} from '@/types/order.types';
import { formatIDR } from '@/utils/currency';
import { openMidtransSnapPopup } from '@/utils/midtrans-snap';

const STATUS_FILTER_PILLS: Array<{ label: string; value: OrderStatus | 'ALL' }> =
  [
    { label: 'All', value: 'ALL' },
    { label: 'Unpaid', value: 'UNPAID' },
    { label: 'Paid', value: 'PAID' },
    { label: 'Processing', value: 'PROCESSING' },
    { label: 'Shipped', value: 'SHIPPED' },
    { label: 'Delivered', value: 'DELIVERED' },
    { label: 'Cancelled', value: 'CANCELLED' },
    { label: 'Expired', value: 'EXPIRED' },
  ];

type DateRangeKey = 'ALL' | '30D' | '90D' | 'YEAR';

function computeStartDateIso(range: DateRangeKey): string | undefined {
  const now = new Date();
  if (range === '30D') {
    return new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000).toISOString();
  }
  if (range === '90D') {
    return new Date(now.getTime() - 90 * 24 * 60 * 60 * 1000).toISOString();
  }
  if (range === 'YEAR') {
    return new Date(now.getUTCFullYear(), 0, 1).toISOString();
  }
  return undefined;
}

export function OrdersPage() {
  const queryClient = useQueryClient();
  const [searchParams, setSearchParams] = useSearchParams();
  const pushToast = useToastStore((state) => state.pushToast);

  const [statusFilter, setStatusFilter] = useState<OrderStatus | 'ALL'>('ALL');
  const [dateRange, setDateRange] = useState<DateRangeKey>('ALL');
  const [searchInput, setSearchInput] = useState('');
  const [appliedSearch, setAppliedSearch] = useState('');
  const [page, setPage] = useState(1);

  const selectedOrderId = searchParams.get('orderId');
  const payNowFlag = searchParams.get('payNow') === '1';
  const channelHint = searchParams.get('channel') || undefined;
  const autoOpenedOrderRef = useRef<string | null>(null);

  const [activeActionMode, setActiveActionMode] = useState<
    'none' | 'cancel' | 'refund'
  >('none');
  const [reasonText, setReasonText] = useState('');
  const [drawerError, setDrawerError] = useState<string | null>(null);
  const [reviewingItemId, setReviewingItemId] = useState<string | null>(null);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');
  const [nowMs, setNowMs] = useState(() => Date.now());

  const startDate = useMemo(() => computeStartDateIso(dateRange), [dateRange]);

  const ordersQuery = useQuery({
    queryKey: ['my-orders', statusFilter, dateRange, appliedSearch, page],
    queryFn: () =>
      fetchMyOrders({
        page,
        limit: 10,
        status: statusFilter === 'ALL' ? undefined : statusFilter,
        search: appliedSearch || undefined,
        startDate,
      }),
  });

  const detailQuery = useQuery({
    queryKey: ['order-detail', selectedOrderId],
    queryFn: () => fetchOrderDetail(selectedOrderId!),
    enabled: Boolean(selectedOrderId),
  });

  const activeOrder: OrderDetail | null = useMemo(() => {
    if (!selectedOrderId) return null;
    if (detailQuery.data) return detailQuery.data;
    return (
      ordersQuery.data?.data.find((item) => item.id === selectedOrderId) ?? null
    );
  }, [selectedOrderId, detailQuery.data, ordersQuery.data]);

  useEffect(() => {
    const hasActiveUnpaid =
      activeOrder?.status === 'UNPAID' ||
      Boolean(ordersQuery.data?.data.some((o) => o.status === 'UNPAID'));
    if (!hasActiveUnpaid) return;

    const timer = window.setInterval(() => {
      setNowMs(Date.now());
    }, 1000);
    return () => window.clearInterval(timer);
  }, [activeOrder?.status, ordersQuery.data]);

  useEffect(() => {
    if (!selectedOrderId) return;
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        closeDrawer();
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  function openDrawer(orderId: string) {
    setActiveActionMode('none');
    setReasonText('');
    setDrawerError(null);
    setReviewingItemId(null);
    const next = new URLSearchParams(searchParams);
    next.set('orderId', orderId);
    setSearchParams(next);
  }

  function closeDrawer() {
    setActiveActionMode('none');
    setReasonText('');
    setDrawerError(null);
    setReviewingItemId(null);
    const next = new URLSearchParams(searchParams);
    next.delete('orderId');
    setSearchParams(next);
  }

  function invalidateOrderQueries(orderId?: string) {
    void queryClient.invalidateQueries({ queryKey: ['my-orders'] });
    if (orderId) {
      void queryClient.invalidateQueries({
        queryKey: ['order-detail', orderId],
      });
    }
    void queryClient.invalidateQueries({ queryKey: ['products'] });
  }

  const syncMidtransMutation = useMutation({
    mutationFn: (paymentId: string) => syncMidtransPayment(paymentId),
    onSuccess: (result) => {
      setDrawerError(null);
      invalidateOrderQueries(result.orderId);
      if (result.orderStatus === 'PAID') {
        pushToast(
          'Midtrans payment confirmed! Order status is now PAID.',
          'success',
        );
      } else {
        pushToast(
          `Midtrans status: ${result.midtransStatus}. Complete payment in Snap/Simulator then click Check Status.`,
          'info',
        );
      }
    },
    onError: (error) => {
      if (error instanceof ApiClientError) {
        setDrawerError(error.message);
      } else {
        setDrawerError('Unable to check Midtrans payment status.');
      }
    },
  });

  const payMidtransMutation = useMutation({
    mutationFn: ({
      paymentId,
      channel,
    }: {
      paymentId: string;
      channel?: string;
    }) => createMidtransToken(paymentId, channel),
    onSuccess: async (session, variables) => {
      setDrawerError(null);
      await openMidtransSnapPopup({
        token: session.token,
        redirectUrl: session.redirectUrl,
        clientKey: session.clientKey,
        isProduction: session.isProduction,
        callbacks: {
          onSuccess: () => {
            syncMidtransMutation.mutate(variables.paymentId);
          },
          onPending: () => {
            syncMidtransMutation.mutate(variables.paymentId);
          },
          onError: () => {
            setDrawerError(
              'Midtrans payment was not completed. Please try again.',
            );
          },
          onClose: () => {
            syncMidtransMutation.mutate(variables.paymentId);
          },
        },
      });
    },
    onError: (error) => {
      if (error instanceof ApiClientError) {
        setDrawerError(error.message);
      } else {
        setDrawerError('Unable to start Midtrans Snap payment.');
      }
    },
  });

  const triggerMidtransPay = useCallback(
    (paymentId: string, channel?: string) => {
      payMidtransMutation.mutate({ paymentId, channel });
    },
    [payMidtransMutation],
  );

  useEffect(() => {
    if (
      !payNowFlag ||
      !activeOrder ||
      activeOrder.status !== 'UNPAID' ||
      !activeOrder.payment
    ) {
      return;
    }
    if (autoOpenedOrderRef.current === activeOrder.id) {
      return;
    }
    autoOpenedOrderRef.current = activeOrder.id;
    const nextParams = new URLSearchParams(searchParams);
    nextParams.delete('payNow');
    nextParams.delete('channel');
    setSearchParams(nextParams, { replace: true });
    triggerMidtransPay(activeOrder.payment.id, channelHint);
  }, [
    payNowFlag,
    activeOrder,
    channelHint,
    searchParams,
    setSearchParams,
    triggerMidtransPay,
  ]);

  const simulatePaymentMutation = useMutation({
    mutationFn: (paymentId: string) => simulatePaymentSuccess(paymentId),
    onSuccess: (result) => {
      setDrawerError(null);
      invalidateOrderQueries(result.orderId);
      pushToast(
        'Simulated payment confirmed. Order status is now PAID.',
        'success',
      );
    },
    onError: (error) => {
      if (error instanceof ApiClientError) {
        setDrawerError(error.message);
        if (error.statusCode === 409 && selectedOrderId) {
          invalidateOrderQueries(selectedOrderId);
        }
      } else {
        setDrawerError('Unable to complete simulated payment.');
      }
    },
  });

  const cancelOrderMutation = useMutation({
    mutationFn: ({ orderId, reason }: { orderId: string; reason?: string }) =>
      cancelOrder(orderId, reason),
    onSuccess: (updated) => {
      setActiveActionMode('none');
      setReasonText('');
      setDrawerError(null);
      invalidateOrderQueries(updated.id);
      pushToast(
        updated.refundStatus === 'REFUND_PENDING'
          ? 'Order cancelled and refund request submitted for review.'
          : 'Order cancelled and reserved stock released.',
        'info',
      );
    },
    onError: (error) => {
      if (error instanceof ApiClientError) {
        setDrawerError(error.errors?.[0]?.message || error.message);
      } else {
        setDrawerError('Unable to cancel this order.');
      }
    },
  });

  const requestRefundMutation = useMutation({
    mutationFn: ({ orderId, reason }: { orderId: string; reason: string }) =>
      requestRefund(orderId, reason),
    onSuccess: (refund) => {
      setActiveActionMode('none');
      setReasonText('');
      setDrawerError(null);
      invalidateOrderQueries(refund.orderId);
      pushToast('Refund request submitted for admin review.', 'success');
    },
    onError: (error) => {
      if (error instanceof ApiClientError) {
        setDrawerError(error.errors?.[0]?.message || error.message);
      } else {
        setDrawerError('Unable to submit refund request.');
      }
    },
  });

  const saveReviewMutation = useMutation({
    mutationFn: ({
      item,
      rating,
      comment,
    }: {
      item: OrderItemSnapshot;
      rating: number;
      comment: string;
    }) =>
      item.review
        ? updateReview(item.review.id, { rating, comment })
        : createReview({ orderItemId: item.id, rating, comment }),
    onSuccess: (_res, vars) => {
      setReviewingItemId(null);
      setReviewComment('');
      setDrawerError(null);
      if (selectedOrderId) invalidateOrderQueries(selectedOrderId);
      void queryClient.invalidateQueries({
        queryKey: ['product-reviews', vars.item.productId],
      });
      pushToast(
        vars.item.review ? 'Review updated.' : 'Review submitted. Thank you.',
        'success',
      );
    },
    onError: (error) => {
      setDrawerError(
        error instanceof ApiClientError
          ? error.errors?.[0]?.message || error.message
          : 'Unable to save review.',
      );
    },
  });

  const deleteReviewMutation = useMutation({
    mutationFn: ({ reviewId }: { reviewId: string; productId: string }) =>
      deleteReview(reviewId),
    onSuccess: (_res, vars) => {
      setReviewingItemId(null);
      if (selectedOrderId) invalidateOrderQueries(selectedOrderId);
      void queryClient.invalidateQueries({
        queryKey: ['product-reviews', vars.productId],
      });
      pushToast('Review deleted.', 'info');
    },
    onError: (error) => {
      setDrawerError(
        error instanceof ApiClientError
          ? error.message
          : 'Unable to delete review.',
      );
    },
  });

  function handleSearchSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPage(1);
    setAppliedSearch(searchInput.trim());
  }

  function handleConfirmCancel(order: OrderDetail) {
    setDrawerError(null);
    if (order.status === 'PAID' && reasonText.trim().length < 3) {
      setDrawerError(
        'Please enter a cancellation reason (at least 3 characters) for a paid order.',
      );
      return;
    }
    cancelOrderMutation.mutate({
      orderId: order.id,
      reason: reasonText.trim() || undefined,
    });
  }

  function handleConfirmRefund(order: OrderDetail) {
    setDrawerError(null);
    if (reasonText.trim().length < 5) {
      setDrawerError(
        'Please enter a refund reason of at least 5 characters.',
      );
      return;
    }
    requestRefundMutation.mutate({
      orderId: order.id,
      reason: reasonText.trim(),
    });
  }

  const orders = ordersQuery.data?.data ?? [];
  const meta = ordersQuery.data?.meta;

  const activeCountdown = activeOrder
    ? formatCountdown(activeOrder.reservationExpiresAt, nowMs)
    : null;

  return (
    <div className="mx-auto flex max-w-[1440px] flex-col gap-8 px-4 py-10 sm:px-8 lg:px-12 lg:py-14">
      {/* Page Heading & Account Sub-Navigation matching my-orders-UI.html */}
      <header className="flex flex-col justify-between gap-6 border-b border-outline pb-6 md:flex-row md:items-end">
        <div className="flex flex-col gap-1.5">
          <span className="text-[11px] font-medium uppercase tracking-[1.2px] text-primary">
            Client Archive
          </span>
          <h1 className="font-display text-[36px] font-normal leading-[1.1] text-on-surface md:text-[52px]">
            My Orders
          </h1>
          <p className="max-w-prose text-[14px] leading-[1.6] text-on-surface-variant">
            Review your order history, follow shipment milestones, inspect
            receipts, submit verified reviews, or cancel eligible orders prior
            to dispatch.
          </p>
        </div>

        <nav
          aria-label="Account sections"
          className="flex flex-wrap items-center gap-2"
        >
          <span
            aria-current="page"
            className="inline-flex min-h-11 items-center border border-primary bg-primary px-5 py-2 text-[11px] font-medium uppercase tracking-[1.1px] text-on-primary"
          >
            My Orders
          </span>
          <Link
            to="/account"
            className="inline-flex min-h-11 items-center border border-outline bg-surface-container-lowest px-5 py-2 text-[11px] font-medium uppercase tracking-[1.1px] text-on-surface transition-colors duration-150 hover:border-on-surface"
          >
            My Account / Profile
          </Link>
        </nav>
      </header>

      {/* Filter & Search Bar matching my-orders-UI.html */}
      <section
        aria-label="Filter and search orders"
        className="flex flex-col gap-4 border border-outline bg-surface-container-lowest p-5"
      >
        <div className="flex flex-wrap items-center gap-2">
          {STATUS_FILTER_PILLS.map((pill) => {
            const active = statusFilter === pill.value;
            return (
              <button
                key={pill.value}
                type="button"
                onClick={() => {
                  setStatusFilter(pill.value);
                  setPage(1);
                }}
                aria-pressed={active}
                className={`min-h-10 border px-4 py-1.5 text-[11px] font-medium uppercase tracking-[1px] transition-colors duration-150 ${
                  active
                    ? 'border-on-surface bg-secondary text-on-secondary'
                    : 'border-outline bg-surface-container-lowest text-on-surface-variant hover:border-on-surface hover:text-on-surface'
                }`}
              >
                {pill.label}
              </button>
            );
          })}
        </div>

        <div className="flex flex-col gap-3 border-t border-outline pt-4 sm:flex-row sm:items-center">
          <form onSubmit={handleSearchSubmit} className="flex flex-1 gap-2">
            <label htmlFor="orders-search-input" className="sr-only">
              Search by order number or garment name
            </label>
            <input
              id="orders-search-input"
              type="search"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search order ID (#VST-...) or piece name..."
              className="min-h-11 flex-1 border border-outline bg-surface-container-lowest px-4 py-2 text-[14px] text-on-surface focus:border-primary"
            />
            <button
              type="submit"
              className="min-h-11 bg-primary px-5 py-2 text-[12px] font-medium uppercase tracking-[0.08em] text-on-primary transition-colors duration-150 hover:bg-secondary"
            >
              Search
            </button>
          </form>

          <div className="flex items-center gap-2.5">
            <label
              htmlFor="orders-date-range"
              className="text-[11px] font-medium uppercase tracking-[1.1px] text-on-surface-variant whitespace-nowrap"
            >
              Date Range
            </label>
            <select
              id="orders-date-range"
              value={dateRange}
              onChange={(e) => {
                setDateRange(e.target.value as DateRangeKey);
                setPage(1);
              }}
              className="min-h-11 border border-outline bg-surface-container-lowest px-4 py-2 text-[13px] text-on-surface focus:border-primary"
            >
              <option value="ALL">All Dates</option>
              <option value="30D">Last 30 Days</option>
              <option value="90D">Last 3 Months</option>
              <option value="YEAR">This Year</option>
            </select>
          </div>
        </div>
      </section>

      {/* Orders List */}
      <section aria-label="Order history" className="flex flex-col gap-6">
        {ordersQuery.isLoading ? (
          <div className="space-y-4" role="status">
            {[1, 2, 3].map((row) => (
              <div
                key={row}
                className="h-44 border border-outline bg-surface-container-lowest p-6"
              >
                <div className="h-5 w-1/3 bg-surface-container-low" />
                <div className="mt-4 h-3 w-full bg-surface-container-low" />
              </div>
            ))}
          </div>
        ) : ordersQuery.isError ? (
          <div
            role="alert"
            className="border border-error bg-surface-container-lowest p-8 text-center"
          >
            <p className="text-[14px] text-error">
              Unable to load your order history right now.
            </p>
            <button
              type="button"
              onClick={() => void ordersQuery.refetch()}
              className="mt-4 min-h-11 bg-primary px-6 py-2 text-[12px] font-medium uppercase tracking-[0.08em] text-on-primary hover:bg-secondary"
            >
              Retry
            </button>
          </div>
        ) : orders.length === 0 ? (
          <div className="flex flex-col items-center gap-3 border border-outline bg-surface-container-lowest p-12 text-center">
            <span
              className="material-symbols-outlined text-[32px] text-on-surface-variant"
              aria-hidden="true"
            >
              inventory_2
            </span>
            <h2 className="font-headline text-[28px] font-medium text-on-surface">
              No orders found
            </h2>
            <p className="max-w-md text-[14px] text-on-surface-variant">
              {statusFilter !== 'ALL' || appliedSearch || dateRange !== 'ALL'
                ? 'Adjust your status, search, or date range filter to view your VESTYLE order archive.'
                : 'Your placed orders and shipment progress will appear here.'}
            </p>
            {statusFilter !== 'ALL' || appliedSearch || dateRange !== 'ALL' ? (
              <button
                type="button"
                onClick={() => {
                  setStatusFilter('ALL');
                  setDateRange('ALL');
                  setSearchInput('');
                  setAppliedSearch('');
                  setPage(1);
                }}
                className="mt-2 min-h-11 border border-on-surface bg-surface-container-lowest px-6 py-2 text-[12px] font-medium uppercase tracking-[0.08em] text-on-surface hover:bg-secondary hover:text-on-secondary"
              >
                Reset Filters
              </button>
            ) : (
              <Link
                to="/"
                className="mt-2 inline-flex min-h-11 items-center bg-primary px-6 py-2.5 text-[12px] font-medium uppercase tracking-[0.08em] text-on-primary hover:bg-secondary"
              >
                Browse Collection
              </Link>
            )}
          </div>
        ) : (
          <>
            {orders.map((order) => {
              const statusMeta = ORDER_STATUS_META[order.status];
              const refundMeta =
                order.refundStatus !== 'NOT_REQUESTED'
                  ? REFUND_STATUS_META[order.refundStatus]
                  : null;
              const completedIdx = getCompletedTimelineIndex(
                order.status,
                order.paidAt,
              );
              const countdown =
                order.status === 'UNPAID'
                  ? formatCountdown(order.reservationExpiresAt, nowMs)
                  : null;

              const leadItem = order.items[0];
              const extraCount = Math.max(0, order.items.length - 1);

              return (
                <article
                  key={order.id}
                  className="flex flex-col gap-6 border border-outline bg-surface-container-lowest p-6"
                >
                  {/* 4-Metric Header matching my-orders-UI.html */}
                  <div className="flex flex-col justify-between gap-4 border-b border-outline pb-4 md:flex-row md:items-center">
                    <div className="flex flex-wrap items-center gap-6">
                      <div className="flex flex-col">
                        <span className="text-[11px] font-medium uppercase tracking-[1px] text-on-surface-variant">
                          Order Number
                        </span>
                        <span className="text-[15px] font-medium tabular-nums text-on-surface">
                          #{order.orderNumber}
                        </span>
                      </div>
                      <div className="flex flex-col">
                        <span className="text-[11px] font-medium uppercase tracking-[1px] text-on-surface-variant">
                          Order Date
                        </span>
                        <span className="text-[14px] tabular-nums text-on-surface">
                          {formatOrderDate(order.createdAt)}
                        </span>
                      </div>
                      <div className="flex flex-col">
                        <span className="text-[11px] font-medium uppercase tracking-[1px] text-on-surface-variant">
                          Payment
                        </span>
                        <span className="text-[14px] text-on-surface">
                          {formatPaymentMethod(order.payment?.method)}
                        </span>
                      </div>
                      <div className="flex flex-col">
                        <span className="text-[11px] font-medium uppercase tracking-[1px] text-on-surface-variant">
                          Total
                        </span>
                        <span className="text-[15px] font-medium tabular-nums text-on-surface">
                          {formatIDR(order.total)}
                        </span>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`px-3 py-1 text-[11px] font-medium uppercase tracking-[1px] ${statusMeta.badgeClass}`}
                      >
                        {statusMeta.label}
                      </span>
                      {refundMeta ? (
                        <span
                          className={`px-3 py-1 text-[11px] font-medium uppercase tracking-[1px] ${refundMeta.badgeClass}`}
                        >
                          {refundMeta.label}
                        </span>
                      ) : null}
                    </div>
                  </div>

                  {/* Middle Row: Items Summary + 5-Stage Horizontal Bar Stepper */}
                  <div className="grid grid-cols-1 items-center gap-6 lg:grid-cols-12">
                    <div className="flex flex-col gap-1 lg:col-span-5">
                      <h2 className="font-headline text-[22px] font-medium text-on-surface">
                        {leadItem?.productName ?? 'Order Items'}
                        {extraCount > 0
                          ? ` & ${extraCount} other piece${extraCount === 1 ? '' : 's'}`
                          : ''}
                      </h2>
                      <p className="text-[13px] text-on-surface-variant">
                        {leadItem?.size ? `Size ${leadItem.size} · ` : ''}Ship
                        to {order.shippingAddress.city},{' '}
                        {order.shippingAddress.province}
                      </p>
                    </div>

                    <div
                      aria-label="Order tracking progress"
                      className="lg:col-span-7"
                    >
                      <div className="grid grid-cols-5 gap-2">
                        {ORDER_TIMELINE_STAGES.map((stage, idx) => {
                          const reached = idx <= completedIdx;
                          return (
                            <div
                              key={stage.key}
                              className="flex flex-col gap-1.5"
                            >
                              <div
                                className={`h-1.5 ${
                                  reached ? 'bg-primary' : 'bg-outline'
                                }`}
                              />
                              <span
                                className={`truncate text-[10px] font-medium uppercase tracking-[0.8px] sm:text-[11px] ${
                                  reached
                                    ? 'text-on-surface'
                                    : 'text-on-surface-variant'
                                }`}
                              >
                                {stage.label}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                      {order.status === 'CANCELLED' ||
                      order.status === 'EXPIRED' ? (
                        <p className="mt-2 text-[12px] text-error">
                          {order.status === 'EXPIRED'
                            ? 'Payment window expired. Stock reservation has been released.'
                            : `Order cancelled.${order.cancellationReason ? ` Reason: ${order.cancellationReason}` : ''}`}
                        </p>
                      ) : null}
                    </div>
                  </div>

                  {/* Footer Actions */}
                  <div className="flex flex-wrap items-center justify-between gap-4 border-t border-outline pt-4">
                    <span className="text-[13px] text-on-surface-variant">
                      {order.status === 'UNPAID' && countdown && !countdown.expired
                        ? `Reservation expires in ${countdown.label}. Complete simulated payment to confirm.`
                        : `Recipient: ${order.shippingAddress.recipientName}`}
                    </span>

                    <div className="ml-auto flex flex-wrap items-center gap-2">
                      {order.status === 'UNPAID' &&
                      countdown &&
                      !countdown.expired ? (
                        <button
                          type="button"
                          onClick={() => openDrawer(order.id)}
                          className="min-h-11 bg-primary px-5 py-2 text-[12px] font-medium uppercase tracking-[0.08em] text-on-primary transition-colors duration-150 hover:bg-secondary"
                        >
                          Simulate Payment ({countdown.label})
                        </button>
                      ) : null}

                      <button
                        type="button"
                        onClick={() => openDrawer(order.id)}
                        className="min-h-11 border border-on-surface bg-secondary px-5 py-2 text-[12px] font-medium uppercase tracking-[0.08em] text-on-secondary transition-colors duration-150 hover:border-primary hover:bg-primary"
                      >
                        Order Details
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}

            {meta && meta.totalPages > 1 ? (
              <div className="flex items-center justify-between border-t border-outline pt-4 text-[13px]">
                <span className="tabular-nums text-on-surface-variant">
                  Page {meta.page} of {meta.totalPages} ({meta.totalItems}{' '}
                  orders)
                </span>
                <div className="flex gap-2">
                  <button
                    type="button"
                    disabled={meta.page <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    className="min-h-10 border border-outline bg-surface-container-lowest px-4 py-1.5 text-[11px] font-medium uppercase tracking-[1px] text-on-surface hover:border-on-surface disabled:opacity-40"
                  >
                    Previous
                  </button>
                  <button
                    type="button"
                    disabled={meta.page >= meta.totalPages}
                    onClick={() =>
                      setPage((p) => Math.min(meta.totalPages, p + 1))
                    }
                    className="min-h-10 border border-outline bg-surface-container-lowest px-4 py-1.5 text-[11px] font-medium uppercase tracking-[1px] text-on-surface hover:border-on-surface disabled:opacity-40"
                  >
                    Next
                  </button>
                </div>
              </div>
            ) : null}
          </>
        )}
      </section>

      {/* Order Details & Payment Simulation Side Drawer */}
      {selectedOrderId ? (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-secondary/25"
          onClick={closeDrawer}
        >
          <aside
            role="dialog"
            aria-modal="true"
            aria-labelledby="order-drawer-title"
            onClick={(e) => e.stopPropagation()}
            className="flex h-full w-full flex-col overflow-y-auto border-l border-outline bg-surface-container-lowest p-6 sm:w-[480px]"
          >
            <div className="flex items-start justify-between gap-4 border-b border-outline pb-4">
              <div>
                <p className="text-[11px] font-medium uppercase tracking-[1.2px] text-primary">
                  Order Receipt &amp; Actions
                </p>
                <h2
                  id="order-drawer-title"
                  className="mt-1 font-headline text-[28px] font-medium tabular-nums text-on-surface"
                >
                  {activeOrder ? `#${activeOrder.orderNumber}` : 'Order Details'}
                </h2>
              </div>

              <button
                type="button"
                onClick={closeDrawer}
                aria-label="Close order details drawer"
                className="inline-flex h-10 w-10 items-center justify-center border border-outline bg-surface-container-lowest text-on-surface transition-colors duration-150 hover:border-on-surface"
              >
                <span
                  className="material-symbols-outlined text-[20px]"
                  aria-hidden="true"
                >
                  close
                </span>
              </button>
            </div>

            {detailQuery.isLoading && !activeOrder ? (
              <p
                role="status"
                className="mt-6 text-[14px] text-on-surface-variant"
              >
                Loading order details...
              </p>
            ) : detailQuery.isError && !activeOrder ? (
              <p role="alert" className="mt-6 text-[14px] text-error">
                Unable to load this order. It may not exist or belong to another
                account.
              </p>
            ) : activeOrder ? (
              <div className="mt-5 flex flex-1 flex-col gap-6">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`px-2.5 py-1 text-[11px] font-medium uppercase tracking-[1px] ${ORDER_STATUS_META[activeOrder.status].badgeClass}`}
                  >
                    Order: {ORDER_STATUS_META[activeOrder.status].label}
                  </span>
                  <span className="border border-outline bg-surface px-2.5 py-1 text-[11px] font-medium uppercase tracking-[1px] text-on-surface">
                    Payment: {activeOrder.paymentStatus}
                  </span>
                  {activeOrder.refundStatus !== 'NOT_REQUESTED' ? (
                    <span
                      className={`px-2.5 py-1 text-[11px] font-medium uppercase tracking-[1px] ${REFUND_STATUS_META[activeOrder.refundStatus].badgeClass}`}
                    >
                      {REFUND_STATUS_META[activeOrder.refundStatus].label}
                    </span>
                  ) : null}
                </div>

                {activeOrder.status === 'UNPAID' && activeOrder.payment ? (
                  <div className="border border-primary bg-surface p-5">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-[11px] font-medium uppercase tracking-[1.1px] text-primary">
                        Stock Reservation Window
                      </p>
                      <span className="font-mono text-[15px] font-semibold tabular-nums text-on-surface">
                        {activeCountdown?.label}
                      </span>
                    </div>
                    <p className="mt-2 text-[13px] text-on-surface-variant">
                      Method: {formatPaymentMethod(activeOrder.payment.method)}.
                      Pay using Midtrans Sandbox (QRIS / Virtual Account) before
                      the 1-hour reservation expires.
                    </p>
                    {activeCountdown?.expired ? (
                      <button
                        type="button"
                        onClick={() => invalidateOrderQueries(activeOrder.id)}
                        className="mt-4 min-h-11 w-full border border-on-surface bg-surface-container-lowest px-4 py-2 text-[12px] font-medium uppercase tracking-[0.08em] text-on-surface"
                      >
                        Refresh Expired Order Status
                      </button>
                    ) : (
                      <div className="mt-4 flex flex-col gap-2">
                        <button
                          type="button"
                          disabled={
                            payMidtransMutation.isPending ||
                            syncMidtransMutation.isPending
                          }
                          onClick={() =>
                            triggerMidtransPay(
                              activeOrder.payment!.id,
                              activeOrder.payment!.method === 'E_WALLET'
                                ? 'QRIS'
                                : undefined,
                            )
                          }
                          className="min-h-12 w-full bg-primary px-4 py-2.5 text-[12px] font-medium uppercase tracking-[0.08em] text-on-primary transition-colors duration-150 hover:bg-secondary disabled:opacity-50"
                        >
                          {payMidtransMutation.isPending
                            ? 'Opening Midtrans Snap...'
                            : 'Pay with Midtrans (QRIS / VA)'}
                        </button>

                        <button
                          type="button"
                          disabled={syncMidtransMutation.isPending}
                          onClick={() =>
                            syncMidtransMutation.mutate(activeOrder.payment!.id)
                          }
                          className="min-h-10 w-full border border-on-surface bg-surface-container-lowest px-4 py-2 text-[11px] font-medium uppercase tracking-[0.08em] text-on-surface transition-colors hover:bg-surface disabled:opacity-50"
                        >
                          {syncMidtransMutation.isPending
                            ? 'Checking Midtrans Status...'
                            : 'Check Midtrans Payment Status'}
                        </button>

                        <button
                          type="button"
                          disabled={simulatePaymentMutation.isPending}
                          onClick={() =>
                            simulatePaymentMutation.mutate(
                              activeOrder.payment!.id,
                            )
                          }
                          className="min-h-9 w-full px-3 py-1.5 text-[11px] font-medium text-on-surface-variant underline-offset-4 transition-colors hover:text-on-surface hover:underline disabled:opacity-50"
                        >
                          {simulatePaymentMutation.isPending
                            ? 'Processing Simulation...'
                            : 'Simulate Instant Payment (Offline Test)'}
                        </button>
                      </div>
                    )}
                  </div>
                ) : null}

                {drawerError ? (
                  <p
                    role="alert"
                    className="border border-error bg-surface px-4 py-3 text-[13px] text-error"
                  >
                    {drawerError}
                  </p>
                ) : null}

                <section aria-label="Order items">
                  <h3 className="text-[11px] font-medium uppercase tracking-[1.1px] text-on-surface-variant">
                    Purchased Items (Price Snapshot)
                  </h3>
                  <ul className="mt-3 divide-y divide-outline border-y border-outline">
                    {activeOrder.items.map((item) => {
                      const isReviewOpen = reviewingItemId === item.id;
                      return (
                        <li key={item.id} className="py-3.5 text-[13px]">
                          <div className="flex items-start justify-between gap-3">
                            <div>
                              <p className="font-headline text-[19px] font-medium text-on-surface">
                                {item.productName}
                              </p>
                              <p className="text-[12px] text-on-surface-variant">
                                {item.color || 'Default'} ·{' '}
                                {item.size || 'One Size'} · SKU {item.sku}
                              </p>
                              <p className="mt-0.5 text-[12px] tabular-nums text-on-surface-variant">
                                {item.quantity} × {formatIDR(item.unitPrice)}
                              </p>
                            </div>
                            <p className="shrink-0 font-medium tabular-nums text-on-surface">
                              {formatIDR(item.subtotal)}
                            </p>
                          </div>

                          {activeOrder.status === 'DELIVERED' ? (
                            <div className="mt-2.5">
                              {!isReviewOpen ? (
                                <div className="flex flex-wrap items-center gap-2">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setReviewingItemId(item.id);
                                      setReviewRating(item.review?.rating ?? 5);
                                      setReviewComment(
                                        item.review?.comment ?? '',
                                      );
                                      setDrawerError(null);
                                    }}
                                    className="min-h-9 border border-on-surface bg-surface-container-lowest px-3 py-1 text-[11px] font-medium uppercase tracking-[1px] text-on-surface transition-colors duration-150 hover:bg-secondary hover:text-on-secondary"
                                  >
                                    {item.review
                                      ? `Edit Review (${item.review.rating}/5)`
                                      : 'Write Review'}
                                  </button>
                                  {item.review ? (
                                    <button
                                      type="button"
                                      disabled={deleteReviewMutation.isPending}
                                      onClick={() =>
                                        deleteReviewMutation.mutate({
                                          reviewId: item.review!.id,
                                          productId: item.productId,
                                        })
                                      }
                                      className="min-h-9 px-2 text-[11px] font-medium uppercase tracking-[1px] text-on-surface-variant hover:text-error"
                                    >
                                      Delete Review
                                    </button>
                                  ) : null}
                                </div>
                              ) : (
                                <div className="mt-2 space-y-2.5 border border-outline bg-surface p-3.5">
                                  <div className="flex items-center gap-2">
                                    <label
                                      htmlFor={`item-rating-${item.id}`}
                                      className="text-[11px] font-medium uppercase tracking-[1px] text-on-surface-variant"
                                    >
                                      Rating
                                    </label>
                                    <select
                                      id={`item-rating-${item.id}`}
                                      value={reviewRating}
                                      onChange={(e) =>
                                        setReviewRating(Number(e.target.value))
                                      }
                                      className="min-h-9 border border-outline bg-surface-container-lowest px-2.5 text-[12px]"
                                    >
                                      {[5, 4, 3, 2, 1].map((star) => (
                                        <option key={star} value={star}>
                                          {star} / 5 Stars
                                        </option>
                                      ))}
                                    </select>
                                  </div>
                                  <textarea
                                    aria-label="Review comment"
                                    rows={2}
                                    value={reviewComment}
                                    onChange={(e) =>
                                      setReviewComment(e.target.value)
                                    }
                                    placeholder="Share fit, fabric quality, and sizing impressions..."
                                    className="w-full border border-outline bg-surface-container-lowest p-2.5 text-[13px] focus:border-primary"
                                  />
                                  <div className="flex gap-2">
                                    <button
                                      type="button"
                                      disabled={
                                        saveReviewMutation.isPending ||
                                        reviewComment.trim().length < 3
                                      }
                                      onClick={() =>
                                        saveReviewMutation.mutate({
                                          item,
                                          rating: reviewRating,
                                          comment: reviewComment.trim(),
                                        })
                                      }
                                      className="min-h-9 bg-primary px-4 py-1 text-[11px] font-medium uppercase tracking-[1px] text-on-primary hover:bg-secondary disabled:opacity-50"
                                    >
                                      {saveReviewMutation.isPending
                                        ? 'Saving...'
                                        : 'Save Review'}
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => setReviewingItemId(null)}
                                      className="min-h-9 border border-outline bg-surface-container-lowest px-4 py-1 text-[11px] font-medium uppercase tracking-[1px]"
                                    >
                                      Cancel
                                    </button>
                                  </div>
                                </div>
                              )}
                            </div>
                          ) : null}
                        </li>
                      );
                    })}
                  </ul>

                  <dl className="mt-3 space-y-1.5 text-[13px]">
                    <div className="flex justify-between">
                      <dt className="text-on-surface-variant">Subtotal</dt>
                      <dd className="tabular-nums text-on-surface">
                        {formatIDR(activeOrder.subtotal)}
                      </dd>
                    </div>
                    <div className="flex justify-between">
                      <dt className="text-on-surface-variant">Shipping Fee</dt>
                      <dd className="tabular-nums text-on-surface">
                        {formatIDR(activeOrder.shippingFee)}
                      </dd>
                    </div>
                    <div className="flex justify-between border-t border-outline pt-2 text-[15px] font-medium">
                      <dt className="text-on-surface">Total</dt>
                      <dd className="tabular-nums text-on-surface">
                        {formatIDR(activeOrder.total)}
                      </dd>
                    </div>
                  </dl>
                </section>

                <section
                  aria-label="Shipping address snapshot"
                  className="border-t border-outline pt-4 text-[13px]"
                >
                  <h3 className="text-[11px] font-medium uppercase tracking-[1.1px] text-on-surface-variant">
                    Shipping Address Snapshot
                  </h3>
                  <p className="mt-2 font-medium text-on-surface">
                    {activeOrder.shippingAddress.recipientName}
                  </p>
                  <p className="tabular-nums text-on-surface-variant">
                    {activeOrder.shippingAddress.phoneNumber}
                  </p>
                  <p className="mt-1 text-on-surface-variant">
                    {activeOrder.shippingAddress.addressLine},{' '}
                    {activeOrder.shippingAddress.city},{' '}
                    {activeOrder.shippingAddress.province}{' '}
                    {activeOrder.shippingAddress.postalCode}
                  </p>
                </section>

                <section
                  aria-label="Order timestamps"
                  className="border-t border-outline pt-4 text-[12px]"
                >
                  <h3 className="text-[11px] font-medium uppercase tracking-[1.1px] text-on-surface-variant">
                    Timeline Records
                  </h3>
                  <dl className="mt-2 space-y-1.5 text-on-surface-variant">
                    <div className="flex justify-between gap-2">
                      <dt>Created</dt>
                      <dd className="tabular-nums text-on-surface">
                        {formatOrderDateTime(activeOrder.createdAt)}
                      </dd>
                    </div>
                    {activeOrder.paidAt ? (
                      <div className="flex justify-between gap-2">
                        <dt>Paid</dt>
                        <dd className="tabular-nums text-on-surface">
                          {formatOrderDateTime(activeOrder.paidAt)}
                        </dd>
                      </div>
                    ) : null}
                    {activeOrder.shippedAt ? (
                      <div className="flex justify-between gap-2">
                        <dt>Shipped</dt>
                        <dd className="tabular-nums text-on-surface">
                          {formatOrderDateTime(activeOrder.shippedAt)}
                        </dd>
                      </div>
                    ) : null}
                    {activeOrder.deliveredAt ? (
                      <div className="flex justify-between gap-2">
                        <dt>Delivered</dt>
                        <dd className="tabular-nums text-on-surface">
                          {formatOrderDateTime(activeOrder.deliveredAt)}
                        </dd>
                      </div>
                    ) : null}
                    {activeOrder.cancelledAt ? (
                      <div className="flex justify-between gap-2">
                        <dt>Cancelled</dt>
                        <dd className="tabular-nums text-error">
                          {formatOrderDateTime(activeOrder.cancelledAt)}
                        </dd>
                      </div>
                    ) : null}
                  </dl>
                </section>

                {activeOrder.refund ? (
                  <section
                    aria-label="Refund details"
                    className="border border-outline bg-surface p-4 text-[13px]"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-[11px] font-medium uppercase tracking-[1.1px] text-on-surface">
                        Refund Record
                      </h3>
                      <span className="text-[11px] font-medium uppercase text-on-surface-variant">
                        {activeOrder.refund.status}
                      </span>
                    </div>
                    <p className="mt-2 text-on-surface-variant">
                      <strong className="text-on-surface">Reason:</strong>{' '}
                      {activeOrder.refund.reason}
                    </p>
                    <p className="mt-1 tabular-nums text-on-surface-variant">
                      <strong className="text-on-surface">Amount:</strong>{' '}
                      {formatIDR(activeOrder.refund.amount)}
                    </p>
                    {activeOrder.refund.adminNote ? (
                      <p className="mt-1 text-on-surface-variant">
                        <strong className="text-on-surface">Admin Note:</strong>{' '}
                        {activeOrder.refund.adminNote}
                      </p>
                    ) : null}
                  </section>
                ) : null}

                <section
                  aria-label="Order actions"
                  className="mt-auto border-t border-outline pt-4"
                >
                  {activeActionMode === 'cancel' ? (
                    <div className="space-y-3 border border-error bg-surface p-4">
                      <p className="text-[13px] font-medium text-on-surface">
                        {activeOrder.status === 'PAID'
                          ? 'Cancel Paid Order & Request Refund'
                          : 'Confirm Order Cancellation'}
                      </p>
                      <p className="text-[12px] text-on-surface-variant">
                        {activeOrder.status === 'PAID'
                          ? 'Cancelling a paid order before processing automatically submits a pending refund for admin review.'
                          : 'Cancelling an unpaid order immediately releases your stock reservation.'}
                      </p>
                      <div>
                        <label
                          htmlFor="cancel-order-reason"
                          className="block text-[11px] font-medium uppercase tracking-[1px] text-on-surface-variant"
                        >
                          {activeOrder.status === 'PAID'
                            ? 'Cancellation Reason (required)'
                            : 'Cancellation Reason (optional)'}
                        </label>
                        <textarea
                          id="cancel-order-reason"
                          rows={3}
                          value={reasonText}
                          onChange={(e) => setReasonText(e.target.value)}
                          placeholder="Explain why you are cancelling this order..."
                          className="mt-1.5 w-full border border-outline bg-surface-container-lowest p-2.5 text-[13px] text-on-surface focus:border-primary"
                        />
                      </div>
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setActiveActionMode('none');
                            setReasonText('');
                            setDrawerError(null);
                          }}
                          className="min-h-11 flex-1 border border-outline bg-surface-container-lowest px-3 py-2 text-[12px] font-medium uppercase tracking-[0.06em] text-on-surface"
                        >
                          Keep Order
                        </button>
                        <button
                          type="button"
                          disabled={cancelOrderMutation.isPending}
                          onClick={() => handleConfirmCancel(activeOrder)}
                          className="min-h-11 flex-1 bg-error px-3 py-2 text-[12px] font-medium uppercase tracking-[0.06em] text-on-error disabled:opacity-50"
                        >
                          {cancelOrderMutation.isPending
                            ? 'Cancelling...'
                            : 'Confirm Cancel'}
                        </button>
                      </div>
                    </div>
                  ) : activeActionMode === 'refund' ? (
                    <div className="space-y-3 border border-outline bg-surface p-4">
                      <p className="text-[13px] font-medium text-on-surface">
                        Submit Refund Request
                      </p>
                      <p className="text-[12px] text-on-surface-variant">
                        One full refund request can be submitted per eligible
                        order before delivery. An administrator will review your
                        request.
                      </p>
                      <div>
                        <label
                          htmlFor="refund-order-reason"
                          className="block text-[11px] font-medium uppercase tracking-[1px] text-on-surface-variant"
                        >
                          Refund Reason (required)
                        </label>
                        <textarea
                          id="refund-order-reason"
                          rows={3}
                          value={reasonText}
                          onChange={(e) => setReasonText(e.target.value)}
                          placeholder="Describe your reason for requesting a refund..."
                          className="mt-1.5 w-full border border-outline bg-surface-container-lowest p-2.5 text-[13px] text-on-surface focus:border-primary"
                        />
                      </div>
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setActiveActionMode('none');
                            setReasonText('');
                            setDrawerError(null);
                          }}
                          className="min-h-11 flex-1 border border-outline bg-surface-container-lowest px-3 py-2 text-[12px] font-medium uppercase tracking-[0.06em] text-on-surface"
                        >
                          Cancel
                        </button>
                        <button
                          type="button"
                          disabled={requestRefundMutation.isPending}
                          onClick={() => handleConfirmRefund(activeOrder)}
                          className="min-h-11 flex-1 bg-primary px-3 py-2 text-[12px] font-medium uppercase tracking-[0.06em] text-on-primary hover:bg-secondary disabled:opacity-50"
                        >
                          {requestRefundMutation.isPending
                            ? 'Submitting...'
                            : 'Submit Refund'}
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex flex-wrap gap-2">
                      {(activeOrder.status === 'UNPAID' ||
                        activeOrder.status === 'PAID') &&
                      activeOrder.refundStatus !== 'REFUNDED' ? (
                        <button
                          type="button"
                          onClick={() => {
                            setActiveActionMode('cancel');
                            setReasonText('');
                            setDrawerError(null);
                          }}
                          className="min-h-11 flex-1 border border-error bg-surface-container-lowest px-4 py-2 text-[12px] font-medium uppercase tracking-[0.06em] text-error transition-colors duration-150 hover:bg-error hover:text-on-error"
                        >
                          Cancel Order
                        </button>
                      ) : null}

                      {(activeOrder.status === 'PAID' ||
                        activeOrder.status === 'PROCESSING' ||
                        activeOrder.status === 'SHIPPED') &&
                      !activeOrder.refund ? (
                        <button
                          type="button"
                          onClick={() => {
                            setActiveActionMode('refund');
                            setReasonText('');
                            setDrawerError(null);
                          }}
                          className="min-h-11 flex-1 border border-on-surface bg-surface-container-lowest px-4 py-2 text-[12px] font-medium uppercase tracking-[0.06em] text-on-surface transition-colors duration-150 hover:bg-secondary hover:text-on-secondary"
                        >
                          Request Refund
                        </button>
                      ) : null}
                    </div>
                  )}
                </section>
              </div>
            ) : null}
          </aside>
        </div>
      ) : null}
    </div>
  );
}
