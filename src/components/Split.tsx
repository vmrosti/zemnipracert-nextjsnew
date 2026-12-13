import { Fragment, type CSSProperties } from 'react';

/** Rozdělí text na slova pro animaci odkrytí (styl `.split` v globals.css). */
export function Words({ text, start = 0, className }: { text: string; start?: number; className?: string }) {
  const words = text.split(' ');
  return (
    <>
      {words.map((w, i) => (
        <Fragment key={`${w}-${i}`}>
          <span className={`w${className ? ` ${className}` : ''}`}>
            <span style={{ '--i': start + i } as CSSProperties}>{w}</span>
          </span>
          {i < words.length - 1 ? ' ' : ''}
        </Fragment>
      ))}
    </>
  );
}

/** Rozdělí text na písmena (hero nadpis). */
export function Chars({ text, start = 0 }: { text: string; start?: number }) {
  return (
    <span className="chars" aria-label={text}>
      {Array.from(text).map((c, i) => (
        <span key={i} aria-hidden="true" style={{ '--i': start + i } as CSSProperties}>
          {c === ' ' ? ' ' : c}
        </span>
      ))}
    </span>
  );
}
