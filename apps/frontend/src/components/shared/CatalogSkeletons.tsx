export function CatalogGridSkeleton({ count = 8 }: { count?: number }) {
  return (
    <div
      role="status"
      aria-label="Loading products"
      className="grid grid-cols-1 gap-x-6 gap-y-10 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4"
    >
      {Array.from({ length: count }).map((_, idx) => (
        <div key={idx} className="flex flex-col gap-3">
          <div className="boutique-shimmer aspect-[3/4] w-full rounded-2xl" />
          <div className="flex items-center justify-between gap-3 px-0.5">
            <div className="boutique-shimmer h-4 w-3/5 rounded-full" />
            <div className="boutique-shimmer h-3.5 w-1/4 rounded-full" />
          </div>
          <div className="boutique-shimmer h-3 w-2/5 rounded-full" />
        </div>
      ))}
    </div>
  );
}

export function HangingRailSkeleton() {
  return (
    <div
      role="status"
      aria-label="Loading hanging rail collection"
      className="mx-auto w-full overflow-hidden rounded-[28px] bg-gradient-to-b from-[#FAF9F7] via-[#FFFFFF] to-[#F7F6F4] pt-10 pb-10 sm:pt-12"
    >
      {/* Brushed Chrome Rod */}
      <div
        aria-hidden="true"
        className="mx-auto flex max-w-[1340px] items-center px-4 sm:px-8"
      >
        <div className="h-6 w-3.5 shrink-0 rounded-full bg-[#C4CAD4]" />
        <div className="rail-rod-3d h-[9px] flex-1" />
        <div className="h-6 w-3.5 shrink-0 rounded-full bg-[#C4CAD4]" />
      </div>

      {/* Hanging Silhouette Shimmer Placeholders */}
      <div className="mx-auto mt-6 flex h-[350px] max-w-[1100px] items-start justify-center gap-6 px-6 sm:h-[390px] sm:gap-10">
        {[0.84, 0.92, 1, 0.92, 0.84].map((scale, idx) => (
          <div
            key={idx}
            style={{ transform: `scale(${scale})` }}
            className={`flex flex-col items-center ${
              idx === 0 || idx === 4 ? 'hidden sm:flex' : 'flex'
            }`}
          >
            <div className="h-7 w-20 rounded-t-full border-t-4 border-[#B8A89A]/60" />
            <div className="boutique-shimmer -mt-2 h-[250px] w-[140px] rounded-2xl sm:h-[290px] sm:w-[175px]" />
          </div>
        ))}
      </div>

      <div className="mx-auto mt-4 flex max-w-[320px] flex-col items-center gap-2.5 px-4">
        <div className="boutique-shimmer h-3 w-24 rounded-full" />
        <div className="boutique-shimmer h-6 w-52 rounded-full" />
        <div className="boutique-shimmer h-4 w-28 rounded-full" />
      </div>
    </div>
  );
}

export function ShoesWallSkeleton() {
  return (
    <div
      role="status"
      aria-label="Loading footwear wall"
      className="boutique-wall-stage overflow-hidden rounded-[28px] border border-[#E5E1D8] px-4 py-7 sm:px-8 sm:py-9 lg:px-10"
    >
      <div className="mb-8 flex items-center justify-between border-b border-[#DED9CE] pb-4">
        <div className="boutique-shimmer h-3.5 w-52 rounded-full" />
        <div className="boutique-shimmer h-3.5 w-36 rounded-full" />
      </div>

      <div className="flex flex-col gap-12">
        {[0, 1].map((row) => (
          <div key={row} className="flex flex-col">
            <div className="grid grid-cols-2 gap-5 px-4 sm:grid-cols-3 lg:grid-cols-5">
              {Array.from({ length: 5 }).map((_, col) => (
                <div
                  key={col}
                  className={`flex h-[175px] items-end justify-center pb-2 ${
                    col >= 3 ? 'hidden lg:flex' : col >= 2 ? 'hidden sm:flex' : 'flex'
                  }`}
                >
                  <div className="boutique-shimmer h-28 w-36 rounded-2xl" />
                </div>
              ))}
            </div>
            <div aria-hidden="true" className="shoe-shelf-plank-wrap">
              <div className="shoe-shelf-top-plane" />
              <div className="shoe-shelf-front-edge" />
            </div>
            <div className="mt-4 grid grid-cols-2 gap-5 px-4 sm:grid-cols-3 lg:grid-cols-5">
              {Array.from({ length: 5 }).map((_, col) => (
                <div
                  key={col}
                  className={`flex flex-col gap-1.5 ${
                    col >= 3 ? 'hidden lg:flex' : col >= 2 ? 'hidden sm:flex' : 'flex'
                  }`}
                >
                  <div className="boutique-shimmer h-3.5 w-3/4 rounded-full" />
                  <div className="boutique-shimmer h-3 w-1/2 rounded-full" />
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function AccessoriesAlcovesSkeleton() {
  return (
    <div
      role="status"
      aria-label="Loading accessories gallery"
      className="boutique-wall-stage overflow-hidden rounded-[28px] border border-[#E5E1D8] px-4 py-7 sm:px-8 sm:py-9 lg:px-10"
    >
      <div className="mb-8 flex items-center justify-between border-b border-[#DED9CE] pb-4">
        <div className="boutique-shimmer h-3.5 w-52 rounded-full" />
        <div className="boutique-shimmer h-3.5 w-36 rounded-full" />
      </div>

      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 sm:gap-5 lg:grid-cols-5 lg:gap-6">
        {Array.from({ length: 10 }).map((_, idx) => (
          <div key={idx} className="flex flex-col gap-3">
            <div className="alcove-niche-3d flex aspect-[4/5] w-full flex-col justify-between overflow-hidden rounded-2xl border border-[#D4CFC4]">
              <div className="flex flex-1 items-end justify-center p-6">
                <div className="boutique-shimmer h-32 w-24 rounded-2xl opacity-75" />
              </div>
              <div aria-hidden="true" className="w-full shrink-0">
                <div className="alcove-plinth-top" />
                <div className="alcove-plinth-front" />
              </div>
            </div>
            <div className="boutique-shimmer h-3.5 w-3/4 rounded-full" />
            <div className="boutique-shimmer h-3 w-1/2 rounded-full" />
          </div>
        ))}
      </div>
    </div>
  );
}

export function ProductDetailSkeleton() {
  return (
    <div
      role="status"
      aria-label="Loading product details"
      className="mx-auto max-w-[1440px] px-4 py-10 sm:px-8 lg:px-12 lg:py-12"
    >
      <div className="grid grid-cols-1 items-start gap-10 lg:grid-cols-12 lg:gap-14">
        <div className="boutique-shimmer aspect-[3/4] w-full rounded-2xl lg:col-span-7" />
        <div className="flex flex-col gap-5 lg:col-span-5">
          <div className="boutique-shimmer h-3.5 w-28 rounded-full" />
          <div className="boutique-shimmer h-10 w-4/5 rounded-xl" />
          <div className="boutique-shimmer h-7 w-1/3 rounded-xl" />
          <div className="space-y-2 pt-2">
            <div className="boutique-shimmer h-3.5 w-full rounded-full" />
            <div className="boutique-shimmer h-3.5 w-5/6 rounded-full" />
            <div className="boutique-shimmer h-3.5 w-2/3 rounded-full" />
          </div>
          <div className="grid grid-cols-5 gap-2 pt-4">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="boutique-shimmer h-11 rounded-xl" />
            ))}
          </div>
          <div className="boutique-shimmer mt-2 h-12 w-full rounded-full" />
        </div>
      </div>
    </div>
  );
}

export function CartPageSkeleton() {
  return (
    <div
      role="status"
      aria-label="Revalidating live product prices and stock"
      className="grid grid-cols-1 items-start gap-10 lg:grid-cols-12 lg:gap-14"
    >
      <div className="flex flex-col divide-y divide-outline border-t border-b border-outline lg:col-span-8">
        {[0, 1].map((row) => (
          <div key={row} className="grid grid-cols-1 items-center gap-6 py-6 sm:grid-cols-12">
            <div className="flex items-start gap-3 sm:col-span-4">
              <div className="boutique-shimmer mt-2 h-4 w-4 rounded" />
              <div className="boutique-shimmer aspect-[3/4] w-28 rounded-xl sm:w-full sm:max-w-[140px]" />
            </div>
            <div className="flex flex-col gap-3 sm:col-span-8">
              <div className="boutique-shimmer h-3.5 w-28 rounded-full" />
              <div className="boutique-shimmer h-6 w-3/4 rounded-lg" />
              <div className="boutique-shimmer h-4 w-1/3 rounded-full" />
              <div className="boutique-shimmer mt-2 h-10 w-32 rounded-full" />
            </div>
          </div>
        ))}
      </div>
      <div className="flex flex-col gap-4 rounded-2xl bg-surface p-6 lg:col-span-4">
        <div className="boutique-shimmer h-6 w-40 rounded-lg" />
        <div className="boutique-shimmer h-4 w-full rounded-full" />
        <div className="boutique-shimmer h-4 w-5/6 rounded-full" />
        <div className="boutique-shimmer mt-2 h-8 w-1/2 rounded-lg" />
        <div className="boutique-shimmer mt-2 h-12 w-full rounded-full" />
      </div>
    </div>
  );
}

export function CheckoutPageSkeleton() {
  return (
    <div
      role="status"
      aria-label="Validating live inventory and garment prices"
      className="grid grid-cols-1 items-start gap-10 lg:grid-cols-12 lg:gap-14"
    >
      <div className="flex flex-col gap-6 lg:col-span-7">
        <div className="boutique-shimmer h-7 w-48 rounded-lg" />
        <div className="boutique-shimmer h-36 w-full rounded-2xl" />
        <div className="boutique-shimmer h-7 w-44 rounded-lg" />
        <div className="boutique-shimmer h-28 w-full rounded-2xl" />
      </div>
      <div className="flex flex-col gap-4 rounded-2xl bg-surface p-6 lg:col-span-5">
        <div className="boutique-shimmer h-6 w-40 rounded-lg" />
        {[0, 1].map((i) => (
          <div key={i} className="flex items-center gap-3">
            <div className="boutique-shimmer h-16 w-14 rounded-xl" />
            <div className="flex-1 space-y-2">
              <div className="boutique-shimmer h-4 w-3/4 rounded-full" />
              <div className="boutique-shimmer h-3.5 w-1/3 rounded-full" />
            </div>
          </div>
        ))}
        <div className="boutique-shimmer mt-2 h-12 w-full rounded-full" />
      </div>
    </div>
  );
}
