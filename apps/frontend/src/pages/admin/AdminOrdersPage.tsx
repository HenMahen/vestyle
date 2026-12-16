import { useMemo, useState, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  formatOrderDate,
  formatOrderDateTime,
  formatPaymentMethod,
  NEXT_ADMIN_ORDER_STATUS,
  ORDER_STATUS_META,
  REFUND_STATUS_META,
} from '@/features/orders/order-status';
import { ApiClientError } from '@/services/api-client';
import {
  approveAdminRefund,
  fetchAdminOrders,
  rejectAdminRefund,
  updateAdminOrderStatus,
} from '@/services/orders.service';
import type { OrderDetail, OrderStatus } from '@/types/order.types';
import { formatIDR } from '@/utils/currency';

const ADMIN_STATUS_TABS: Array<{ label: string; value: OrderStatus | 'ALL' }> =
  [
    { label: 'All Orders', value: 'ALL' },
    { label: 'Unpaid', value: 'UNPAID' },
    { label: 'Paid', value: 'PAID' },
    { label: 'Processing', value: 'PROCESSING' },
    { label: 'Shipped', value: 'SHIPPED' },
    { label: 'Delivered', value: 'DELIVERED' },
    { label: 'Cancelled', value: 'CANCELLED' },
    { label: 'Expired', value: 'EXPIRED' },
  ];

export function AdminOrdersPage() {
  const queryClient = useQueryClient();

  const [statusFilter, setStatusFilter] = useState<OrderStatus | 'ALL'>('ALL');
  const [searchInput, setSearchInput] = useState('');
  const [appliedSearch, setAppliedSearch] = useState('');
  const [page, setPage] = useState(1);

  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null);
  const [adminNote, setAdminNote] = useState('');
  const [pendingConfirm, setPendingConfirm] = useState<
    | null
    | { kind: 'status'; nextStatus: OrderStatus; label: string }
    | { kind: 'approve-refund'; refundId: string }
    | { kind: 'reject-refund'; refundId: string }
  >(null);
  const [actionMessage, setActionMessage] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const ordersQuery = useQuery({
    queryKey: ['admin-orders', statusFilter, appliedSearch, page],
    queryFn: () =>
      fetchAdminOrders({
        page,
        limit: 12,
        status: statusFilter === 'ALL' ? undefined : statusFilter,
        search: appliedSearch || undefined,
      }),
  });

  const orders = useMemo(
    () => ordersQuery.data?.data ?? [],
    [ordersQuery.data],
  );
  const meta = ordersQuery.data?.meta;

  const selectedOrder: OrderDetail | null = useMemo(() => {
    if (orders.length === 0) return null;
    if (selectedOrderId) {
      const matched = orders.find((o) => o.id === selectedOrderId);
      if (matched) return matched;
    }
    return orders[0];
  }, [orders, selectedOrderId]);

  function refreshAllOrderData() {
    void queryClient.invalidateQueries({ queryKey: ['admin-orders'] });
    void queryClient.invalidateQueries({ queryKey: ['inventory'] });
    void queryClient.invalidateQueries({ queryKey: ['products'] });
  }

  const updateStatusMutation = useMutation({
    mutationFn: ({
      orderId,
      status,
    }: {
      orderId: string;
      status: OrderStatus;
    }) => updateAdminOrderStatus(orderId, status),
    onSuccess: (updated) => {
      setPendingConfirm(null);
      setActionError(null);
      setActionMessage(
        `Order #${updated.orderNumber} updated to ${ORDER_STATUS_META[updated.status].label}.`,
      );
      refreshAllOrderData();
    },
    onError: (error) => {
      setPendingConfirm(null);
      setActionMessage(null);
      if (error instanceof ApiClientError) {
        setActionError(error.message);
      } else {
        setActionError('Unable to update order status.');
      }
    },
  });

  const approveRefundMutation = useMutation({
    mutationFn: ({
      refundId,
      note,
    }: {
      refundId: string;
      note?: string;
    }) => approveAdminRefund(refundId, note),
    onSuccess: () => {
      setPendingConfirm(null);
      setAdminNote('');
      setActionError(null);
      setActionMessage(
        'Refund approved and physical inventory restored once.',
      );
      refreshAllOrderData();
    },
    onError: (error) => {
      setPendingConfirm(null);
      setActionMessage(null);
      if (error instanceof ApiClientError) {
        setActionError(error.message);
      } else {
        setActionError('Unable to approve refund.');
      }
    },
  });

  const rejectRefundMutation = useMutation({
    mutationFn: ({
      refundId,
      note,
    }: {
      refundId: string;
      note?: string;
    }) => rejectAdminRefund(refundId, note),
    onSuccess: () => {
      setPendingConfirm(null);
      setAdminNote('');
      setActionError(null);
      setActionMessage(
        'Refund request rejected. Inventory levels were not changed.',
      );
      refreshAllOrderData();
    },
    onError: (error) => {
      setPendingConfirm(null);
      setActionMessage(null);
      if (error instanceof ApiClientError) {
        setActionError(error.message);
      } else {
        setActionError('Unable to reject refund.');
      }
    },
  });

  function handleSearchSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPage(1);
    setAppliedSearch(searchInput.trim());
  }

  function handleSelectOrder(orderId: string) {
    setSelectedOrderId(orderId);
    setPendingConfirm(null);
    setAdminNote('');
    setActionMessage(null);
    setActionError(null);
  }

  const nextTransition =
    selectedOrder && selectedOrder.refundStatus !== 'REFUNDED'
      ? NEXT_ADMIN_ORDER_STATUS[selectedOrder.status]
      : undefined;

  const isAnyActionPending =
    updateStatusMutation.isPending ||
    approveRefundMutation.isPending ||
    rejectRefundMutation.isPending;

  return (
    <div className="mx-auto flex w-full max-w-[1440px] flex-col gap-8 p-4 md:p-8">
      <header className="flex flex-wrap items-end justify-between gap-4 border-b border-outline pb-6">
        <div>
          <p className="text-[11px] font-medium uppercase tracking-[1.2px] text-primary">
            Fulfillment &amp; Dispatch
          </p>
          <h1 className="mt-1 font-headline text-[32px] font-medium leading-[1.12] text-on-surface md:text-[36px]">
            Order &amp; Refund Management
          </h1>
        </div>

        <button
          type="button"
          onClick={() => void ordersQuery.refetch()}
          className="inline-flex min-h-11 items-center gap-2 border border-outline bg-surface-container-lowest px-4 py-2 text-[12px] font-medium uppercase tracking-[0.08em] text-on-surface transition-colors hover:border-on-surface hover:bg-secondary hover:text-on-secondary"
        >
          <span
            className="material-symbols-outlined text-[18px]"
            aria-hidden="true"
          >
            refresh
          </span>
          Refresh Orders
        </button>
      </header>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start">
        <section
          aria-label="Orders directory"
          className="flex flex-col gap-5 lg:col-span-7"
        >
          <div className="border border-outline bg-surface-container-lowest p-5">
            <div className="flex flex-wrap gap-2">
              {ADMIN_STATUS_TABS.map((tab) => {
                const active = statusFilter === tab.value;
                return (
                  <button
                    key={tab.value}
                    type="button"
                    onClick={() => {
                      setStatusFilter(tab.value);
                      setPage(1);
                      setPendingConfirm(null);
                    }}
                    aria-pressed={active}
                    className={`min-h-10 border px-3.5 py-1.5 text-[11px] font-medium uppercase tracking-[0.08em] transition-colors duration-150 ${
                      active
                        ? 'border-on-surface bg-secondary text-on-secondary'
                        : 'border-outline bg-surface text-on-surface hover:border-on-surface'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            <form
              onSubmit={handleSearchSubmit}
              className="mt-4 flex flex-wrap gap-2"
            >
              <label htmlFor="admin-orders-search" className="sr-only">
                Search order number, customer name, email, or garment
              </label>
              <input
                id="admin-orders-search"
                type="search"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Search order ID, customer name, or email..."
                className="min-h-11 flex-1 border border-outline bg-surface px-3.5 py-2 text-[14px] text-on-surface focus:border-primary focus-visible:ring-2 focus-visible:ring-accent/30"
              />
              <button
                type="submit"
                className="min-h-11 bg-primary px-5 py-2 text-[12px] font-medium uppercase tracking-[0.08em] text-on-primary transition-colors hover:bg-secondary"
              >
                Search
              </button>
            </form>
          </div>

          <div className="overflow-x-auto border border-outline bg-surface-container-lowest">
            {ordersQuery.isLoading ? (
              <div className="p-10 text-center" role="status">
                <p className="text-[14px] text-on-surface-variant">
                  Loading orders...
                </p>
              </div>
            ) : ordersQuery.isError ? (
              <div role="alert" className="p-8 text-center">
                <p className="text-[14px] text-error">
                  Failed to load orders from the backend.
                </p>
                <button
                  type="button"
                  onClick={() => void ordersQuery.refetch()}
                  className="mt-4 min-h-11 bg-primary px-5 py-2 text-[12px] font-medium uppercase tracking-[0.08em] text-on-primary transition-colors hover:bg-secondary"
                >
                  Retry
                </button>
              </div>
            ) : orders.length === 0 ? (
              <div className="p-12 text-center">
                <p className="font-headline text-[22px] font-medium text-on-surface">
                  No orders found
                </p>
                <p className="mt-1 text-[13px] text-on-surface-variant">
                  Orders matching your current status or search filter will
                  appear here.
                </p>
              </div>
            ) : (
              <table className="w-full border-collapse text-left text-[13px]">
                <thead>
                  <tr className="border-b border-outline bg-surface text-[11px] font-medium uppercase tracking-[0.08em] text-on-surface-variant">
                    <th className="px-4 py-3.5">Order</th>
                    <th className="px-4 py-3.5">Customer</th>
                    <th className="px-4 py-3.5">Status</th>
                    <th className="px-4 py-3.5 text-right">Total</th>
                    <th className="px-4 py-3.5 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-outline">
                  {orders.map((order) => {
                    const isSelected = selectedOrder?.id === order.id;
                    const statusMeta = ORDER_STATUS_META[order.status];
                    return (
                      <tr
                        key={order.id}
                        className={
                          isSelected
                            ? 'bg-surface'
                            : 'transition-colors hover:bg-surface/60'
                        }
                      >
                        <td className="px-4 py-3.5 align-top">
                          <p className="font-medium tabular-nums text-on-surface">
                            #{order.orderNumber}
                          </p>
                          <p className="mt-0.5 text-[12px] text-on-surface-variant">
                            {formatOrderDate(order.createdAt)}
                          </p>
                        </td>
                        <td className="px-4 py-3.5 align-top">
                          <p className="font-headline text-[19px] font-medium leading-snug text-on-surface">
                            {order.customer.name}
                          </p>
                          <p className="mt-0.5 text-[12px] text-on-surface-variant">
                            {order.shippingAddress.city}
                          </p>
                        </td>
                        <td className="px-4 py-3.5 align-top">
                          <div className="flex flex-col items-start gap-1.5">
                            <span
                              className={`px-2 py-0.5 text-[10px] font-medium uppercase tracking-[0.06em] ${statusMeta.badgeClass}`}
                            >
                              {statusMeta.label}
                            </span>
                            {order.refundStatus === 'REFUND_PENDING' ? (
                              <span className="border border-error bg-surface px-2 py-0.5 text-[10px] font-medium uppercase tracking-[0.06em] text-error">
                                Refund Pending
                              </span>
                            ) : order.refundStatus !== 'NOT_REQUESTED' ? (
                              <span
                                className={`px-2 py-0.5 text-[10px] font-medium uppercase tracking-[0.06em] ${REFUND_STATUS_META[order.refundStatus].badgeClass}`}
                              >
                                {REFUND_STATUS_META[order.refundStatus].label}
                              </span>
                            ) : null}
                          </div>
                        </td>
                        <td className="px-4 py-3.5 text-right align-top font-medium tabular-nums text-on-surface">
                          {formatIDR(order.total)}
                        </td>
                        <td className="px-4 py-3.5 text-right align-top">
                          <button
                            type="button"
                            onClick={() => handleSelectOrder(order.id)}
                            className={`min-h-10 border px-3.5 py-1.5 text-[11px] font-medium uppercase tracking-[0.08em] transition-colors ${
                              isSelected
                                ? 'border-primary bg-primary text-on-primary'
                                : 'border-on-surface text-on-surface hover:bg-secondary hover:text-on-secondary'
                            }`}
                          >
                            {isSelected ? 'Viewing' : 'Inspect'}
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>

          {meta && meta.totalPages > 1 ? (
            <div className="flex items-center justify-between text-[13px]">
              <span className="tabular-nums text-on-surface-variant">
                Page {meta.page} of {meta.totalPages} ({meta.totalItems} total)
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
                  onClick={() =>
                    setPage((p) => Math.min(meta.totalPages, p + 1))
                  }
                  className="min-h-10 border border-outline bg-surface-container-lowest px-4 py-1.5 text-[12px] font-medium uppercase tracking-[0.08em] text-on-surface transition-colors hover:border-on-surface disabled:opacity-40"
                >
                  Next
                </button>
              </div>
            </div>
          ) : null}
        </section>

        <aside
          aria-label="Order inspection panel"
          className="border border-outline bg-surface-container-lowest p-6 lg:sticky lg:top-6 lg:col-span-5"
        >
          {!selectedOrder ? (
            <div className="py-12 text-center">
              <p className="font-headline text-[22px] font-medium text-on-surface">
                Select an order to inspect
              </p>
              <p className="mt-1 text-[13px] text-on-surface-variant">
                Review item snapshots, update valid fulfillment status, and
                handle refund requests here.
              </p>
            </div>
          ) : (
            <div className="space-y-6">
              <div className="border-b border-outline pb-4">
                <p className="text-[11px] font-medium uppercase tracking-[1.2px] text-primary">
                  Order Inspection
                </p>
                <h2 className="mt-1 font-headline text-[28px] font-medium tabular-nums text-on-surface">
                  #{selectedOrder.orderNumber}
                </h2>
                <div className="mt-2.5 flex flex-wrap gap-2">
                  <span
                    className={`px-2.5 py-1 text-[10px] font-medium uppercase tracking-[0.06em] ${ORDER_STATUS_META[selectedOrder.status].badgeClass}`}
                  >
                    Order: {ORDER_STATUS_META[selectedOrder.status].label}
                  </span>
                  <span className="border border-outline bg-surface px-2.5 py-1 text-[10px] font-medium uppercase tracking-[0.06em] text-on-surface">
                    Payment: {selectedOrder.paymentStatus}
                  </span>
                  {selectedOrder.refundStatus !== 'NOT_REQUESTED' ? (
                    <span
                      className={`px-2.5 py-1 text-[10px] font-medium uppercase tracking-[0.06em] ${REFUND_STATUS_META[selectedOrder.refundStatus].badgeClass}`}
                    >
                      {REFUND_STATUS_META[selectedOrder.refundStatus].label}
                    </span>
                  ) : null}
                </div>
              </div>

              {actionMessage ? (
                <p
                  role="status"
                  className="border border-primary/30 bg-primary-container px-4 py-3 text-[13px] text-on-primary-container"
                >
                  {actionMessage}
                </p>
              ) : null}

              {actionError ? (
                <p
                  role="alert"
                  className="border border-error bg-surface px-4 py-3 text-[13px] text-error"
                >
                  {actionError}
                </p>
              ) : null}

              <section
                aria-label="Fulfillment transition"
                className="border border-outline bg-surface p-4"
              >
                <h3 className="text-[11px] font-medium uppercase tracking-[0.08em] text-on-surface-variant">
                  Fulfillment Progress
                </h3>

                {nextTransition ? (
                  <div className="mt-3">
                    {pendingConfirm?.kind === 'status' ? (
                      <div className="space-y-3">
                        <p className="text-[13px] text-on-surface">
                          Transition order #{selectedOrder.orderNumber} from{' '}
                          <strong>{selectedOrder.status}</strong> to{' '}
                          <strong>{pendingConfirm.nextStatus}</strong>?
                        </p>
                        <div className="flex gap-2">
                          <button
                            type="button"
                            onClick={() => setPendingConfirm(null)}
                            className="min-h-10 flex-1 border border-outline bg-surface-container-lowest px-3 py-1.5 text-[11px] font-medium uppercase tracking-[0.08em] text-on-surface"
                          >
                            Cancel
                          </button>
                          <button
                            type="button"
                            disabled={isAnyActionPending}
                            onClick={() =>
                              updateStatusMutation.mutate({
                                orderId: selectedOrder.id,
                                status: pendingConfirm.nextStatus,
                              })
                            }
                            className="min-h-10 flex-1 bg-primary px-3 py-1.5 text-[11px] font-medium uppercase tracking-[0.08em] text-on-primary transition-colors hover:bg-secondary disabled:opacity-50"
                          >
                            {updateStatusMutation.isPending
                              ? 'Updating...'
                              : 'Confirm Transition'}
                          </button>
                        </div>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          setActionMessage(null);
                          setActionError(null);
                          setPendingConfirm({
                            kind: 'status',
                            nextStatus: nextTransition.nextStatus,
                            label: nextTransition.buttonLabel,
                          });
                        }}
                        className="min-h-11 w-full bg-primary px-4 py-2 text-[12px] font-medium uppercase tracking-[0.08em] text-on-primary transition-colors hover:bg-secondary"
                      >
                        {nextTransition.buttonLabel}
                      </button>
                    )}
                  </div>
                ) : (
                  <p className="mt-2 text-[13px] text-on-surface-variant">
                    {selectedOrder.refundStatus === 'REFUNDED'
                      ? 'Order has been refunded and cannot advance further.'
                      : selectedOrder.status === 'UNPAID'
                        ? 'Awaiting simulated payment confirmation before fulfillment.'
                        : 'No further fulfillment transitions available for this status.'}
                  </p>
                )}
              </section>

              {selectedOrder.refund ? (
                <section
                  aria-label="Refund review"
                  className="border border-outline bg-surface p-4"
                >
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-[11px] font-medium uppercase tracking-[0.08em] text-on-surface">
                      Refund Review
                    </h3>
                    <span className="text-[11px] font-medium uppercase tracking-[0.06em] text-primary">
                      {selectedOrder.refund.status}
                    </span>
                  </div>

                  <p className="mt-2.5 text-[13px] text-on-surface-variant">
                    <strong className="text-on-surface">Customer Reason:</strong>{' '}
                    {selectedOrder.refund.reason}
                  </p>
                  <p className="mt-1 text-[13px] tabular-nums text-on-surface-variant">
                    <strong className="text-on-surface">Refund Amount:</strong>{' '}
                    {formatIDR(selectedOrder.refund.amount)}
                  </p>

                  {selectedOrder.refund.status === 'PENDING' ? (
                    <div className="mt-4 space-y-3 border-t border-outline pt-3">
                      <div>
                        <label
                          htmlFor="admin-refund-note"
                          className="block text-[11px] font-medium uppercase tracking-[0.08em] text-on-surface-variant"
                        >
                          Admin Note (Optional)
                        </label>
                        <textarea
                          id="admin-refund-note"
                          rows={2}
                          value={adminNote}
                          onChange={(e) => setAdminNote(e.target.value)}
                          placeholder="Add internal or customer-facing decision note..."
                          className="mt-1.5 w-full border border-outline bg-surface-container-lowest p-2.5 text-[13px] text-on-surface focus:border-primary focus-visible:ring-2 focus-visible:ring-accent/30"
                        />
                      </div>

                      {pendingConfirm?.kind === 'approve-refund' ? (
                        <div className="space-y-2 border border-primary bg-surface-container-lowest p-3 text-[12px]">
                          <p className="font-medium text-on-surface">
                            Approve this refund and restore physical stock
                            exactly once?
                          </p>
                          <div className="flex gap-2">
                            <button
                              type="button"
                              onClick={() => setPendingConfirm(null)}
                              className="min-h-10 flex-1 border border-outline bg-surface px-3 py-1.5 font-medium uppercase tracking-[0.06em]"
                            >
                              Cancel
                            </button>
                            <button
                              type="button"
                              disabled={isAnyActionPending}
                              onClick={() =>
                                approveRefundMutation.mutate({
                                  refundId: pendingConfirm.refundId,
                                  note: adminNote.trim() || undefined,
                                })
                              }
                              className="min-h-10 flex-1 bg-primary px-3 py-1.5 font-medium uppercase tracking-[0.06em] text-on-primary disabled:opacity-50"
                            >
                              {approveRefundMutation.isPending
                                ? 'Approving...'
                                : 'Confirm Approve'}
                            </button>
                          </div>
                        </div>
                      ) : pendingConfirm?.kind === 'reject-refund' ? (
                        <div className="space-y-2 border border-error bg-surface-container-lowest p-3 text-[12px]">
                          <p className="font-medium text-error">
                            Reject this refund request? Inventory stock will not
                            be restored.
                          </p>
                          <div className="flex gap-2">
                            <button
                              type="button"
                              onClick={() => setPendingConfirm(null)}
                              className="min-h-10 flex-1 border border-outline px-3 py-1.5 font-medium uppercase tracking-[0.06em]"
                            >
                              Cancel
                            </button>
                            <button
                              type="button"
                              disabled={isAnyActionPending}
                              onClick={() =>
                                rejectRefundMutation.mutate({
                                  refundId: pendingConfirm.refundId,
                                  note: adminNote.trim() || undefined,
                                })
                              }
                              className="min-h-10 flex-1 bg-error px-3 py-1.5 font-medium uppercase tracking-[0.06em] text-on-error disabled:opacity-50"
                            >
                              {rejectRefundMutation.isPending
                                ? 'Rejecting...'
                                : 'Confirm Reject'}
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div className="flex gap-2">
                          <button
                            type="button"
                            onClick={() =>
                              setPendingConfirm({
                                kind: 'approve-refund',
                                refundId: selectedOrder.refund!.id,
                              })
                            }
                            className="min-h-11 flex-1 bg-primary px-3 py-2 text-[12px] font-medium uppercase tracking-[0.08em] text-on-primary transition-colors hover:bg-secondary"
                          >
                            Approve Refund
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setPendingConfirm({
                                kind: 'reject-refund',
                                refundId: selectedOrder.refund!.id,
                              })
                            }
                            className="min-h-11 flex-1 border border-error px-3 py-2 text-[12px] font-medium uppercase tracking-[0.08em] text-error transition-colors hover:bg-error hover:text-on-error"
                          >
                            Reject Refund
                          </button>
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="mt-2.5 space-y-1 border-t border-outline pt-2.5 text-[12px] text-on-surface-variant">
                      {selectedOrder.refund.adminNote ? (
                        <p>
                          <strong className="text-on-surface">
                            Admin Note:
                          </strong>{' '}
                          {selectedOrder.refund.adminNote}
                        </p>
                      ) : null}
                      {selectedOrder.refund.reviewedAt ? (
                        <p>
                          Reviewed:{' '}
                          {formatOrderDateTime(selectedOrder.refund.reviewedAt)}
                        </p>
                      ) : null}
                    </div>
                  )}
                </section>
              ) : null}

              <section aria-label="Order line items">
                <h3 className="text-[11px] font-medium uppercase tracking-[0.08em] text-on-surface-variant">
                  Order Items
                </h3>
                <ul className="mt-2.5 divide-y divide-outline border-y border-outline">
                  {selectedOrder.items.map((item) => (
                    <li
                      key={item.id}
                      className="flex items-start justify-between gap-3 py-3 text-[13px]"
                    >
                      <div>
                        <p className="font-medium text-on-surface">
                          {item.productName}
                        </p>
                        <p className="mt-0.5 text-[12px] text-on-surface-variant">
                          {item.color || 'Default'} · {item.size || 'One Size'}{' '}
                          · SKU {item.sku} · Qty {item.quantity}
                        </p>
                      </div>
                      <p className="shrink-0 font-medium tabular-nums text-on-surface">
                        {formatIDR(item.subtotal)}
                      </p>
                    </li>
                  ))}
                </ul>

                <dl className="mt-3 space-y-1.5 text-[13px]">
                  <div className="flex justify-between">
                    <dt className="text-on-surface-variant">Subtotal</dt>
                    <dd className="tabular-nums text-on-surface">
                      {formatIDR(selectedOrder.subtotal)}
                    </dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-on-surface-variant">Shipping Fee</dt>
                    <dd className="tabular-nums text-on-surface">
                      {formatIDR(selectedOrder.shippingFee)}
                    </dd>
                  </div>
                  <div className="flex justify-between border-t border-outline pt-2.5 text-[15px] font-medium">
                    <dt className="text-on-surface">Total</dt>
                    <dd className="tabular-nums text-on-surface">
                      {formatIDR(selectedOrder.total)}
                    </dd>
                  </div>
                </dl>
              </section>

              <section
                aria-label="Customer and shipping info"
                className="border-t border-outline pt-4 text-[13px]"
              >
                <h3 className="text-[11px] font-medium uppercase tracking-[0.08em] text-on-surface-variant">
                  Customer &amp; Shipping Snapshot
                </h3>
                <p className="mt-2 font-medium text-on-surface">
                  {selectedOrder.customer.name} ({selectedOrder.customer.email})
                </p>
                <p className="mt-1 text-on-surface-variant">
                  Recipient: {selectedOrder.shippingAddress.recipientName} (
                  {selectedOrder.shippingAddress.phoneNumber})
                </p>
                <p className="mt-0.5 text-on-surface-variant">
                  {selectedOrder.shippingAddress.addressLine},{' '}
                  {selectedOrder.shippingAddress.city},{' '}
                  {selectedOrder.shippingAddress.province}{' '}
                  {selectedOrder.shippingAddress.postalCode}
                </p>
                <p className="mt-2 text-[12px] text-on-surface-variant">
                  Payment: {formatPaymentMethod(selectedOrder.payment?.method)}{' '}
                  · Created {formatOrderDateTime(selectedOrder.createdAt)}
                </p>
              </section>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
