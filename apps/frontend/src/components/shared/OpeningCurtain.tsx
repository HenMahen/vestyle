import { useCallback, useEffect, useRef, useState } from 'react';
import { VestyleWaveLoader } from '@/components/shared/VestyleWaveLoader';

const SESSION_KEY = 'vestyle_editorial_intro_seen';
const INTRO_VIDEO_SRC = '/videos/intro.mp4';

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

  const [videoFailed, setVideoFailed] = useState(false);
  const doneTimerRef = useRef<number | null>(null);
  const hasBegunLeavingRef = useRef(false);

  const startLeaving = useCallback(() => {
    if (hasBegunLeavingRef.current) return;
    hasBegunLeavingRef.current = true;
    setPhase('leaving');
    try {
      window.sessionStorage.setItem(SESSION_KEY, '1');
    } catch {
      // Ignore storage access restrictions
    }
    doneTimerRef.current = window.setTimeout(() => {
      setPhase('done');
    }, 520);
  }, []);

  useEffect(() => {
    if (phase === 'done') return;

    // Pre-warm primary hero image behind the white intro canvas
    const preloadImg = new Image();
    preloadImg.src = '/images/hero-model-light.webp?v=webp1';

    // Safety fallback so intro can never stall if autoplay is blocked or slow
    const safetyTimer = window.setTimeout(() => {
      startLeaving();
    }, 7500);

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        startLeaving();
      }
    }
    window.addEventListener('keydown', onKeyDown);

    return () => {
      window.clearTimeout(safetyTimer);
      if (doneTimerRef.current !== null) {
        window.clearTimeout(doneTimerRef.current);
      }
      window.removeEventListener('keydown', onKeyDown);
    };
    // Run once on mount for the initial session intro lifecycle.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!videoFailed || phase !== 'visible') return;
    const fallbackTimer = window.setTimeout(() => {
      startLeaving();
    }, 1050);
    return () => window.clearTimeout(fallbackTimer);
  }, [videoFailed, phase, startLeaving]);

  if (phase === 'done') {
    return null;
  }

  return (
    <div
      role="presentation"
      className={`opening-curtain fixed inset-0 z-[200] flex flex-col items-center justify-center bg-[#FFFFFF] px-6 text-[#141416] ${
        phase === 'leaving' ? 'is-leaving pointer-events-none' : ''
      }`}
    >
      {!videoFailed ? (
        <div className="flex flex-col items-center justify-center gap-4">
          <video
            src={INTRO_VIDEO_SRC}
            autoPlay
            muted
            playsInline
            preload="auto"
            onEnded={startLeaving}
            onError={() => setVideoFailed(true)}
            className="h-auto max-h-[60dvh] w-full max-w-[380px] object-contain mix-blend-multiply sm:max-w-[480px]"
          />
          <span className="opening-wordmark-reveal font-headline text-[18px] font-bold uppercase tracking-[0.28em] text-[#141416] sm:text-[22px]">
            VESTYLE
          </span>
        </div>
      ) : (
        <VestyleWaveLoader size="lg" tone="light" />
      )}

      <button
        type="button"
        onClick={startLeaving}
        aria-label="Skip opening intro"
        className="press-scale fixed right-6 bottom-6 z-[210] inline-flex min-h-11 items-center gap-1.5 rounded-full border border-outline bg-white/90 px-4 py-2 text-[12px] font-medium text-on-surface-variant transition-colors duration-150 hover:border-on-surface hover:text-on-surface sm:right-8 sm:bottom-8"
      >
        <span>Skip</span>
        <span
          className="material-symbols-outlined text-[16px]"
          aria-hidden="true"
        >
          arrow_forward
        </span>
      </button>
    </div>
  );
}
