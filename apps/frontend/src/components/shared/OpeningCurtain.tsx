import { useEffect, useState } from 'react';

const SESSION_KEY = 'vestyle_editorial_intro_seen';

const LOGO_HOOK_PATH =
  'M256.0,27.0L268.0,28.7L280.0,34.7L289.3,44.0L295.3,56.0L296.4,61.0L296.9,70.0L296.3,76.0L293.5,85.0L290.3,91.0L285.3,97.0L265.0,113.2L263.1,119.0L263.0,131.0L265.0,133.2L302.6,150.0L300.2,166.0L299.0,166.4L255.0,146.0L211.0,166.5L208.5,158.0L208.0,150.1L247.0,132.4L247.6,116.0L250.7,106.0L257.0,98.6L273.0,86.7L276.2,83.0L279.3,77.0L280.4,73.0L280.6,66.0L280.1,62.0L277.4,55.0L273.0,49.5L268.0,45.7L263.0,43.5L258.0,42.5L247.0,43.7L238.1,49.0L232.6,56.0L230.7,61.0L229.4,69.0L226.0,73.3L223.0,74.4L220.0,74.4L217.0,73.1L214.5,70.0L213.7,64.0L215.8,54.0L219.7,46.0L225.0,39.4L232.0,33.7L240.0,29.7L248.0,27.6L256.0,27.0Z';

const LOGO_LEFT_LAPEL_PATH =
  'M194.0,146.7L195.0,146.2L195.6,147.0L199.6,169.0L249.4,337.0L249.4,341.0L243.0,361.7L167.1,251.0L167.2,250.0L190.9,226.0L190.7,225.0L160.0,211.2L158.6,210.0L158.8,209.0L172.0,164.2L194.0,146.7Z';

const LOGO_RIGHT_LAPEL_PATH =
  'M315.0,146.8L316.0,146.4L338.2,164.0L351.3,208.0L351.7,210.0L350.7,211.0L319.7,225.0L319.6,226.0L343.0,249.5L343.4,251.0L248.0,389.2L248.6,384.0L261.7,336.0L311.3,168.0L315.0,146.8Z';

const LOGO_LEFT_OUTER_PATH =
  'M154.0,174.9L156.0,174.1L156.6,175.0L144.8,217.0L171.3,229.0L152.9,248.0L152.1,250.0L238.2,376.0L229.3,410.0L225.3,422.0L223.2,427.0L222.0,427.9L99.1,218.0L71.0,230.7L66.5,236.0L65.7,243.0L69.0,248.6L74.0,251.3L106.0,251.8L114.1,266.0L114.0,267.6L78.0,267.6L68.0,266.1L62.0,263.3L56.9,259.0L52.7,253.0L50.8,248.0L49.8,239.0L51.9,230.0L56.0,223.2L62.0,217.7L154.0,174.9Z';

const LOGO_RIGHT_OUTER_PATH =
  'M354.0,173.7L449.0,217.9L456.3,225.0L459.5,231.0L461.3,239.0L460.2,248.0L458.1,253.0L454.0,258.7L447.0,264.2L442.0,266.3L433.0,267.6L396.0,267.1L405.0,251.5L437.0,251.1L442.3,248.0L445.1,243.0L445.3,239.0L444.4,236.0L440.0,230.9L414.0,218.9L412.0,218.0L411.0,218.5L296.2,415.0L256.2,483.0L255.0,483.6L228.8,438.0L358.4,250.0L358.0,248.0L339.5,229.0L365.5,217.0L365.3,214.0L353.6,175.0L354.0,173.7Z';

export function OpeningCurtain() {
  const [phase, setPhase] = useState<'visible' | 'leaving' | 'done'>(() => {
    if (typeof window === 'undefined') return 'done';
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      return 'done';
    }
    try {
      if (window.sessionStorage.getItem(SESSION_KEY) === '1') {
        return 'done';
      }
    } catch {
      // Ignore storage access restrictions
    }
    return 'visible';
  });

  const [isTabVisible, setIsTabVisible] = useState<boolean>(
    () => typeof document === 'undefined' || document.visibilityState === 'visible',
  );

  useEffect(() => {
    if (phase === 'done') return;

    // Pre-warm primary hero image behind the white intro canvas
    const preloadImg = new Image();
    preloadImg.src = '/images/hero-model-light.webp?v=webp1';

    let leaveTimer: number | undefined;
    let doneTimer: number | undefined;

    const startTimers = () => {
      if (leaveTimer !== undefined) return;

      leaveTimer = window.setTimeout(() => {
        setPhase('leaving');
        try {
          window.sessionStorage.setItem(SESSION_KEY, '1');
        } catch {
          // Ignore storage access restrictions
        }
      }, 1650);

      doneTimer = window.setTimeout(() => {
        setPhase('done');
      }, 2110);
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        setIsTabVisible(true);
        startTimers();
      }
    };

    if (document.visibilityState === 'visible') {
      startTimers();
    } else {
      document.addEventListener('visibilitychange', handleVisibilityChange);
    }

    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      if (leaveTimer !== undefined) window.clearTimeout(leaveTimer);
      if (doneTimer !== undefined) window.clearTimeout(doneTimer);
    };
    // Run once on mount so transitioning to 'leaving' never cancels doneTimer.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (phase === 'done') {
    return null;
  }

  return (
    <div
      aria-hidden="true"
      className={`opening-curtain fixed inset-0 z-[200] flex flex-col items-center justify-center bg-[#FFFFFF] px-6 text-[#141416] ${
        phase === 'leaving' ? 'is-leaving pointer-events-none' : ''
      }`}
    >
      {isTabVisible ? (
        <div className="flex flex-col items-center justify-center gap-5 select-none">
          <svg
            viewBox="0 0 512 512"
            width={148}
            height={148}
            fill="#141416"
            className="opening-logo-lock h-32 w-32 overflow-visible sm:h-40 sm:w-40"
          >
            <path d={LOGO_HOOK_PATH} className="opening-part-hook" />
            <path d={LOGO_LEFT_LAPEL_PATH} className="opening-part-left-inner" />
            <path d={LOGO_RIGHT_LAPEL_PATH} className="opening-part-right-inner" />
            <path d={LOGO_LEFT_OUTER_PATH} className="opening-part-left-outer" />
            <path d={LOGO_RIGHT_OUTER_PATH} className="opening-part-right-outer" />
          </svg>

          <span className="opening-wordmark-reveal font-headline text-[20px] font-bold uppercase tracking-[0.26em] text-[#141416] sm:text-[24px]">
            VESTYLE
          </span>
        </div>
      ) : null}
    </div>
  );
}
