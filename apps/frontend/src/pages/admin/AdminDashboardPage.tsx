import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import {
  formatOrderDate,
  formatPaymentMethod,
  ORDER_STATUS_META,
} from '@/features/orders/order-status';
import {
  fetchDashboardLowStock,
  fetchDashboardSales,
  fetchDashboardSummary,
  fetchTopProducts,
} from '@/services/dashboard.service';
import { formatIDR } from '@/utils/currency';

export function AdminDashboardPage() {
  const summaryQuery = useQuery({
    queryKey: ['admin-dashboard-summary'],
    queryFn: () => fetchDashboardSummary({ period: 'monthly' }),
  });

  const salesQuery = useQuery({
    queryKey: ['admin-dashboard-sales', 'monthly'],
    queryFn: () => fetchDashboardSales({ period: 'monthly' }),
  });

  const topProductsQuery = useQuery({
    queryKey: ['admin-dashboard-top-products', 5],
    queryFn: () => fetchTopProducts({ limit: 5 }),
  });

  const lowStockQuery = useQuery({
    queryKey: ['admin-dashboard-low-stock'],
    queryFn: fetchDashboardLowStock,
  });

  const summary = summaryQuery.data;
  const salesPoints = salesQuery.data ?? [];
  const topProducts = topProductsQuery.data ?? [];
  const lowStockItems = lowStockQuery.data ?? [];

  const maxSalesRevenue = salesPoints.reduce(
    (max, item) => Math.max(max, item.revenue),
    0,
  );

  function refreshAll() {
    void summaryQuery.refetch();
    void salesQuery.refetch();
    void topProductsQuery.refetch();
    void lowStockQuery.refetch();
  }

  return (
    <div className="mx-auto flex max-w-[1440px] flex-col gap-8 p-4 md:p-8">
      {/* Top Bar matching docs/design-reference/admin/dashboard-UI.html */}
      <header className="flex flex-col justify-between gap-4 border-b border-outline pb-6 sm:flex-row sm:items-end">
        <div className="flex flex-col gap-1">
          <span className="text-[11px] font-medium uppercase tracking-[1.2px] text-primary">
            Store Operations
          </span>
          <h1 className="font-headline text-[32px] font-medium leading-[1.15] text-on-surface md:text-[36px]">
            Executive Overview
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={refreshAll}
            className="inline-flex min-h-11 items-center gap-1.5 border border-outline bg-surface-container-lowest px-4 py-2 text-[12px] font-medium uppercase tracking-[0.06em] text-on-surface transition-colors duration-150 hover:border-on-surface"
          >
            <span
              className="material-symbols-outlined text-[18px]"
              aria-hidden="true"
            >
              refresh
            </span>
            <span>Refresh</span>
          </button>

          <Link
            to="/admin/products"
            className="inline-flex min-h-11 items-center gap-1.5 bg-primary px-5 py-2 text-[12px] font-medium uppercase tracking-[0.08em] text-on-primary transition-colors duration-150 hover:bg-secondary whitespace-nowrap"
          >
            <span
              className="material-symbols-outlined text-[18px]"
              aria-hidden="true"
            >
              add
            </span>
            <span>Add Product</span>
          </Link>
        </div>
      </header>

      {summaryQuery.isError ? (
        <div
          role="alert"
          className="border border-error bg-surface-container-lowest p-8 text-center"
        >
          <p className="text-[14px] text-error">
            Unable to load live dashboard metrics from the backend.
          </p>
          <button
            type="button"
            onClick={refreshAll}
            className="mt-4 min-h-11 bg-primary px-6 py-2 text-[12px] font-medium uppercase tracking-[0.08em] text-on-primary hover:bg-secondary"
          >
            Retry
          </button>
        </div>
      ) : (
        <>
          {/* 4 KPI Cards matching dashboard-UI.html */}
          <section
            aria-label="Key store metrics"
            className="grid grid-cols-1 items-stretch gap-4 sm:grid-cols-2 xl:grid-cols-4"
          >
            <article className="flex h-full flex-col justify-between gap-2 border border-outline bg-surface-container-lowest p-6">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-medium uppercase tracking-[1.1px] text-on-surface-variant">
                  Total Revenue
                </span>
                <span
                  className="material-symbols-outlined text-[20px] text-primary"
                  aria-hidden="true"
                >
                  payments
                </span>
              </div>
              <span className="font-headline text-[28px] font-medium tabular-nums text-on-surface">
                {summaryQuery.isLoading
                  ? '...'
                  : formatIDR(summary?.totalRevenue ?? 0)}
              </span>
              <span className="text-[11px] font-medium uppercase tracking-[0.9px] text-primary">
                {summary?.validOrdersCount ?? 0} paid orders
              </span>
            </article>

            <article className="flex h-full flex-col justify-between gap-2 border border-outline bg-surface-container-lowest p-6">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-medium uppercase tracking-[1.1px] text-on-surface-variant">
                  Total Orders
                </span>
                <span
                  className="material-symbols-outlined text-[20px] text-primary"
                  aria-hidden="true"
                >
                  shopping_bag
                </span>
              </div>
              <span className="font-headline text-[28px] font-medium tabular-nums text-on-surface">
                {summaryQuery.isLoading ? '...' : (summary?.totalOrders ?? 0)}
              </span>
              <span className="text-[11px] font-medium uppercase tracking-[0.9px] text-on-surface-variant">
                {(summary?.paidOrders ?? 0) + (summary?.processingOrders ?? 0)}{' '}
                pending dispatch · {summary?.pendingRefundsCount ?? 0} refund
              </span>
            </article>

            <article className="flex h-full flex-col justify-between gap-2 border border-outline bg-surface-container-lowest p-6">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-medium uppercase tracking-[1.1px] text-on-surface-variant">
                  Total Products
                </span>
                <span
                  className="material-symbols-outlined text-[20px] text-primary"
                  aria-hidden="true"
                >
                  checkroom
                </span>
              </div>
              <span className="font-headline text-[28px] font-medium tabular-nums text-on-surface">
                {summaryQuery.isLoading
                  ? '...'
                  : (summary?.activeProductsCount ?? 0)}
              </span>
              <span className="text-[11px] font-medium uppercase tracking-[0.9px] text-on-surface-variant">
                Across {summary?.totalCategoriesCount ?? 0} collections
              </span>
            </article>

            <article className="flex h-full flex-col justify-between gap-2 border border-outline bg-surface-container-lowest p-6">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-medium uppercase tracking-[1.1px] text-on-surface-variant">
                  Total Customers
                </span>
                <span
                  className="material-symbols-outlined text-[20px] text-primary"
                  aria-hidden="true"
                >
                  group
                </span>
              </div>
              <span className="font-headline text-[28px] font-medium tabular-nums text-on-surface">
                {summaryQuery.isLoading
                  ? '...'
                  : (summary?.totalCustomersCount ?? 0)}
              </span>
              <span className="text-[11px] font-medium uppercase tracking-[0.9px] text-primary">
                {summary?.totalProductsSold ?? 0} garment units sold
              </span>
            </article>
          </section>

          {/* Sales Chart & Best-Selling Products */}
          <div className="grid grid-cols-1 items-stretch gap-6 xl:grid-cols-12">
            <section
              aria-labelledby="sales-performance-heading"
              className="flex flex-col justify-between gap-6 border border-outline bg-surface-container-lowest p-6 xl:col-span-7"
            >
              <div className="flex items-center justify-between gap-4 border-b border-outline pb-4">
                <div>
                  <h2
                    id="sales-performance-heading"
                    className="font-headline text-[28px] font-medium text-on-surface"
                  >
                    Sales Performance
                  </h2>
                  <p className="text-[13px] text-on-surface-variant">
                    Net paid order revenue grouped by month (IDR).
                  </p>
                </div>
                <Link
                  to="/admin/reports"
                  className="shrink-0 border border-outline px-3 py-1.5 text-[11px] font-medium uppercase tracking-[1px] text-primary transition-colors duration-150 hover:border-primary whitespace-nowrap"
                >
                  Full Report
                </Link>
              </div>

              {salesQuery.isLoading ? (
                <div
                  role="status"
                  className="h-56 bg-surface-container-low"
                  aria-label="Loading sales performance"
                />
              ) : salesPoints.length === 0 ? (
                <div className="border border-outline bg-surface p-8 text-center text-[13px] text-on-surface-variant">
                  No completed paid orders recorded yet. Sales bars will appear
                  automatically once orders are paid.
                </div>
              ) : (
                <div className="flex h-56 items-end gap-4 overflow-x-auto border-b border-outline pt-6 pb-2">
                  {salesPoints.map((point, idx) => {
                    const isLatest = idx === salesPoints.length - 1;
                    const heightPct =
                      maxSalesRevenue > 0
                        ? Math.max(
                            10,
                            Math.round((point.revenue / maxSalesRevenue) * 100),
                          )
                        : 10;
                    return (
                      <div
                        key={point.date}
                        className="flex h-full min-w-[68px] flex-1 flex-col items-center justify-end gap-1.5"
                      >
                        <span
                          className={`text-[11px] tabular-nums ${
                            isLatest
                              ? 'font-medium text-primary'
                              : 'text-on-surface-variant'
                          }`}
                        >
                          {formatIDR(point.revenue)}
                        </span>
                        <div className="flex h-36 w-full items-end">
                          <div
                            className={`w-full transition-[height] duration-300 ${
                              isLatest
                                ? 'bg-primary'
                                : 'border border-outline bg-surface-container'
                            }`}
                            style={{ height: `${heightPct}%` }}
                            title={`${point.date}: ${formatIDR(point.revenue)} (${point.orders} orders)`}
                          />
                        </div>
                        <span
                          className={`text-[11px] uppercase tracking-[0.8px] ${
                            isLatest
                              ? 'font-medium text-on-surface'
                              : 'text-on-surface-variant'
                          }`}
                        >
                          {point.date}
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>

            <section
              aria-labelledby="best-selling-heading"
              className="flex flex-col gap-4 border border-outline bg-surface-container-lowest p-6 xl:col-span-5"
            >
              <div className="flex items-center justify-between gap-4 border-b border-outline pb-4">
                <h2
                  id="best-selling-heading"
                  className="font-headline text-[28px] font-medium text-on-surface"
                >
                  Best-Selling Products
                </h2>
                <Link
                  to="/admin/products"
                  className="text-[11px] font-medium uppercase tracking-[1.1px] text-primary hover:underline"
                >
                  Manage All
                </Link>
              </div>

              {topProductsQuery.isLoading ? (
                <p
                  role="status"
                  className="text-[13px] text-on-surface-variant"
                >
                  Calculating best-selling products...
                </p>
              ) : topProducts.length === 0 ? (
                <p className="text-[14px] text-on-surface-variant">
                  No paid product units sold yet.
                </p>
              ) : (
                <ol className="flex flex-col divide-y divide-outline">
                  {topProducts.map((item) => (
                    <li
                      key={item.productId}
                      className="flex items-center justify-between gap-4 py-3"
                    >
                      <div className="min-w-0">
                        <p className="truncate font-headline text-[20px] font-medium text-on-surface">
                          {item.productName}
                        </p>
                        <p className="text-[11px] font-medium uppercase tracking-[1px] text-on-surface-variant">
                          {item.unitsSold} units sold · {item.subcategoryName}
                        </p>
                      </div>
                      <span className="shrink-0 text-[14px] font-medium tabular-nums text-on-surface">
                        {formatIDR(item.grossRevenue)}
                      </span>
                    </li>
                  ))}
                </ol>
              )}
            </section>
          </div>

          {/* Low Stock Alerts & Recent Orders */}
          <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-12">
            <section
              aria-labelledby="low-stock-heading"
              className="flex flex-col gap-4 border border-outline bg-surface-container-lowest p-6 xl:col-span-5"
            >
              <div className="flex items-center justify-between gap-4 border-b border-outline pb-4">
                <div className="flex items-center gap-2">
                  <span
                    className="material-symbols-outlined text-[20px] text-error"
                    aria-hidden="true"
                  >
                    warning
                  </span>
                  <h2
                    id="low-stock-heading"
                    className="font-headline text-[28px] font-medium text-on-surface"
                  >
                    Low Stock Alerts
                  </h2>
                </div>
                <Link
                  to="/admin/inventory"
                  className="text-[11px] font-medium uppercase tracking-[1.1px] text-primary hover:underline"
                >
                  Restock
                </Link>
              </div>

              {lowStockQuery.isLoading ? (
                <p
                  role="status"
                  className="text-[13px] text-on-surface-variant"
                >
                  Checking variant stock levels...
                </p>
              ) : lowStockItems.length === 0 ? (
                <p className="text-[14px] text-on-surface-variant">
                  All active variants have at least 5 units available.
                </p>
              ) : (
                <div className="flex flex-col gap-2.5">
                  {lowStockItems.slice(0, 6).map((variant) => (
                    <div
                      key={variant.variantId}
                      className={`flex items-center justify-between gap-3 border bg-surface p-4 ${
                        variant.availableStock === 0
                          ? 'border-error/45'
                          : 'border-outline'
                      }`}
                    >
                      <div className="min-w-0">
                        <p className="truncate text-[14px] font-medium text-on-surface">
                          {variant.productName} ·{' '}
                          {variant.color || 'Default'} /{' '}
                          {variant.size || 'One Size'}
                        </p>
                        <p className="mt-0.5 text-[11px] font-medium uppercase tracking-[1px] text-error">
                          {variant.availableStock === 0
                            ? 'Out of Stock (0 left)'
                            : `Low Stock (${variant.availableStock} left)`}
                        </p>
                      </div>

                      <Link
                        to="/admin/inventory"
                        className="inline-flex min-h-9 shrink-0 items-center border border-on-surface bg-surface-container-lowest px-3 py-1 text-[11px] font-medium uppercase tracking-[1px] text-on-surface transition-colors duration-150 hover:bg-secondary hover:text-on-secondary"
                      >
                        Update
                      </Link>
                    </div>
                  ))}
                </div>
              )}
            </section>

            <section
              aria-labelledby="recent-orders-heading"
              className="flex flex-col gap-4 border border-outline bg-surface-container-lowest p-6 xl:col-span-7"
            >
              <div className="flex items-center justify-between gap-4 border-b border-outline pb-4">
                <h2
                  id="recent-orders-heading"
                  className="font-headline text-[28px] font-medium text-on-surface"
                >
                  Recent Orders
                </h2>
                <Link
                  to="/admin/orders"
                  className="text-[11px] font-medium uppercase tracking-[1.1px] text-primary hover:underline"
                >
                  View All Orders
                </Link>
              </div>

              {summaryQuery.isLoading ? (
                <p
                  role="status"
                  className="text-[13px] text-on-surface-variant"
                >
                  Loading recent orders...
                </p>
              ) : !summary || summary.recentOrders.length === 0 ? (
                <p className="text-[14px] text-on-surface-variant">
                  No customer orders have been placed yet.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full border-collapse text-left">
                    <thead>
                      <tr className="border-b border-outline text-[11px] font-medium uppercase tracking-[1px] text-on-surface-variant">
                        <th className="py-2.5 pr-4 font-medium">Order ID</th>
                        <th className="py-2.5 pr-4 font-medium">Customer</th>
                        <th className="py-2.5 pr-4 font-medium">Payment</th>
                        <th className="py-2.5 pr-4 font-medium">Status</th>
                        <th className="py-2.5 text-right font-medium">Total</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-outline text-[14px]">
                      {summary.recentOrders.map((order) => (
                        <tr key={order.id}>
                          <td className="py-3 pr-4">
                            <span className="block font-medium tabular-nums text-on-surface">
                              #{order.orderNumber}
                            </span>
                            <span className="text-[11px] tabular-nums text-on-surface-variant">
                              {formatOrderDate(order.createdAt)}
                            </span>
                          </td>
                          <td className="py-3 pr-4 text-on-surface">
                            {order.customerName}
                          </td>
                          <td className="py-3 pr-4 text-[13px] text-on-surface-variant">
                            {formatPaymentMethod(
                              order.paymentMethod ?? undefined,
                            )}
                          </td>
                          <td className="py-3 pr-4">
                            <span
                              className={`inline-block px-2 py-0.5 text-[10px] font-medium uppercase tracking-[1px] ${ORDER_STATUS_META[order.status].badgeClass}`}
                            >
                              {ORDER_STATUS_META[order.status].label}
                            </span>
                          </td>
                          <td className="py-3 text-right font-medium tabular-nums text-on-surface">
                            {formatIDR(order.total)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          </div>
        </>
      )}
    </div>
  );
}
