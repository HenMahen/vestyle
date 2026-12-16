import { useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { VestyleWaveLoader } from '@/components/shared/VestyleWaveLoader';

type TransitionPhase = 'idle' | 'active' | 'leaving';

export function RouteTransitionCurtain() {
  const location = useLocation();
  const prevPathRef = useRef(location.pathname);
  const [phase, setPhase] = useState<TransitionPhase>('idle');

  useEffect(() => {
    if (prevPathRef.current === location.pathname) {
      return;
    }
    prevPathRef.current = location.pathname;

    // Reset viewport scroll cleanly at the start of every new route
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'auto' });
    }

    if (
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    ) {
      setPhase('idle');
      return;
    }

    setPhase('active');

    const leaveTimer = window.setTimeout(() => {
      setPhase('leaving');
    }, 220);

    const doneTimer = window.setTimeout(() => {
      setPhase('idle');
    }, 460);

    return () => {
      window.clearTimeout(leaveTimer);
      window.clearTimeout(doneTimer);
    };
  }, [location.pathname]);

  if (phase === 'idle') {
    return null;
  }

  return (
    <div
      aria-hidden="true"
      className={`route-transition-curtain fixed inset-0 z-[180] flex items-center justify-center bg-surface-container-lowest/96 px-6 ${
        phase === 'leaving' ? 'is-leaving pointer-events-none' : ''
      }`}
    >
      <VestyleWaveLoader size="lg" />
    </div>
  );
}
