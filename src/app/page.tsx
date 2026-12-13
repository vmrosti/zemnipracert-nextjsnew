import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import type { CSSProperties } from 'react';
import { ArrowRight, ArrowUpRight, Phone } from 'lucide-react';
import AreaMap from '@/components/AreaMap';
import ContactSection from '@/components/ContactSection';
import DigCalculator from '@/components/DigCalculator';
import Faq from '@/components/Faq';
import JsonLd from '@/components/JsonLd';
import Process from '@/components/Process';
import HeroScene from '@/components/HeroScene';
import { Chars, Words } from '@/components/Split';
import { faq } from '@/content/faq';
import { machine } from '@/content/machine';
import { projects, projectPhoto } from '@/content/projects';
import { services } from '@/content/services';
import { site, telHref } from '@/content/site';
import { realPhoto, serviceImage, slot } from '@/lib/images';
import { faqSchema } from '@/lib/seo';

export const metadata: Metadata = {
  description:
    'Zemní a výkopové práce Velké Meziříčí: výkopy základů, přípojky, bazény, jezírka, jímky a terénní úpravy. Traktorbagr JCB 3CX, výkop až 6 m.',
  alternates: { canonical: site.url },
};

const counters = [
  { n: 6, unit: 'm', label: 'Hloubka výkopu' },
  { n: 150, unit: 'cm', label: 'Nejširší lžíce' },
  { n: 8, unit: 'lžic', label: 'Nástroje na stroji' },
  { n: 2, unit: 't', label: 'Nosnost vidlí' },
];

export default function HomePage() {
  const maxBucket = Math.max(...machine.buckets.map((b) => b.width));
  const photos = projects
    .map((p) => ({ ...p, photo: realPhoto(projectPhoto(p.slug)) }))
    .filter((p) => p.photo !== null);

  return (
    <>
      {/* ---------- HERO (3D) ---------- */}
      <section className="hero theme-light">
        <div className="hero__frame">
          <HeroScene />

          <div className="hero__content">
            <p className="chip">
              <span className="chip__dot" aria-hidden="true" /> Zemní a výkopové práce · Vysočina
            </p>
            <h1 className="hero__title">
              <span className="hero__line">
                <Chars text="Zemní" />
              </span>
              <span className="hero__line">
                <Chars text="práce" start={5} /> <em><Chars text="RT" start={11} /></em>
              </span>
            </h1>
            <ul className="hero__tags" aria-label="Hlavní služby">
              {services.slice(0, 5).map((s) => (
                <li key={s.slug}>
                  <Link href={`/sluzby/${s.slug}`}>{s.title}</Link>
                </li>
              ))}
            </ul>
            <div className="hero__bottom">
              <div className="hero__main">
                <p className="hero__lead">
                  Výkopy základů, přípojky, jezírka, jímky a terénní úpravy. Rodinná firma s traktorbagrem JCB 3CX
                  z Velkého Meziříčí.
                </p>
                <div className="hero__actions">
                  <a className="btn btn--primary btn--lg" href={telHref}>
                    <Phone size={19} aria-hidden="true" /> {site.phoneDisplay}
                  </a>
                  <Link className="btn btn--glass btn--lg" href="/kontakt#poptavka">
                    Nezávazná poptávka <ArrowRight size={18} aria-hidden="true" />
                  </Link>
                </div>
              </div>
              <dl className="hero__facts">
                <div>
                  <dt>Stroj</dt>
                  <dd>JCB 3CX</dd>
                </div>
                <div>
                  <dt>Hloubka výkopu</dt>
                  <dd>až {machine.reach.maxDepth.toLocaleString('cs-CZ')} m</dd>
                </div>
                <div>
                  <dt>Působnost</dt>
                  <dd>Vysočina</dd>
                </div>
              </dl>
            </div>
          </div>

          <span className="hero__scroll mono" aria-hidden="true">
            Scroll <i />
          </span>
        </div>
      </section>

      {/* ---------- MANIFEST ---------- */}
      <section className="section intro theme-light panel" aria-labelledby="intro-title">
        <div className="wrap">
          <p className="mono label">(01) — O firmě</p>
          <h2 className="intro__statement" id="intro-title">
            <span className="fill-text">
              Kopeme základy, přípojky, jezírka i cesty. Jedním strojem, s jednou domluvou a s uklizeným místem na
              konci – v okolí Velkého Meziříčí.
            </span>
          </h2>
          <dl className="counters">
            {counters.map((c) => (
              <div key={c.label} className="reveal">
                <dt className="mono">{c.label}</dt>
                <dd>
                  <span className="count" style={{ '--to': c.n } as CSSProperties}>
                    <span className="count__static">{c.n}</span>
                  </span>
                  <small>{c.unit}</small>
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {/* ---------- SLUŽBY (skládané karty) ---------- */}
      <section className="section services" aria-labelledby="sluzby-title">
        <div className="wrap">
          <div className="section-head section-head--row">
            <div>
              <p className="mono label">(02) — Služby</p>
              <h2 className="h2 words" id="sluzby-title" data-reveal>
                <Words text="Co pro vás" /> <Words text="vykopeme" start={3} className="thin" />
              </h2>
            </div>
            <Link className="btn btn--outline" href="/sluzby">
              Všechny služby <ArrowUpRight size={18} aria-hidden="true" />
            </Link>
          </div>

          <ol className="stack">
            {services.map((s, i) => (
              <li key={s.slug} className="stack__item" style={{ '--i': i } as CSSProperties}>
                <Link href={`/sluzby/${s.slug}`} className="stack__card">
                  <span className="stack__media">
                    <Image src={serviceImage(s)} alt="" fill sizes="(max-width: 860px) 100vw, 45vw" quality={75} />
                  </span>
                  <span className="stack__body">
                    <span className="stack__n mono">
                      {String(i + 1).padStart(2, '0')} <i>/ {String(services.length).padStart(2, '0')}</i>
                    </span>
                    <span className="stack__title">{s.title}</span>
                    <span className="stack__text">{s.short}</span>
                    <span className="stack__arrow" aria-hidden="true">
                      <ArrowUpRight size={24} />
                    </span>
                  </span>
                </Link>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* ---------- STROJ ---------- */}
      <section className="section machine-feature" aria-labelledby="stroj-title">
        <div className="wrap">
          <div className="machine-card reveal">
            <div className="machine-card__photo clip" data-reveal>
              <Image
                src={slot('/images/uvod-stroj.jpg', '/images/technika-jcb.jpg')}
                alt="Traktorbagr JCB 3CX se zdviženým rýpadlem"
                fill
                sizes="(max-width: 900px) 100vw, 55vw"
                quality={75}
              />
              <span className="machine-card__tag mono">JCB 3CX · traktorbagr</span>
            </div>
            <div className="machine-card__copy">
              <p className="mono label label--light">(03) — Technika</p>
              <h2 className="h2 words" id="stroj-title" data-reveal>
                <Words text="Jeden stroj." /> <Words text="Celá stavba." start={2} className="thin" />
              </h2>
              <p className="machine-card__lead">
                Výkop, nakládka, rozhrnutí i manipulace s paletami. Žádné čekání na další techniku.
              </p>
              <dl className="spec-tiles">
                {machine.specs.slice(0, 4).map((s) => (
                  <div key={s.label}>
                    <dt className="mono">{s.label}</dt>
                    <dd>{s.value}</dd>
                  </div>
                ))}
              </dl>
              <div className="bucket-mini" role="img" aria-label="Šířky lžic 30 až 150 cm">
                {machine.buckets.slice(0, 7).map((b) => (
                  <span key={b.label} style={{ blockSize: `${(b.width / maxBucket) * 100}%` }}>
                    <b className="mono">{b.width}</b>
                  </span>
                ))}
              </div>
              <Link className="btn btn--primary" href="/technika">
                Parametry a lžíce <ArrowRight size={18} aria-hidden="true" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* ---------- ZNAČKA ---------- */}
      <section className="section brand-band theme-light panel" aria-labelledby="znacka-title">
        <div className="wrap brand-band__grid">
          <div className="brand-band__logo clip" data-reveal>
            <Image
              src="/images/logo-rt.jpg"
              alt="Kovové logo Zemní práce RT"
              fill
              sizes="(max-width: 900px) 100vw, 50vw"
              quality={85}
            />
          </div>
          <div className="brand-band__copy">
            <p className="mono label">(04) — Rodinná firma</p>
            <h2 className="h2 words" id="znacka-title" data-reveal>
              <Words text="Poctivá práce." /> <Words text="Jméno, za kterým stojíme." start={2} className="thin" />
            </h2>
            <p>
              Zemní práce RT vede {site.owner} z Velkého Meziříčí. Naše práce je zároveň naším koníčkem – proto je
              pro nás na prvním místě spokojený zákazník.
            </p>
            <ul className="facts">
              <li>
                <b>Rychlý termín</b> Domluvíme hned, havárie řešíme přednostně.
              </li>
              <li>
                <b>Cena předem</b> Po telefonu nebo po obhlídce.
              </li>
              <li>
                <b>Úklid a předání</b> Práce končí uklizeným místem.
              </li>
            </ul>
            <Link className="btn btn--outline" href="/o-nas">
              Více o nás <ArrowUpRight size={18} aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>

      {/* ---------- POSTUP ---------- */}
      <section className="section" aria-labelledby="postup-title">
        <div className="wrap">
          <div className="section-head">
            <p className="mono label">(05) — Postup</p>
            <h2 className="h2 words" id="postup-title" data-reveal>
              <Words text="Čtyři kroky." /> <Words text="Bez papírování navíc." start={2} className="thin" />
            </h2>
          </div>
          <Process />
        </div>
      </section>

      {/* ---------- REALIZACE (jen se skutečnými fotkami) ---------- */}
      {photos.length > 0 && (
        <section className="section" aria-labelledby="realizace-title">
          <div className="wrap">
            <div className="section-head section-head--row">
              <div>
                <p className="mono label">Realizace</p>
                <h2 className="h2" id="realizace-title">
                  Naše zakázky
                </h2>
              </div>
              <Link className="btn btn--outline" href="/realizace">
                Všechny realizace <ArrowUpRight size={18} aria-hidden="true" />
              </Link>
            </div>
            <ul className="gallery">
              {photos.slice(0, 5).map((p) => (
                <li key={p.slug} className="reveal">
                  <Link href={`/realizace#${p.slug}`}>
                    <Image src={p.photo!} alt={`Zakázka: ${p.title}`} fill sizes="(max-width: 760px) 100vw, 50vw" quality={75} />
                    <span>{p.title}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}

      {/* ---------- KALKULAČKA ---------- */}
      <section className="section theme-light panel" aria-labelledby="kalk-title">
        <div className="wrap">
          <div className="section-head section-head--row">
            <div>
              <p className="mono label">Spočítejte si</p>
              <h2 className="h2 words" id="kalk-title" data-reveal>
                <Words text="Kolik zeminy" /> <Words text="vykopete?" start={2} className="thin" />
              </h2>
              <p>
                Zadejte rozměry výkopu – hned uvidíte objem, počet jízd na odvoz, vhodnou lžíci a jestli stroj projede
                vjezdem.
              </p>
            </div>
            <Link className="btn btn--outline" href="/technika#dosah">
              Dosah stroje <ArrowUpRight size={18} aria-hidden="true" />
            </Link>
          </div>
          <DigCalculator buckets={machine.buckets} maxDepth={machine.reach.maxDepth} machineWidth={machine.reach.machineWidth} />
        </div>
      </section>

      {/* ---------- KDE PRACUJEME (mapa) ---------- */}
      <section className="section" aria-labelledby="oblast-title">
        <div className="wrap">
          <div className="section-head">
            <p className="mono label">Kde pracujeme</p>
            <h2 className="h2 words" id="oblast-title" data-reveal>
              <Words text="Velké Meziříčí" /> <Words text="a okolí do 30 km" start={2} className="thin" />
            </h2>
            <p>Na většinu míst v okruhu dojedeme do půl hodiny. Dál po domluvě – stačí zavolat.</p>
          </div>
          <AreaMap />
        </div>
      </section>

      {/* ---------- FAQ ---------- */}
      <section className="section theme-light panel" aria-labelledby="faq-title">
        <div className="wrap split">
          <div className="split__head">
            <p className="mono label">(06) — Dotazy</p>
            <h2 className="h2 words" id="faq-title" data-reveal>
              <Words text="Na co se" /> <Words text="často ptáte" start={3} className="thin" />
            </h2>
            <p>
              Převážně pracujeme v okolí Velkého Meziříčí, po domluvě přijedeme i dál. Nenašli jste odpověď? Zavolejte
              na <a href={telHref}>{site.phoneDisplay}</a>.
            </p>
          </div>
          <Faq items={faq} hideTitle />
        </div>
      </section>

      <ContactSection title="Pojďme probrat váš projekt" />
      <JsonLd data={faqSchema(faq)} />
    </>
  );
}
