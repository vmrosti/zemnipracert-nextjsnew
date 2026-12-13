import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowUpRight, Clock, Compass, MapPin, Phone } from 'lucide-react';
import ContactSection from '@/components/ContactSection';
import Faq from '@/components/Faq';
import JsonLd from '@/components/JsonLd';
import PageHero from '@/components/PageHero';
import { areas, direction, distanceKm, driveMin, getArea, nearby } from '@/content/areas';
import { machine } from '@/content/machine';
import { services } from '@/content/services';
import { site, telHref } from '@/content/site';
import { absoluteUrl, breadcrumbSchema, faqSchema, pageMetadata } from '@/lib/seo';

export const dynamicParams = false;

export function generateStaticParams() {
  return areas.map((a) => ({ slug: a.slug }));
}

const isHome = (slug: string) => slug === 'velke-mezirici';

function texts(slug: string) {
  const a = getArea(slug)!;
  const d = Math.round(distanceKm(a));
  const min = driveMin(a);
  const where = isHome(slug)
    ? 'Velké Meziříčí je naše domovské město – stroj stojí kousek od vás, takže dojedeme rychle a doprava vás vyjde nejlevněji.'
    : `${a.name} leží zhruba ${d} km ${direction(a)} od Velkého Meziříčí, odkud jezdíme. Autem je to orientačně ${min} minut, takže můžeme začít ráno bez dlouhého čekání.`;
  const faq = [
    {
      q: isHome(slug) ? 'Pracujete přímo ve Velkém Meziříčí?' : `Jezdíte na zakázky i do ${a.gen}?`,
      a: isHome(slug)
        ? 'Ano, Velké Meziříčí je naše základna. Kopeme v celém městě i v místních částech.'
        : `Ano. ${a.name} je ${d} km od naší základny ve Velkém Meziříčí a patří do oblasti, kde běžně pracujeme.`,
    },
    {
      q: 'Kolik stojí doprava stroje?',
      a: `Cenu dopravy vám řekneme předem jako součást kalkulace. ${isHome(slug) ? 'Ve městě je doprava minimální.' : 'Záleží hlavně na vzdálenosti a na tom, jestli se dá zakázka spojit s další prací v okolí.'}`,
    },
    {
      q: 'Jak rychle můžete přijet?',
      a: `Termín se odvíjí od rozpracovaných zakázek – obvykle v řádu dnů až několika týdnů. Havárie (prasklé potrubí, zatopený sklep) řešíme přednostně, zavolejte na ${site.phoneDisplay}.`,
    },
    {
      q: 'Projede stroj na můj pozemek?',
      a: `Traktorbagr ${machine.name} potřebuje průjezd široký alespoň ${machine.reach.machineWidth.toLocaleString('cs-CZ')} m. Pošlete nám fotku vjezdu přes poptávkový formulář a hned vám řekneme.`,
    },
  ];
  return { a, d, min, where, faq };
}

export async function generateMetadata({ params }: PageProps<'/lokality/[slug]'>): Promise<Metadata> {
  const { slug } = await params;
  const a = getArea(slug);
  if (!a) return {};
  return pageMetadata({
    title: `Zemní a výkopové práce ${a.loc}`,
    description: `Výkopy základů, přípojky, bazény, jímky a terénní úpravy ${a.loc} a okolí. Traktorbagr JCB 3CX, hloubka až ${machine.reach.maxDepth} m. Tel. ${site.phoneDisplay}.`,
    path: `/lokality/${a.slug}`,
  });
}

export default async function AreaPage({ params }: PageProps<'/lokality/[slug]'>) {
  const { slug } = await params;
  if (!getArea(slug)) notFound();
  const { a, d, min, where, faq } = texts(slug);
  const crumbs = [
    { name: 'Kde pracujeme', path: '/lokality' },
    { name: a.name, path: `/lokality/${a.slug}` },
  ];
  const near = nearby(a);

  return (
    <>
      <PageHero
        crumbs={crumbs}
        kicker={`Okres ${a.district} · Kraj Vysočina`}
        title={`Zemní práce ${a.loc}`}
        lead={`Výkopy základů, přípojky, bazény, jímky i terénní úpravy ${a.loc} a okolí. Jeden stroj JCB 3CX, jedna domluva, uklizené místo na konci.`}
      >
        <div className="page-hero__actions">
          <a className="btn btn--primary" href={telHref}>
            <Phone size={18} aria-hidden="true" /> {site.phoneDisplay}
          </a>
          <a className="btn btn--glass" href="#poptavka">
            Poptat práci {a.loc}
          </a>
        </div>
      </PageHero>

      <section className="section section--paper">
        <div className="wrap article-grid">
          <article className="prose">
            <p>{where}</p>
            <p>
              Pracujeme s traktorbagrem {machine.name} – vpředu nakladač, vzadu rýpadlo s dosahem do hloubky až{' '}
              {machine.reach.maxDepth.toLocaleString('cs-CZ')} m. Zvládneme tak výkop i naložení, rozhrnutí a úklid
              jedním strojem, bez čekání na další techniku.
            </p>

            <h2 className="h2">Co pro vás {a.loc} uděláme</h2>
            <ul className="service-rows service-rows--single">
              {services.map((s) => (
                <li key={s.slug}>
                  <Link href={`/sluzby/${s.slug}`}>
                    <span className="service-rows__title">
                      {s.title} {a.loc}
                    </span>
                    <span className="service-rows__text">{s.short}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </article>

          <aside className="aside-card" aria-label={`Dojezd: ${a.name}`}>
            <h2 className="h3">{a.name}</h2>
            <dl className="spec-list">
              <div>
                <dt>
                  <MapPin size={15} aria-hidden="true" /> Vzdálenost
                </dt>
                <dd>{isHome(slug) ? 'základna' : `≈ ${d} km`}</dd>
              </div>
              {!isHome(slug) && (
                <>
                  <div>
                    <dt>
                      <Clock size={15} aria-hidden="true" /> Dojezd
                    </dt>
                    <dd>≈ {min} min</dd>
                  </div>
                  <div>
                    <dt>
                      <Compass size={15} aria-hidden="true" /> Směr
                    </dt>
                    <dd>{direction(a)} od V. Meziříčí</dd>
                  </div>
                </>
              )}
              <div>
                <dt>Okres</dt>
                <dd>{a.district}</dd>
              </div>
            </dl>
            <a className="btn btn--primary btn--block" href={telHref}>
              <Phone size={18} aria-hidden="true" /> Zavolat
            </a>
          </aside>
        </div>
      </section>

      <section className="section section--concrete">
        <div className="wrap split">
          <Faq items={faq} title={`Zemní práce ${a.loc}: časté dotazy`} />
          <div>
            <h2 className="h2">Pracujeme i v okolí</h2>
            <ul className="service-rows service-rows--single">
              {near.map((n) => (
                <li key={n.slug}>
                  <Link href={`/lokality/${n.slug}`}>
                    <span className="service-rows__title">Zemní práce {n.loc}</span>
                    <span className="service-rows__text">
                      {isHome(n.slug) ? 'Naše základna' : `≈ ${Math.round(distanceKm(n))} km od Velkého Meziříčí`}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
            <Link className="text-link" href="/lokality">
              Všechny obce <ArrowUpRight size={15} aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>

      <ContactSection title={`Poptávka – ${a.name}`} />
      <JsonLd
        data={[
          {
            '@context': 'https://schema.org',
            '@type': 'Service',
            name: `Zemní a výkopové práce ${a.loc}`,
            serviceType: 'Zemní a výkopové práce',
            url: absoluteUrl(`/lokality/${a.slug}`),
            provider: { '@id': `${site.url}/#business` },
            areaServed: {
              '@type': 'City',
              name: a.name,
              geo: { '@type': 'GeoCoordinates', latitude: a.lat, longitude: a.lng },
              containedInPlace: { '@type': 'AdministrativeArea', name: `Okres ${a.district}` },
            },
          },
          breadcrumbSchema(crumbs),
          faqSchema(faq),
        ]}
      />
    </>
  );
}
