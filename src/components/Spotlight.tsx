'use client';

import { useEffect } from 'react';

/** Karty, na kterých se pod kurzorem rozsvítí jemné světlo (styl v globals.css – `--mx`, `--my`). */
const SELECTOR = [
  '.counters > div',
  '.process li',
  '.faq details',
  '.service-card',
  '.machine-card',
  '.notes > div',
  '.principles li',
  '.project-tile',
  '.spec-grid > div',
  '.contact__form',
  '.aside-card',
].join(',');

export default function Spotlight() {
  useEffect(() => {
    if (window.matchMedia('(hover: none)').matches) return;
    const onMove = (e: PointerEvent) => {
      const el = (e.target as Element | null)?.closest?.(SELECTOR) as HTMLElement | null;
      if (!el) return;
      const r = el.getBoundingClientRect();
      el.style.setProperty('--mx', `${e.clientX - r.left}px`);
      el.style.setProperty('--my', `${e.clientY - r.top}px`);
    };
    document.addEventListener('pointermove', onMove, { passive: true });
    return () => document.removeEventListener('pointermove', onMove);
  }, []);
  return null;
}
