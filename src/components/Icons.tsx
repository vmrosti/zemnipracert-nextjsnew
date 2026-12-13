import { useId, type SVGProps } from 'react';

type P = SVGProps<SVGSVGElement> & { size?: number };

export function FacebookIcon({ size = 20, ...p }: P) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" {...p}>
      <path d="M13.5 21.95v-7.7h2.6l.4-3h-3V9.33c0-.87.24-1.46 1.49-1.46h1.6V5.18a21.4 21.4 0 0 0-2.33-.12c-2.3 0-3.88 1.4-3.88 3.98v2.21H7.77v3h2.61v7.7A10 10 0 1 1 22 12a10 10 0 0 1-8.5 9.95Z" />
    </svg>
  );
}

export function InstagramIcon({ size = 20, ...p }: P) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" aria-hidden="true" {...p}>
      <rect x="3" y="3" width="18" height="18" rx="5" />
      <circle cx="12" cy="12" r="4.1" />
      <circle cx="17.4" cy="6.6" r="1.1" fill="currentColor" stroke="none" />
    </svg>
  );
}

/**
 * Monogram RT z loga (LogoNEW.png) – vektorová verze s ocelovým přechodem.
 * Rám tvoří písmeno R, uvnitř je T.
 */
export function LogoMark({ size = 48, ...p }: P) {
  const gid = `rt-steel-${useId().replace(/:/g, '')}`;
  return (
    <svg width={size} height={Math.round(size * 0.8)} viewBox="0 0 600 480" aria-hidden="true" {...p}>
      <defs>
        <linearGradient id={gid} x1="0" y1="0" x2="0.15" y2="1">
          <stop offset="0" stopColor="#f6f7f8" />
          <stop offset="0.42" stopColor="#c3c8cc" />
          <stop offset="0.55" stopColor="#8a9095" />
          <stop offset="1" stopColor="#dfe2e5" />
        </linearGradient>
      </defs>
      <path
        d="M40 40 H520 L568 88 V176 L470 270 L560 440 H218 L40 340 Z"
        fill="none"
        stroke={`url(#${gid})`}
        strokeWidth="62"
        strokeMiterlimit="10"
      />
      <path d="M132 118 H440 L476 152 L440 186 H334 V378 H246 V186 H132 Z" fill={`url(#${gid})`} />
    </svg>
  );
}
