import Image from 'next/image';
import type { ReactNode } from 'react';
import Breadcrumbs from './Breadcrumbs';

/**
 * Hlavička podstránek: tmavá plocha s technickou mřížkou a hloubkovým měřítkem.
 * S obrázkem se fotka zobrazí vpravo v ostrém ořezu, bez obrázku je hero čistě typografické.
 */
export default function PageHero({
  title,
  lead,
  crumbs,
  image,
  imageAlt = '',
  kicker,
  children,
}: {
  title: ReactNode;
  lead: string;
  crumbs: { name: string; path: string }[];
  image?: string;
  imageAlt?: string;
  kicker?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <section className={`page-hero theme-light${image ? ' page-hero--image' : ''}`}>
      {image && (
        <div className="page-hero__media">
          <Image src={image} alt={imageAlt} fill priority fetchPriority="high" sizes="(max-width: 900px) 100vw, 50vw" quality={85} />
        </div>
      )}
      <div className="wrap page-hero__inner">
        <Breadcrumbs items={crumbs} />
        {kicker && <p className="kicker">{kicker}</p>}
        <h1 className="page-hero__title">{title}</h1>
        <p className="page-hero__lead">{lead}</p>
        {children}
      </div>
      <div className="depth-ruler" aria-hidden="true">
        {[0, 1, 2, 3, 4, 5, 6].map((m) => (
          <span key={m}>{m}</span>
        ))}
      </div>
    </section>
  );
}
