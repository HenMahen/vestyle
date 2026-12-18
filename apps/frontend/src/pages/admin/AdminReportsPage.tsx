import { useState } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import {
  fetchDashboardSales,
  fetchDashboardSummary,
  fetchTopProducts,
  sendAdminWeeklySalesSummaryEmail,
} from '@/services/dashboard.service';
import { useToastStore } from '@/stores/toast.store';
import type { DashboardPeriod } from '@/types/admin-analytics.types';
import { formatIDR } from '@/utils/currency';

const PERIODS: Array<{ label: string; value: DashboardPeriod }> = [
  { label: 'Daily', value: 'daily' },
  { label: 'Weekly', value: 'weekly' },
  { label: 'Monthly', value: 'monthly' },
];

const BAR_TONES = [
  'bg-primary',
  'bg-secondary',
  'bg-primary/80',
  'bg-outline-variant',
];

export function AdminReportsPage() {
  const [period, setPeriod] = useState<DashboardPeriod>('monthly');
  const pushToast = useToastStore((state) => state.pushToast);

  const weeklyEmailMutation = useMutation({
    mutationFn: () => sendAdminWeeklySalesSummaryEmail(),
    onSuccess: (result) => {
      if (result.delivered) {
        pushToast('Weekly sales summary email sent to Admin inbox.', 'success');
      } else {
        pushToast(
          'Weekly summary generated (SMTP skipped in current environment).',
          'info',
        );
      }
    },
    onError: () => {
      pushToast('Unable to send weekly sales summary email.', 'error');
    },
  });

  const summaryQuery = useQuery({
    queryKey: ['admin-report-summary', period],
    queryFn: () => fetchDashboardSummary({ period }),
  });

  const salesQuery = useQuery({
    queryKey: ['admin-report-sales', period],
    queryFn: () => fetchDashboardSales({ period }),
  });

  const topProductsQuery = useQuery({
    queryKey: ['admin-report-top-products', 10],
    queryFn: () => fetchTopProducts({ limit: 10 }),
  });

  const summary = summaryQuery.data;
  const salesPoints = salesQuery.data ?? [];
  const topProducts = topProductsQuery.data ?? [];

  const maxRevenue = salesPoints.reduce(
    (max, item) => Math.max(max, item.revenue),
    0,
  );

  return (
    <div className="mx-auto flex max-w-[1440px] flex-col gap-8 p-4 md:p-8">
      {/* Top Header + Daily / Weekly / Monthly Switcher (matching sales-report-UI.html) */}
      <header className="flex flex-col justify-between gap-4 border-b border-outline pb-6 sm:flex-row sm:items-end">
        <div className="flex flex-col gap-1">
          <span className="text-[11px] font-medium uppercase tracking-[1.2px] text-primary">
            Financial Analytics
          </span>
          <h1 className="font-headline text-[32px] font-medium leading-[1.15] text-on-surface md:text-[36px]">
            Sales &amp; Reports
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div
            role="tablist"
            aria-label="Revenue timeframe"
            className="flex items-center gap-1.5"
          >
            {PERIODS.map((option) => {
              const active = period === option.value;
              return (
                <button
                  key={option.value}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setPeriod(option.value)}
                  className={`min-h-10 border px-4 py-1.5 text-[11px] font-medium uppercase tracking-[1.1px] transition-colors duration-150 ${
                    active
                      ? 'border-on-surface bg-secondary text-on-secondary'
                      : 'border-outline bg-surface-container-lowest text-on-surface-variant hover:border-on-surface hover:text-on-surface'
                  }`}
                >
                  {option.label}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            disabled={weeklyEmailMutation.isPending}
            onClick={() => weeklyEmailMutation.mutate()}
            className="inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-primary bg-primary px-4 py-1.5 text-[11px] font-medium uppercase tracking-[1.1px] text-on-primary transition-colors duration-150 hover:bg-secondary disabled:opacity-60"
          >
            <span
              className="material-symbols-outlined text-[16px]"
              aria-hidden="true"
            >
              mail
            </span>
            <span>
              {weeklyEmailMutation.isPending
                ? 'Sending...'
                : 'Email Weekly Summary'}
            </span>
          </button>
        </div>
      </header>

      {summaryQuery.isError ? (
        <div
          role="alert"
          className="border border-error bg-surface-container-lowest p-8 text-center text-[14px] text-error"
        >
          Unable to load sales analytics. Please retry shortly.
        </div>
      ) : (
        <>
          {/* KPI Row */}
          <section
            aria-label="Order statistics and revenue"
            className="grid grid-cols-1 items-stretch gap-4 sm:grid-cols-2 xl:grid-cols-4"
          >
            <article className="flex h-full flex-col justify-between gap-2 border border-outline bg-surface-container-lowest p-6">
              <span className="text-[11px] font-medium uppercase tracking-[1.1px] text-on-surface-variant">
                Period Revenue
              </span>
              <span className="font-headline text-[28px] font-medium tabular-nums text-on-surface">
                {summaryQuery.isLoading
                  ? '...'
                  : formatIDR(summary?.totalRevenue ?? 0)}
              </span>
              <span className="text-[11px] font-medium uppercase tracking-[0.9px] text-primary">
                Net paid orders ({period})
              </span>
            </article>

            <article className="flex h-full flex-col justify-between gap-2 border border-outline bg-surface-container-lowest p-6">
              <span className="text-[11px] font-medium uppercase tracking-[1.1px] text-on-surface-variant">
                Completed Orders
              </span>
              <span className="font-headline text-[28px] font-medium tabular-nums text-on-surface">
                {summaryQuery.isLoading
                  ? '...'
                  : (summary?.validOrdersCount ?? 0)}
              </span>
              <span className="text-[11px] font-medium uppercase tracking-[0.9px] text-on-surface-variant">
                Excludes unpaid &amp; refunded
              </span>
            </article>

            <article className="flex h-full flex-col justify-between gap-2 border border-outline bg-surface-container-lowest p-6">
              <span className="text-[11px] font-medium uppercase tracking-[1.1px] text-on-surface-variant">
                Average Order Value
              </span>
              <span className="font-headline text-[28px] font-medium tabular-nums text-on-surface">
                {summaryQuery.isLoading
                  ? '...'
                  : formatIDR(summary?.averageOrderValue ?? 0)}
              </span>
              <span className="text-[11px] font-medium uppercase tracking-[0.9px] text-primary">
                Per valid transaction
              </span>
            </article>

            <article className="flex h-full flex-col justify-between gap-2 border border-outline bg-surface-container-lowest p-6">
              <span className="text-[11px] font-medium uppercase tracking-[1.1px] text-on-surface-variant">
                Cancellation Rate
              </span>
              <span className="font-headline text-[28px] font-medium tabular-nums text-on-surface">
                {summaryQuery.isLoading
                  ? '...'
                  : `${summary?.cancellationRate ?? 0}%`}
              </span>
              <span className="text-[11px] font-medium uppercase tracking-[0.9px] text-on-surface-variant">
                Across all orders
              </span>
            </article>
          </section>

          {/* Sales Trends & Revenue per Category */}
          <div className="grid grid-cols-1 items-stretch gap-6 xl:grid-cols-12">
            <section
              aria-labelledby="trends-chart-heading"
              className="flex flex-col justify-between gap-6 border border-outline bg-surface-container-lowest p-6 xl:col-span-7"
            >
              <div className="flex items-center justify-between gap-4 border-b border-outline pb-4">
                <div>
                  <h2
                    id="trends-chart-heading"
                    className="font-headline text-[28px] font-medium text-on-surface"
                  >
                    Sales Trends
                  </h2>
                  <p className="text-[13px] text-on-surface-variant">
                    Gross sales trajectory grouped by {period} interval (IDR).
                  </p>
                </div>
                <span className="shrink-0 border border-outline px-3 py-1 text-[11px] font-medium uppercase tracking-[1px] text-primary whitespace-nowrap">
                  {period} View
                </span>
              </div>

              {salesQuery.isLoading ? (
                <div
                  role="status"
                  className="h-56 bg-surface-container-low"
                  aria-label="Loading sales trends"
                />
              ) : salesPoints.length === 0 ? (
                <p className="py-8 text-[14px] text-on-surface-variant">
                  No paid transactions available for this aggregation timeframe.
                </p>
              ) : (
                <div className="flex h-60 items-end gap-4 overflow-x-auto border-b border-outline pt-6 pb-2">
                  {salesPoints.map((point, idx) => {
                    const isLatest = idx === salesPoints.length - 1;
                    const pct =
                      maxRevenue > 0
                        ? Math.max(
                            10,
                            Math.round((point.revenue / maxRevenue) * 100),
                          )
                        : 10;
                    return (
                      <div
                        key={point.date}
                        className="flex h-full min-w-[74px] flex-1 flex-col items-center justify-end gap-1.5"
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
                            style={{ height: `${pct}%` }}
                          />
                        </div>
                        <span
                          className={`text-[11px] uppercase ${
                            isLatest
                              ? 'font-medium text-on-surface'
                              : 'text-on-surface-variant'
                          }`}
                        >
                          {point.date}
                        </span>
                        <span className="text-[10px] tabular-nums text-on-surface-variant">
                          {point.orders} order{point.orders === 1 ? '' : 's'}
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>

            <section
              aria-labelledby="category-revenue-heading"
              className="flex flex-col gap-5 border border-outline bg-surface-container-lowest p-6 xl:col-span-5"
            >
              <div className="border-b border-outline pb-4">
                <h2
                  id="category-revenue-heading"
                  className="font-headline text-[28px] font-medium text-on-surface"
                >
                  Revenue per Category
                </h2>
                <p className="text-[13px] text-on-surface-variant">
                  Share of gross merchandise value by subcategory.
                </p>
              </div>

              {!summary || summary.revenueByCategory.length === 0 ? (
                <p className="text-[14px] text-on-surface-variant">
                  Category breakdown will populate once paid orders exist.
                </p>
              ) : (
                <div className="flex flex-col gap-5">
                  {summary.revenueByCategory.map((row, idx) => (
                    <div key={row.category} className="flex flex-col gap-1.5">
                      <div className="flex justify-between text-[14px]">
                        <span className="font-medium text-on-surface">
                          {row.category}
                        </span>
                        <span className="tabular-nums text-on-surface">
                          {formatIDR(row.revenue)} ({row.sharePercent}%)
                        </span>
                      </div>
                      <div className="h-2 w-full bg-surface-container-low">
                        <div
                          className={`h-2 ${BAR_TONES[idx % BAR_TONES.length]}`}
                          style={{
                            width: `${Math.max(4, row.sharePercent)}%`,
                          }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>

          {/* Best-Selling Products Table */}
          <section
            aria-labelledby="top-products-report-heading"
            className="flex flex-col gap-4 border border-outline bg-surface-container-lowest p-6"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-outline pb-4">
              <h2
                id="top-products-report-heading"
                className="font-headline text-[28px] font-medium text-on-surface"
              >
                Best-Selling Products
              </h2>
              <span className="text-[11px] font-medium uppercase tracking-[1.1px] text-on-surface-variant">
                Top Performing SKUs
              </span>
            </div>

            {topProductsQuery.isLoading ? (
              <p
                role="status"
                className="text-[13px] text-on-surface-variant"
              >
                Loading product ranking...
              </p>
            ) : topProducts.length === 0 ? (
              <p className="text-[14px] text-on-surface-variant">
                No completed unit sales recorded yet.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-left">
                  <thead>
                    <tr className="border-b border-outline text-[11px] font-medium uppercase tracking-[1px] text-on-surface-variant">
                      <th className="py-3 pr-4 font-medium">Rank</th>
                      <th className="py-3 pr-4 font-medium">Product</th>
                      <th className="py-3 pr-4 font-medium">Category</th>
                      <th className="py-3 pr-4 text-right font-medium">
                        Units Sold
                      </th>
                      <th className="py-3 text-right font-medium">
                        Gross Revenue
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-outline text-[14px]">
                    {topProducts.map((product, index) => (
                      <tr key={product.productId}>
                        <td className="py-3.5 pr-4 font-medium tabular-nums text-on-surface-variant">
                          #{index + 1}
                        </td>
                        <td className="py-3.5 pr-4 font-headline text-[21px] font-medium text-on-surface">
                          {product.productName}
                        </td>
                        <td className="py-3.5 pr-4 text-on-surface-variant">
                          {product.categoryName} / {product.subcategoryName}
                        </td>
                        <td className="py-3.5 pr-4 text-right tabular-nums text-on-surface">
                          {product.unitsSold}
                        </td>
                        <td className="py-3.5 text-right font-medium tabular-nums text-on-surface">
                          {formatIDR(product.grossRevenue)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
}
