import Link from 'next/link';
import AreaMap from '@/components/AreaMap';
import ContactSection from '@/components/ContactSection';
import JsonLd from '@/components/JsonLd';
import PageHero from '@/components/PageHero';
import { areas, distanceKm } from '@/content/areas';
import { breadcrumbSchema, pageMetadata } from '@/lib/seo';

const crumbs = [{ name: 'Kde pracujeme', path: '/lokality' }];

export const metadata = pageMetadata({
  title: 'Kde pracujeme – Velké Meziříčí, Žďár, Třebíč a okolí',
  description:
    'Zemní a výkopové práce ve Velkém Meziříčí a okolí do 30 km: Křižanov, Měřín, Velká Bíteš, Žďár nad Sázavou, Třebíč, Náměšť nad Oslavou a další obce na Vysočině.',
  path: '/lokality',
});

export default function AreasPage() {
  return (
    <>
      <PageHero
        crumbs={crumbs}
        title="Kde pracujeme"
        lead="Jezdíme z Velkého Meziříčí do okolí zhruba 30 km. Na většinu míst dojedeme do půl hodiny, dál po domluvě."
      />
      <section className="section">
        <div className="wrap">
          <AreaMap />
        </div>
      </section>
      <section className="section section--paper">
        <div className="wrap">
          <h2 className="h2">Obce a města</h2>
          <ul className="service-rows">
            {areas.map((a) => (
              <li key={a.slug}>
                <Link href={`/lokality/${a.slug}`}>
                  <span className="service-rows__title">Zemní práce {a.loc}</span>
                  <span className="service-rows__text">
                    {a.slug === 'velke-mezirici' ? 'Naše základna' : `≈ ${Math.round(distanceKm(a))} km`} · okres {a.district}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>
      <ContactSection />
      <JsonLd data={breadcrumbSchema(crumbs)} />
    </>
  );
}
