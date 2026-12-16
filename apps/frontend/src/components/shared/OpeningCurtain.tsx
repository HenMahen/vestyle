import { useEffect, useState } from 'react';

const SESSION_KEY = 'vestyle_editorial_intro_seen';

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

  useEffect(() => {
    if (phase === 'done') return;

    // Pre-warm the primary hero image behind the curtain so first paint is ready.
    const preloadImg = new Image();
    preloadImg.src = '/images/hero-model-light.webp?v=webp1';

    const leaveTimer = window.setTimeout(() => {
      setPhase('leaving');
      try {
        window.sessionStorage.setItem(SESSION_KEY, '1');
      } catch {
        // Ignore storage access restrictions
      }
    }, 760);

    const doneTimer = window.setTimeout(() => {
      setPhase('done');
    }, 1420);

    return () => {
      window.clearTimeout(leaveTimer);
      window.clearTimeout(doneTimer);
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
      className={`opening-curtain fixed inset-0 z-[200] flex flex-col items-center justify-center bg-[#121215] px-6 text-white ${
        phase === 'leaving' ? 'is-leaving pointer-events-none' : ''
      }`}
    >
      <div className="flex flex-col items-center gap-5 text-center">
        <span className="opening-wordmark-reveal font-headline text-[30px] font-bold uppercase tracking-[0.24em] text-white sm:text-[40px]">
          VESTYLE
        </span>

        <div className="h-[1px] w-44 overflow-hidden bg-white/15 sm:w-56">
          <div className="opening-hairline-fill h-full w-full bg-white/90" />
        </div>

        <span className="font-serif-editorial text-[15px] italic tracking-[0.06em] text-white/60">
          Contemporary Editorial Wardrobe
        </span>
      </div>
    </div>
  );
}
