import { useQuery } from '@tanstack/react-query';
import { ApiClientError, getApiBaseUrl } from '@/services/api-client';
import { fetchHealthStatus } from '@/services/health.service';

export function FoundationHomePage() {
  const {
    data,
    error,
    isLoading,
    isFetching,
    refetch,
  } = useQuery({
    queryKey: ['system-health'],
    queryFn: fetchHealthStatus,
    retry: false,
  });

  const errorMessage =
    error instanceof ApiClientError
      ? error.message
      : error instanceof Error
        ? error.message
        : 'Unexpected error while checking backend health.';

  return (
    <div className="mx-auto max-w-[1440px] px-4 py-12 sm:px-8 lg:px-12 lg:py-16">
      <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-start">
        <section className="lg:col-span-7">
          <h1 className="font-display text-[36px] font-normal leading-[1.1] tracking-[-0.02em] text-on-surface sm:text-[52px]">
            VESTYLE editorial commerce foundation is ready.
          </h1>
          <p className="mt-5 max-w-xl text-[16px] leading-[1.65] text-on-surface-variant">
            This Phase 1 workspace connects the React storefront shell to the
            NestJS REST API and PostgreSQL database via Prisma. Storefront
            catalog, authentication, cart, checkout, and admin console modules
            will be added incrementally in the upcoming phases.
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-4">
            <button
              type="button"
              onClick={() => void refetch()}
              disabled={isFetching}
              className="inline-flex min-h-11 items-center justify-center gap-2 rounded-[4px] bg-primary px-6 py-3 text-[13px] font-medium uppercase tracking-[0.04em] text-on-primary transition-colors duration-150 hover:bg-dark-charcoal active:bg-dark-charcoal disabled:opacity-60"
            >
              <span
                className="material-symbols-outlined text-[18px]"
                aria-hidden="true"
              >
                refresh
              </span>
              {isFetching ? 'Checking API...' : 'Re-check Backend Health'}
            </button>

            <span className="text-[13px] text-on-surface-variant">
              API endpoint: <code className="text-on-surface">{getApiBaseUrl()}/health</code>
            </span>
          </div>
        </section>

        <section
          aria-labelledby="system-status-heading"
          className="rounded-[4px] border border-outline bg-surface-container-lowest p-6 sm:p-8 lg:col-span-5"
        >
          <div className="flex items-center justify-between gap-4 border-b border-outline pb-4">
            <h2
              id="system-status-heading"
              className="font-title text-[22px] font-medium text-on-surface"
            >
              Live System Status
            </h2>

            {isLoading ? (
              <span className="rounded-[2px] bg-surface-container-low px-2.5 py-1 text-[11px] font-medium uppercase tracking-[1px] text-on-surface-variant">
                Checking
              </span>
            ) : error ? (
              <span className="rounded-[2px] bg-error px-2.5 py-1 text-[11px] font-medium uppercase tracking-[1px] text-on-error">
                Unavailable
              </span>
            ) : (
              <span className="rounded-[2px] bg-primary-container px-2.5 py-1 text-[11px] font-medium uppercase tracking-[1px] text-on-primary-container">
                Connected
              </span>
            )}
          </div>

          <div className="mt-6">
            {isLoading ? (
              <div role="status" className="space-y-3 text-[14px] text-on-surface-variant">
                <p>Connecting to the NestJS health endpoint and PostgreSQL...</p>
                <div className="h-4 w-3/4 rounded-[2px] bg-surface-container-low" />
                <div className="h-4 w-1/2 rounded-[2px] bg-surface-container-low" />
              </div>
            ) : error ? (
              <div role="alert" className="space-y-4">
                <p className="text-[14px] leading-[1.6] text-error">
                  {errorMessage}
                </p>
                <p className="text-[13px] leading-[1.6] text-on-surface-variant">
                  Start PostgreSQL and run the backend server with{' '}
                  <code className="text-on-surface">pnpm dev:backend</code>,
                  then use Re-check Backend Health to verify the connection.
                </p>
              </div>
            ) : data ? (
              <dl className="divide-y divide-outline text-[14px]">
                <div className="flex items-center justify-between py-3">
                  <dt className="text-on-surface-variant">Service</dt>
                  <dd className="font-medium text-on-surface">{data.service}</dd>
                </div>
                <div className="flex items-center justify-between py-3">
                  <dt className="text-on-surface-variant">API Status</dt>
                  <dd className="font-medium uppercase text-on-surface">
                    {data.status}
                  </dd>
                </div>
                <div className="flex items-center justify-between py-3">
                  <dt className="text-on-surface-variant">PostgreSQL</dt>
                  <dd className="font-medium uppercase text-on-surface">
                    {data.database}
                  </dd>
                </div>
                <div className="flex items-center justify-between py-3">
                  <dt className="text-on-surface-variant">Checked At (UTC)</dt>
                  <dd className="tabular-nums text-on-surface">
                    {new Date(data.timestamp).toISOString()}
                  </dd>
                </div>
              </dl>
            ) : null}
          </div>
        </section>
      </div>
    </div>
  );
}
