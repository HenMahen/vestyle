import { useMemo, useState, type FormEvent } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  formatOrderDate,
  ORDER_STATUS_META,
} from '@/features/orders/order-status';
import {
  fetchAdminCustomerDetail,
  fetchAdminCustomersDirectory,
} from '@/services/dashboard.service';
import { formatIDR } from '@/utils/currency';

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0] ?? ''}${parts[1][0] ?? ''}`.toUpperCase();
}

export function AdminCustomersPage() {
  const [searchInput, setSearchInput] = useState('');
  const [appliedSearch, setAppliedSearch] = useState('');
  const [page, setPage] = useState(1);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const directoryQuery = useQuery({
    queryKey: ['admin-customers-directory', appliedSearch, page],
    queryFn: () =>
      fetchAdminCustomersDirectory({
        page,
        limit: 12,
        search: appliedSearch || undefined,
      }),
  });

  const customers = useMemo(
    () => directoryQuery.data?.data ?? [],
    [directoryQuery.data],
  );
  const meta = directoryQuery.data?.meta;

  const activeCustomerId = useMemo(() => {
    if (selectedId && customers.some((c) => c.id === selectedId)) {
      return selectedId;
    }
    return customers[0]?.id ?? null;
  }, [selectedId, customers]);

  const detailQuery = useQuery({
    queryKey: ['admin-customer-detail', activeCustomerId],
    queryFn: () => fetchAdminCustomerDetail(activeCustomerId!),
    enabled: Boolean(activeCustomerId),
  });

  function handleSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPage(1);
    setAppliedSearch(searchInput.trim());
  }

  const detail = detailQuery.data;

  return (
    <div className="mx-auto flex max-w-[1440px] flex-col gap-8 p-4 md:p-8">
      {/* Top Header matching docs/design-reference/admin/customer-UI.html */}
      <header className="flex flex-col justify-between gap-4 border-b border-outline pb-6 sm:flex-row sm:items-end">
        <div className="flex flex-col gap-1">
          <span className="text-[11px] font-medium uppercase tracking-[1.2px] text-primary">
            Clientele Directory
          </span>
          <h1 className="font-headline text-[32px] font-medium leading-[1.15] text-on-surface md:text-[36px]">
            Customer Management
          </h1>
        </div>

        <form onSubmit={handleSearch} className="flex items-center gap-2">
          <label htmlFor="admin-customer-search" className="sr-only">
            Search name or email
          </label>
          <input
            id="admin-customer-search"
            type="search"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Search name, email, or city..."
            className="min-h-11 w-full border border-outline bg-surface-container-lowest px-4 py-2 text-[14px] text-on-surface focus:border-primary sm:w-64"
          />
          <button
            type="submit"
            className="min-h-11 bg-primary px-5 py-2 text-[12px] font-medium uppercase tracking-[0.08em] text-on-primary transition-colors duration-150 hover:bg-secondary"
          >
            Search
          </button>
        </form>
      </header>

      <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-12">
        {/* Left: Registered Customers Table */}
        <section
          aria-label="Registered customers"
          className="flex flex-col gap-4 border border-outline bg-surface-container-lowest p-6 xl:col-span-7"
        >
          <div className="flex items-center justify-between border-b border-outline pb-3">
            <h2 className="font-headline text-[28px] font-medium text-on-surface">
              Registered Customers
            </h2>
            {meta ? (
              <span className="text-[11px] font-medium uppercase tracking-[1.1px] tabular-nums text-on-surface-variant">
                {meta.totalItems} Total
              </span>
            ) : null}
          </div>

          {directoryQuery.isLoading ? (
            <p
              role="status"
              className="py-6 text-[14px] text-on-surface-variant"
            >
              Loading customers...
            </p>
          ) : directoryQuery.isError ? (
            <div role="alert" className="py-6 text-[14px] text-error">
              Unable to load customer directory.
            </div>
          ) : customers.length === 0 ? (
            <div className="py-10 text-center">
              <p className="font-headline text-[24px] font-medium text-on-surface">
                No customers found
              </p>
              <p className="mt-1 text-[13px] text-on-surface-variant">
                Registered customer accounts will appear here.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left">
                <thead>
                  <tr className="border-b border-outline text-[11px] font-medium uppercase tracking-[1px] text-on-surface-variant">
                    <th className="py-3 pr-3 font-medium">Customer</th>
                    <th className="py-3 pr-3 text-right font-medium">Orders</th>
                    <th className="py-3 pr-3 text-right font-medium">
                      Total Spend
                    </th>
                    <th className="py-3 text-right font-medium">Profile</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-outline text-[14px]">
                  {customers.map((customer) => {
                    const isSelected = activeCustomerId === customer.id;
                    return (
                      <tr
                        key={customer.id}
                        className={isSelected ? 'bg-surface/70' : ''}
                      >
                        <td className="py-4 pr-3">
                          <span className="block font-medium text-on-surface">
                            {customer.name}
                          </span>
                          <span className="text-[12px] text-on-surface-variant">
                            {customer.email}
                            {customer.city ? ` · ${customer.city}` : ''}
                          </span>
                        </td>
                        <td className="py-4 pr-3 text-right tabular-nums text-on-surface">
                          {customer.ordersCount}
                        </td>
                        <td className="py-4 pr-3 text-right font-medium tabular-nums text-on-surface whitespace-nowrap">
                          {formatIDR(customer.totalSpend)}
                        </td>
                        <td className="py-4 text-right whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => setSelectedId(customer.id)}
                            className={`min-h-9 border px-3 py-1 text-[11px] font-medium uppercase tracking-[1px] transition-colors duration-150 ${
                              isSelected
                                ? 'border-primary bg-primary text-on-primary'
                                : 'border-on-surface bg-surface-container-lowest text-on-surface hover:bg-secondary hover:text-on-secondary'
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
            </div>
          )}

          {meta && meta.totalPages > 1 ? (
            <div className="flex items-center justify-between border-t border-outline pt-4 text-[13px]">
              <span className="tabular-nums text-on-surface-variant">
                Page {meta.page} of {meta.totalPages}
              </span>
              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={meta.page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="min-h-10 border border-outline bg-surface-container-lowest px-4 py-1.5 text-[11px] font-medium uppercase tracking-[1px] disabled:opacity-40"
                >
                  Previous
                </button>
                <button
                  type="button"
                  disabled={meta.page >= meta.totalPages}
                  onClick={() =>
                    setPage((p) => Math.min(meta.totalPages, p + 1))
                  }
                  className="min-h-10 border border-outline bg-surface-container-lowest px-4 py-1.5 text-[11px] font-medium uppercase tracking-[1px] disabled:opacity-40"
                >
                  Next
                </button>
              </div>
            </div>
          ) : null}
        </section>

        {/* Right: Customer Details & Order History Panel */}
        <aside
          aria-label="Customer details and order history"
          className="sticky top-6 flex flex-col gap-6 border border-outline bg-surface-container-lowest p-6 xl:col-span-5"
        >
          {!activeCustomerId ? (
            <p className="py-10 text-center text-[14px] text-on-surface-variant">
              Select a customer to view profile details and order history.
            </p>
          ) : detailQuery.isLoading ? (
            <p role="status" className="text-[13px] text-on-surface-variant">
              Loading customer details...
            </p>
          ) : detailQuery.isError || !detail ? (
            <p role="alert" className="text-[13px] text-error">
              Unable to load customer profile details.
            </p>
          ) : (
            <>
              <div className="flex items-center gap-4 border-b border-outline pb-4">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center bg-secondary font-headline text-[22px] text-on-secondary">
                  {getInitials(detail.name)}
                </div>
                <div className="min-w-0">
                  <h2 className="truncate font-headline text-[28px] font-medium leading-[1.15] text-on-surface">
                    {detail.name}
                  </h2>
                  <span className="text-[11px] font-medium uppercase tracking-[1.1px] text-primary">
                    Registered Client · Joined{' '}
                    {formatOrderDate(detail.createdAt)}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="border border-outline bg-surface p-4">
                  <span className="block text-[11px] font-medium uppercase tracking-[1px] text-on-surface-variant">
                    Orders
                  </span>
                  <span className="mt-1 block font-headline text-[26px] font-medium tabular-nums text-on-surface">
                    {detail.ordersCount}
                  </span>
                </div>
                <div className="border border-outline bg-surface p-4">
                  <span className="block text-[11px] font-medium uppercase tracking-[1px] text-on-surface-variant">
                    Total Spend
                  </span>
                  <span className="mt-1 block font-headline text-[26px] font-medium tabular-nums text-on-surface">
                    {formatIDR(detail.totalSpend)}
                  </span>
                </div>
              </div>

              <div className="flex flex-col gap-3 border-b border-outline pb-4 text-[14px]">
                <div>
                  <span className="block text-[11px] font-medium uppercase tracking-[1px] text-on-surface-variant">
                    Email &amp; Phone
                  </span>
                  <span className="text-on-surface">
                    {detail.email}
                    {detail.phoneNumber ? ` · ${detail.phoneNumber}` : ''}
                  </span>
                </div>
                <div>
                  <span className="block text-[11px] font-medium uppercase tracking-[1px] text-on-surface-variant">
                    Primary Shipping Address
                  </span>
                  {detail.primaryAddress ? (
                    <span className="text-on-surface">
                      {detail.primaryAddress.addressLine},{' '}
                      {detail.primaryAddress.city},{' '}
                      {detail.primaryAddress.province}{' '}
                      {detail.primaryAddress.postalCode}
                    </span>
                  ) : (
                    <span className="text-on-surface-variant">
                      No shipping address saved yet.
                    </span>
                  )}
                </div>
              </div>

              <div className="flex flex-col gap-3">
                <span className="text-[11px] font-medium uppercase tracking-[1.1px] text-on-surface-variant">
                  Customer Order History
                </span>
                {detail.orders.length === 0 ? (
                  <p className="text-[14px] text-on-surface-variant">
                    No orders placed yet.
                  </p>
                ) : (
                  <div className="flex flex-col gap-2">
                    {detail.orders.map((order) => (
                      <div
                        key={order.id}
                        className="flex items-center justify-between gap-3 border border-outline p-3.5"
                      >
                        <div className="flex flex-col">
                          <span className="text-[14px] font-medium tabular-nums text-on-surface">
                            #{order.orderNumber}
                          </span>
                          <span className="text-[11px] text-on-surface-variant">
                            {formatOrderDate(order.createdAt)} ·{' '}
                            {ORDER_STATUS_META[order.status].label}
                          </span>
                        </div>
                        <span className="text-[14px] font-medium tabular-nums text-on-surface">
                          {formatIDR(order.total)}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </>
          )}
        </aside>
      </div>
    </div>
  );
}
