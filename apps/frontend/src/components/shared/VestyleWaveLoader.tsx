interface VestyleWaveLoaderProps {
  label?: string;
  size?: 'md' | 'lg';
  tone?: 'light' | 'dark';
  showLogo?: boolean;
}

const LETTERS = ['V', 'E', 'S', 'T', 'Y', 'L', 'E'] as const;

export function VestyleWaveLoader({
  label,
  size = 'md',
  tone = 'light',
  showLogo = true,
}: VestyleWaveLoaderProps) {
  const isDark = tone === 'dark';
  const letterSizeClass =
    size === 'lg'
      ? 'text-[26px] sm:text-[32px]'
      : 'text-[20px] sm:text-[24px]';
  const logoSizeClass =
    size === 'lg' ? 'h-12 w-12 sm:h-14 sm:w-14' : 'h-9 w-9 sm:h-10 sm:w-10';

  return (
    <div className="flex flex-col items-center justify-center gap-3.5 text-center select-none">
      {showLogo ? (
        <img
          src={
            isDark
              ? '/images/brand/vestyle-logo-light.png'
              : '/images/brand/vestyle-logo.png'
          }
          alt=""
          width={56}
          height={56}
          aria-hidden="true"
          className={`vestyle-logo-float object-contain ${logoSizeClass}`}
        />
      ) : null}

      <div
        aria-hidden="true"
        className={`inline-flex items-baseline gap-[0.26em] font-headline font-bold uppercase tracking-[0.04em] ${letterSizeClass} ${
          isDark ? 'text-white' : 'text-on-surface'
        }`}
      >
        {LETTERS.map((char, index) => (
          <span
            key={`${char}-${index}`}
            className="vestyle-wave-letter inline-block"
            style={{ animationDelay: `${index * 55}ms` }}
          >
            {char}
          </span>
        ))}
      </div>

      <div
        aria-hidden="true"
        className={`h-[1.5px] w-28 overflow-hidden rounded-full ${
          isDark ? 'bg-white/15' : 'bg-outline'
        }`}
      >
        <div
          className={`boutique-shimmer h-full w-full ${
            isDark ? 'bg-white/85' : 'bg-primary'
          }`}
        />
      </div>

      {label ? (
        <span
          className={`text-[12px] font-medium tracking-[0.02em] ${
            isDark ? 'text-white/70' : 'text-on-surface-variant'
          }`}
        >
          {label}
        </span>
      ) : null}
    </div>
  );
}
