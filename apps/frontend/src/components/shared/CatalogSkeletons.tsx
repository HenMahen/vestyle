import { VestyleWaveLoader } from '@/components/shared/VestyleWaveLoader';

function VestyleLoadingStage({
  ariaLabel,
  minHeightClass = 'min-h-[420px]',
  stageClass = 'bg-surface-container-lowest',
}: {
  ariaLabel: string;
  minHeightClass?: string;
  stageClass?: string;
}) {
  return (
    <div
      role="status"
      aria-label={ariaLabel}
      className={`flex w-full items-center justify-center rounded-[28px] px-6 py-16 ${minHeightClass} ${stageClass}`}
    >
      <VestyleWaveLoader size="lg" />
    </div>
  );
}

export function CatalogGridSkeleton({ count }: { count?: number } = {}) {
  void count;
  return (
    <VestyleLoadingStage
      ariaLabel="Loading products"
      minHeightClass="min-h-[400px]"
    />
  );
}

export function HangingRailSkeleton() {
  return (
    <VestyleLoadingStage
      ariaLabel="Loading hanging rail collection"
      minHeightClass="min-h-[480px] sm:min-h-[540px]"
      stageClass="bg-gradient-to-b from-[#FAF9F7] via-[#FFFFFF] to-[#F7F6F4]"
    />
  );
}

export function ShoesWallSkeleton() {
  return (
    <VestyleLoadingStage
      ariaLabel="Loading footwear collection"
      minHeightClass="min-h-[520px]"
      stageClass="boutique-wall-stage border border-[#E5E1D8]"
    />
  );
}

export function AccessoriesAlcovesSkeleton() {
  return (
    <VestyleLoadingStage
      ariaLabel="Loading accessories gallery"
      minHeightClass="min-h-[520px]"
      stageClass="boutique-wall-stage border border-[#E5E1D8]"
    />
  );
}

export function ProductDetailSkeleton() {
  return (
    <div className="mx-auto max-w-[1440px] px-4 py-10 sm:px-8 lg:px-12 lg:py-12">
      <VestyleLoadingStage
        ariaLabel="Loading product details"
        minHeightClass="min-h-[520px]"
      />
    </div>
  );
}

export function CartPageSkeleton() {
  return (
    <VestyleLoadingStage
      ariaLabel="Revalidating live product prices and stock"
      minHeightClass="min-h-[360px]"
    />
  );
}

export function CheckoutPageSkeleton() {
  return (
    <VestyleLoadingStage
      ariaLabel="Validating live inventory and garment prices"
      minHeightClass="min-h-[380px]"
    />
  );
}
