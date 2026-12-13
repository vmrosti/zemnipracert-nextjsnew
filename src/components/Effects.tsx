'use client';

import { usePathname } from 'next/navigation';
import { useEffect, useRef } from 'react';

const MAGNETIC = '.btn--primary, .btn--lg, .header-cta, .site-footer__phone, .stack__arrow, .menu-toggle';
const HOVER = 'a, button, summary, label, [data-cursor]';

/** Vlastní kurzor, magnetická tlačítka a odkrývání prvků při najetí do obrazu. */
export default function Effects() {
  const dot = useRef<HTMLDivElement>(null);
  const ring = useRef<HTMLDivElement>(null);
  const label = useRef<HTMLSpanElement>(null);
  const pathname = usePathname();

  // odkrývání ([data-reveal] → .is-in)
  useEffect(() => {
    const els = document.querySelectorAll<HTMLElement>('[data-reveal]:not(.is-in)');
    if (!('IntersectionObserver' in window)) {
      els.forEach((el) => el.classList.add('is-in'));
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) {
            e.target.classList.add('is-in');
            io.unobserve(e.target);
          }
        }
      },
      { rootMargin: '0px 0px -12% 0px' },
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [pathname]);

  // kurzor + magnet (jen myš)
  useEffect(() => {
    if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    document.documentElement.classList.add('has-cursor');
    let x = -100,
      y = -100,
      rx = -100,
      ry = -100,
      raf = 0;
    let mag: HTMLElement | null = null;

    const loop = () => {
      rx += (x - rx) * 0.18;
      ry += (y - ry) * 0.18;
      if (dot.current) dot.current.style.transform = `translate3d(${x}px, ${y}px, 0)`;
      if (ring.current) ring.current.style.transform = `translate3d(${rx}px, ${ry}px, 0)`;
      raf = Math.abs(x - rx) + Math.abs(y - ry) > 0.1 ? requestAnimationFrame(loop) : 0;
    };

    const onMove = (e: PointerEvent) => {
      x = e.clientX;
      y = e.clientY;
      if (!raf) raf = requestAnimationFrame(loop);
      document.documentElement.classList.add('cursor-on');

      const t = e.target as Element | null;
      const h = t?.closest?.(HOVER) as HTMLElement | null;
      const r = ring.current;
      if (r) {
        r.classList.toggle('is-hover', !!h);
        const isTel = !!h && h.getAttribute('href')?.startsWith('tel:');
        r.classList.toggle('is-label', isTel);
        if (label.current) label.current.textContent = isTel ? 'Volat' : '';
      }

      if (reduced) return;
      const m = t?.closest?.(MAGNETIC) as HTMLElement | null;
      if (mag && mag !== m) {
        mag.style.transform = '';
        mag = null;
      }
      if (m) {
        const b = m.getBoundingClientRect();
        const dx = e.clientX - (b.left + b.width / 2);
        const dy = e.clientY - (b.top + b.height / 2);
        m.style.transform = `translate(${dx * 0.22}px, ${dy * 0.32}px)`;
        mag = m;
      }
    };
    const onLeave = () => document.documentElement.classList.remove('cursor-on');
    const onDown = () => ring.current?.classList.add('is-down');
    const onUp = () => ring.current?.classList.remove('is-down');

    window.addEventListener('pointermove', onMove, { passive: true });
    document.addEventListener('pointerleave', onLeave);
    window.addEventListener('pointerdown', onDown);
    window.addEventListener('pointerup', onUp);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('pointermove', onMove);
      document.removeEventListener('pointerleave', onLeave);
      window.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointerup', onUp);
      document.documentElement.classList.remove('has-cursor', 'cursor-on');
    };
  }, []);

  return (
    <>
      <div ref={ring} className="cursor-ring" aria-hidden="true">
        <span ref={label} />
      </div>
      <div ref={dot} className="cursor-dot" aria-hidden="true" />
    </>
  );
}
