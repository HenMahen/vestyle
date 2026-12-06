import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ApiClientError } from '@/services/api-client';
import {
  adjustInventoryStock,
  fetchInventory,
  fetchLowStockInventory,
} from '@/services/inventory.service';

type StockFilterTab = 'all' | 'low' | 'out';

export function AdminInventoryPage() {
  const queryClient = useQueryClient();
  const [tab, setTab] = useState<StockFilterTab>('all');
  const [search, setSearch] = useState('');
  const [adjustingId, setAdjustingId] = useState<string | null>(null);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);

  const { data: lowStockItems = [] } = useQuery({
    queryKey: ['admin-inventory-low-stock'],
    queryFn: fetchLowStockInventory,
  });

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['admin-inventory', tab, search],
    queryFn: () =>
      fetchInventory({
        limit: 50,
        ...(search.trim() ? { search: search.trim() } : {}),
        ...(tab === 'low' ? { lowStock: true } : {}),
        ...(tab === 'out' ? { outOfStock: true } : {}),
      }),
  });

  const items = data?.data ?? [];
  const outOfStockCount = lowStockItems.filter(
    (i) => i.availableStock === 0,
  ).length;
  const lowOnlyCount = lowStockItems.filter((i) => i.availableStock > 0).length;

  async function handleAdjust(variantId: string, delta: number) {
    setErrorBanner(null);
    setAdjustingId(variantId);
    try {
      await adjustInventoryStock(
        variantId,
        delta,
        delta > 0 ? 'RESTOCK' : 'MANUAL_ADJUSTMENT',
      );
      await queryClient.invalidateQueries({ queryKey: ['admin-inventory'] });
      await queryClient.invalidateQueries({
        queryKey: ['admin-inventory-low-stock'],
      });
      await queryClient.invalidateQueries({ queryKey: ['public-products'] });
    } catch (err) {
      setErrorBanner(
        err instanceof ApiClientError
          ? err.message
          : 'Unable to adjust stock quantity.',
      );
    } finally {
      setAdjustingId(null);
    }
  }

  return (
    <div className="mx-auto flex max-w-[1440px] flex-col gap-8 p-4 md:p-8">
      {/* Top Header matching docs/design-reference/admin/invetntory-UI.html */}
      <header className="flex flex-col justify-between gap-4 border-b border-outline pb-6 sm:flex-row sm:items-end">
        <div className="flex flex-col gap-1">
          <span className="text-[11px] font-medium uppercase tracking-[1.2px] text-primary">
            Stock &amp; Variants
          </span>
          <h1 className="font-headline text-[32px] font-medium leading-[1.15] text-on-surface md:text-[36px]">
            Inventory Management
          </h1>
        </div>

        <div className="flex items-center gap-2">
          <label htmlFor="inventory-search" className="sr-only">
            Search SKU or product
          </label>
          <input
            id="inventory-search"
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search SKU, product, or color..."
            className="min-h-11 w-full border border-outline bg-surface-container-lowest px-4 py-2 text-[14px] text-on-surface focus:border-primary sm:w-72"
          />
        </div>
      </header>

      {/* Low Stock Notification Banner matching invetntory-UI.html */}
      {lowStockItems.length > 0 ? (
        <section
          aria-label="Low stock notifications"
          role="status"
          className="flex flex-col justify-between gap-4 border border-error/50 bg-surface-container-lowest p-5 sm:flex-row sm:items-center"
        >
          <div className="flex items-start gap-3">
            <span
              className="material-symbols-outlined shrink-0 text-[22px] text-error"
              aria-hidden="true"
            >
              notifications_active
            </span>
            <div className="flex flex-col gap-0.5">
              <span className="text-[15px] font-medium text-on-surface">
                Low Stock &amp; Out-of-Stock Notifications
              </span>
              <p className="text-[14px] text-on-surface-variant">
                {outOfStockCount} variant{outOfStockCount === 1 ? ' is' : 's are'}{' '}
                currently out of stock and {lowOnlyCount} variant
                {lowOnlyCount === 1 ? ' is' : 's are'} below the 5-unit
                threshold.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setTab(outOfStockCount > 0 ? 'out' : 'low')}
            className="min-h-10 shrink-0 border border-error bg-surface-container-lowest px-4 py-1.5 text-[11px] font-medium uppercase tracking-[1.1px] text-error transition-colors duration-150 hover:bg-error hover:text-on-error"
          >
            View Alerts Only
          </button>
        </section>
      ) : null}

      {errorBanner ? (
        <div
          role="alert"
          className="border border-error bg-surface-container-lowest px-4 py-3 text-[13px] text-error"
        >
          {errorBanner}
        </div>
      ) : null}

      {/* Stock Availability Filter Bar */}
      <section
        aria-label="Filter inventory"
        className="flex flex-wrap items-center gap-2"
      >
        {(
          [
            { id: 'all', label: 'All Variants' },
            { id: 'low', label: `Low Stock (${lowOnlyCount})` },
            { id: 'out', label: `Out of Stock (${outOfStockCount})` },
          ] as const
        ).map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id)}
            className={`min-h-10 border px-4 py-1.5 text-[11px] font-medium uppercase tracking-[1.1px] transition-colors duration-150 ${
              tab === item.id
                ? 'border-on-surface bg-secondary text-on-secondary'
                : 'border-outline bg-surface-container-lowest text-on-surface-variant hover:border-on-surface hover:text-on-surface'
            }`}
          >
            {item.label}
          </button>
        ))}
      </section>

      {/* Variant Stock Matrix Table */}
      <section
        aria-label="Stock per size and color"
        className="border border-outline bg-surface-container-lowest p-6"
      >
        {isLoading ? (
          <p role="status" className="py-8 text-[14px] text-on-surface-variant">
            Loading variant inventory...
          </p>
        ) : error ? (
          <div role="alert" className="py-6 text-[14px] text-error">
            <p>
              {error instanceof ApiClientError
                ? error.message
                : 'Unable to load inventory.'}
            </p>
            <button
              type="button"
              onClick={() => void refetch()}
              className="mt-3 min-h-10 border border-outline px-4 text-[11px] uppercase tracking-[1px] text-on-surface"
            >
              Retry
            </button>
          </div>
        ) : items.length === 0 ? (
          <p className="py-8 text-[14px] text-on-surface-variant">
            No variants match the active filter.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="border-b border-outline text-[11px] font-medium uppercase tracking-[1px] text-on-surface-variant">
                  <th className="py-3 pr-4 font-medium">Product &amp; SKU</th>
                  <th className="py-3 pr-4 font-medium">Color</th>
                  <th className="py-3 pr-4 font-medium">Size</th>
                  <th className="py-3 pr-4 font-medium">Availability</th>
                  <th className="py-3 pr-4 text-right font-medium">On Hand</th>
                  <th className="py-3 pr-4 text-right font-medium">Reserved</th>
                  <th className="py-3 pr-4 text-right font-medium">
                    Available
                  </th>
                  <th className="py-3 text-right font-medium">
                    Stock Adjustment
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline text-[14px]">
                {items.map((row) => {
                  const busy = adjustingId === row.variantId;
                  return (
                    <tr key={row.variantId}>
                      <td className="py-4 pr-4">
                        <span className="block font-headline text-[21px] font-medium text-on-surface">
                          {row.productName}
                        </span>
                        <span className="text-[11px] font-medium uppercase tracking-[0.9px] text-on-surface-variant">
                          {row.sku}
                        </span>
                      </td>
                      <td className="py-4 pr-4 text-on-surface-variant">
                        {row.color || 'Default'}
                      </td>
                      <td className="py-4 pr-4 tabular-nums text-on-surface">
                        {row.size || 'One Size'}
                      </td>
                      <td className="py-4 pr-4">
                        {row.status === 'OUT_OF_STOCK' ? (
                          <span className="inline-block border border-error bg-error px-2.5 py-0.5 text-[11px] font-medium uppercase tracking-[1px] text-on-error">
                            Out of Stock
                          </span>
                        ) : row.status === 'LOW_STOCK' ? (
                          <span className="inline-block border border-error bg-surface-container-lowest px-2.5 py-0.5 text-[11px] font-medium uppercase tracking-[1px] text-error">
                            Low Stock
                          </span>
                        ) : (
                          <span className="inline-block border border-primary bg-primary-container px-2.5 py-0.5 text-[11px] font-medium uppercase tracking-[1px] text-on-primary-container">
                            In Stock
                          </span>
                        )}
                      </td>
                      <td className="py-4 pr-4 text-right tabular-nums text-on-surface">
                        {row.stockOnHand}
                      </td>
                      <td className="py-4 pr-4 text-right tabular-nums text-on-surface-variant">
                        {row.stockReserved}
                      </td>
                      <td className="py-4 pr-4 text-right font-medium tabular-nums text-on-surface">
                        {row.availableStock}
                      </td>
                      <td className="py-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            disabled={busy || row.availableStock <= 0}
                            onClick={() => void handleAdjust(row.variantId, -1)}
                            aria-label={`Decrease stock for ${row.sku} by 1`}
                            className="inline-flex h-10 w-10 items-center justify-center border border-outline bg-surface-container-lowest text-on-surface transition-colors duration-150 hover:border-on-surface disabled:opacity-40"
                          >
                            -1
                          </button>
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => void handleAdjust(row.variantId, 1)}
                            aria-label={`Increase stock for ${row.sku} by 1`}
                            className="inline-flex h-10 w-10 items-center justify-center border border-outline bg-surface-container-lowest text-on-surface transition-colors duration-150 hover:border-primary hover:text-primary disabled:opacity-40"
                          >
                            +1
                          </button>
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => void handleAdjust(row.variantId, 5)}
                            aria-label={`Restock ${row.sku} by 5`}
                            className="inline-flex h-10 items-center justify-center bg-primary px-3 text-[11px] font-medium uppercase tracking-[1px] text-on-primary transition-colors duration-150 hover:bg-secondary disabled:opacity-40"
                          >
                            +5
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
