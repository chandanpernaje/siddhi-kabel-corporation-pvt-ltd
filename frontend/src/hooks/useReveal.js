import { useEffect, useRef, useState } from 'react';

/**
 * Scroll-triggered entrance reveal hook using IntersectionObserver.
 * Reveals elements immediately when already inside/above the viewport,
 * and triggers right as off-screen sections enter the screen while scrolling.
 */
export default function useReveal(threshold = 0.08) {
  const ref = useRef(null);
  const [revealed, setRevealed] = useState(() => typeof window === 'undefined');

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    const el = ref.current;
    if (!el || !('IntersectionObserver' in window)) {
      setRevealed(true);
      return undefined;
    }

    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      setRevealed(true);
      return undefined;
    }

    let settled = false;
    const show = () => {
      if (settled) return;
      settled = true;
      setRevealed(true);
    };

    const checkPosition = () => {
      const rect = el.getBoundingClientRect();
      // Already visible or scrolled past above viewport
      if (rect.top < window.innerHeight * 0.94) {
        show();
        return true;
      }
      return false;
    };

    if (checkPosition()) return undefined;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting || entry.boundingClientRect.top < 0)) {
          show();
          observer.disconnect();
        }
      },
      { threshold, rootMargin: '0px 0px -32px 0px' }
    );

    observer.observe(el);

    // Safety check in case user jumps straight down past an element
    const onScroll = () => {
      if (checkPosition()) {
        observer.disconnect();
        window.removeEventListener('scroll', onScroll);
      }
    };
    window.addEventListener('scroll', onScroll, { passive: true });

    return () => {
      observer.disconnect();
      window.removeEventListener('scroll', onScroll);
    };
  }, [threshold]);

  return [ref, revealed];
}
