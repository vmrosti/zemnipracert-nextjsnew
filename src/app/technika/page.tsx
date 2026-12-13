import Link from 'next/link';
import type { CSSProperties } from 'react';
import { ArrowRight, Phone } from 'lucide-react';
import Breadcrumbs from '@/components/Breadcrumbs';
import ContactSection from '@/components/ContactSection';
import DigCalculator from '@/components/DigCalculator';
import Faq from '@/components/Faq';
import HeroScene from '@/components/HeroScene';
import JsonLd from '@/components/JsonLd';
import ReachDiagram from '@/components/ReachDiagram';
import { Words } from '@/components/Split';
import { machine } from '@/content/machine';
import { site, telHref } from '@/content/site';
import { breadcrumbSchema, faqSchema, pageMetadata } from '@/lib/seo';

const crumbs = [{ name: 'Technika', path: '/technika' }];

export const metadata = pageMetadata({
  title: 'Traktorbagr JCB 3CX – dosah, hloubka výkopu 6 m, lžíce',
  description:
    'Traktorbagr JCB 3CX: hloubka výkopu až 6 m, průjezdní šířka 2,5 m, hmotnost 8 t, výkon 68 kW. Interaktivní nákres dosahu, kalkulačka objemu výkopu a lžíce 30–150 cm.',
  path: '/technika',
});

/** Rozměry předního nakladače – orientační hodnoty výrobce pro standardní lopatu. */
const loader = [
  ['Výška výsypu', '2,72 m'],
  ['Nakládací výška', '3,20 m'],
  ['Výška čepu lopaty', '3,45 m'],
  ['Úhel naklonění vzad', '45°'],
  ['Výsypný úhel', '43°'],
  ['Šířka lopaty', '2 235 mm'],
  ['Objem lopaty (SAE, navršený)', '1,0 m³'],
] as const;

const faq = [
  {
    q: 'Projede traktorbagr na naši zahradu?',
    a: `Stroj potřebuje průjezd široký alespoň ${machine.reach.machineWidth.toLocaleString('cs-CZ')} m. Užší vjezd se často dá vyřešit dočasným sundáním plotového pole – stačí zavolat a domluvíme se.`,
  },
  {
    q: 'Jak hluboko dokážete vykopat?',
    a: `Zadní rýpadlo dosáhne do hloubky až ${machine.reach.maxDepth.toLocaleString('cs-CZ')} m. Výkopy hlubší než zhruba 1,3 m je potřeba zajistit svahováním nebo pažením – s tím poradíme.`,
  },
  {
    q: 'Jakou šířku výkopu zvládnete?',
    a: 'Podle lžíce od 30 cm (kabely, drenáže) přes 45–60 cm (přípojky, základové pasy) až po 150 cm svahovou lžíci pro svahy a srovnání ploch. Plošné výkopy děláme po pásech.',
  },
  {
    q: 'Neponičí stroj trávník nebo dlažbu?',
    a: 'Stroj váží 8 t. Na měkkém trávníku nebo slabé dlažbě mohou zůstat stopy – předem domluvíme trasu a případně podložení, aby škody byly co nejmenší.',
  },
  {
    q: 'Co musím zajistit před výkopem?',
    a: 'Hlavně vytyčení podzemních sítí (plyn, elektřina, voda, sdělovací kabely) od jejich správců, přístup pro stroj a místo na výkopek – nebo objednat jeho odvoz.',
  },
] as const;

const maxBucket = Math.max(...machine.buckets.map((b) => b.width));
const f = (n: number) => n.toLocaleString('cs-CZ');

export default function TechnikaPage() {
  const { reach } = machine;
  return (
    <>
      {/* ---------- HERO s 3D strojem ---------- */}
      <section className="tech-hero theme-light">
        <div className="tech-hero__scene">
          <HeroScene view="machine" className="tech-hero__canvas" />
        </div>
        <div className="wrap tech-hero__inner">
          <div className="tech-hero__copy">
            <Breadcrumbs items={crumbs} />
            <p className="mono label">(01) — Technika</p>
            <h1 className="tech-hero__title">
              {machine.name}
              <span>Traktorbagr, který zvládne celou stavbu</span>
            </h1>
            <p className="tech-hero__lead">
              Pečlivě udržovaný stroj s předním nakladačem i zadním rýpadlem. Kope, nakládá, rozhrnuje a převáží palety
              – bez čekání na další techniku.
            </p>
            <div className="hero__actions">
              <a className="btn btn--primary btn--lg" href={telHref}>
                <Phone size={19} aria-hidden="true" /> {site.phoneDisplay}
              </a>
              <a className="btn btn--glass btn--lg" href="#dosah">
                Dosah stroje <ArrowRight size={18} aria-hidden="true" />
              </a>
            </div>
          </div>
          <dl className="tech-hero__specs">
            {[
              [`${f(reach.maxDepth)} m`, 'Hloubka výkopu'],
              [`${f(reach.machineWidth)} m`, 'Průjezdní šířka'],
              [`${f(reach.weight)} t`, 'Hmotnost'],
              ['68 kW', 'Výkon motoru'],
            ].map(([v, l]) => (
              <div key={l}>
                <dt className="mono">{l}</dt>
                <dd>{v}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {/* ---------- DOSAH ---------- */}
      <section className="section section--night" id="dosah" aria-labelledby="dosah-title">
        <div className="wrap reach-grid">
          <div className="reach-grid__head">
            <p className="mono label">(02) — Pracovní dosah</p>
            <h2 className="h2 words" id="dosah-title" data-reveal>
              <Words text="Kam až" /> <Words text="dosáhneme" start={2} className="thin" />
            </h2>
            <p className="muted">
              Zadní rýpadlo vykope rýhu až {f(reach.maxDepth)} m hluboko a na úrovni terénu dosáhne zhruba{' '}
              {f(reach.groundReach)} m od stroje. Hodí se to hlavně u přípojek přes zahradu, jímek a základů, kde stroj
              nemůže stát přímo u výkopu.
            </p>
            <ul className="facts">
              <li>
                <b>Hloubka</b> až {f(reach.maxDepth)} m
              </li>
              <li>
                <b>Dosah na terénu</b> ≈ {f(reach.groundReach)} m
              </li>
              <li>
                <b>Výška vysypání</b> ≈ {f(reach.dumpHeight)} m – naloží i na vyšší korbu
              </li>
            </ul>
          </div>
          <ReachDiagram depth={reach.maxDepth} reach={reach.groundReach} height={reach.dumpHeight} />
        </div>
      </section>

      {/* ---------- KALKULAČKA ---------- */}
      <section className="section theme-light panel" aria-labelledby="kalk-title">
        <div className="wrap">
          <div className="section-head">
            <p className="mono label">(03) — Spočítejte si</p>
            <h2 className="h2 words" id="kalk-title" data-reveal>
              <Words text="Objem výkopu" /> <Words text="a příjezd stroje" start={2} className="thin" />
            </h2>
            <p>Rychlý odhad pro rodinný dům i pro stavební firmy – kolik zeminy vznikne, kolik jízd na odvoz a jestli stroj projede.</p>
          </div>
          <DigCalculator buckets={machine.buckets} maxDepth={reach.maxDepth} machineWidth={reach.machineWidth} />
        </div>
      </section>

      {/* ---------- LŽÍCE ---------- */}
      <section className="section" aria-labelledby="lzice-title">
        <div className="wrap">
          <div className="section-head">
            <p className="mono label">(04) — Nástroje</p>
            <h2 className="h2 words" id="lzice-title" data-reveal>
              <Words text="Lžíce" /> <Words text="ve skutečném měřítku" start={1} className="thin" />
            </h2>
            <p>Šířku lžíce volíme podle toho, co se do výkopu ukládá. Užší rýha znamená méně výkopku i zásypu.</p>
          </div>
          <ul className="bucket-scale">
            {machine.buckets.map((b) => (
              <li key={b.label} style={{ '--w': b.width / maxBucket } as CSSProperties}>
                <span className="bucket-scale__shape" aria-hidden="true" />
                <span className="bucket-scale__w mono">{b.width} cm</span>
                <b>{b.label}</b>
                <span className="muted">{b.use}</span>
              </li>
            ))}
            <li className="bucket-scale__extra">
              <span className="bucket-scale__w mono">2 t</span>
              <b>Paletizační vidle</b>
              <span className="muted">Skládání a přemístění palet s materiálem</span>
            </li>
          </ul>
        </div>
      </section>

      {/* ---------- PARAMETRY ---------- */}
      <section className="section theme-light panel" aria-labelledby="param-title">
        <div className="wrap split">
          <div className="split__head">
            <p className="mono label">(05) — Parametry</p>
            <h2 className="h2" id="param-title">
              Technické údaje
            </h2>
            <p>{machine.uses}</p>
            <p>
              Motor s výkonem 68 kW a kroutícím momentem 408 Nm dává stroji sílu při nakládání na stavbě i při přejezdu
              po silnici mezi zakázkami.
            </p>
          </div>
          <div>
            <h3 className="h3 spec-title">Stroj</h3>
            <dl className="spec-list">
              {machine.specs.map((s) => (
                <div key={s.label}>
                  <dt>{s.label}</dt>
                  <dd>{s.value}</dd>
                </div>
              ))}
            </dl>
            <h3 className="h3 spec-title">Přední nakladač</h3>
            <dl className="spec-list">
              {loader.map(([label, value]) => (
                <div key={label}>
                  <dt>{label}</dt>
                  <dd>{value}</dd>
                </div>
              ))}
            </dl>
            <p className="small spec-note">
              Orientační hodnoty výrobce. Liší se podle konfigurace stroje a pneumatik.{' '}
              <Link href="/sluzby">Co se strojem děláme →</Link>
            </p>
          </div>
        </div>
      </section>

      {/* ---------- FAQ ---------- */}
      <section className="section" aria-labelledby="tech-faq-title">
        <div className="wrap split">
          <div className="split__head">
            <p className="mono label">(06) — Dotazy</p>
            <h2 className="h2" id="tech-faq-title">
              Na co se ptáte <span className="thin">u stroje</span>
            </h2>
          </div>
          <Faq items={faq} hideTitle />
        </div>
      </section>

      <ContactSection />
      <JsonLd data={breadcrumbSchema(crumbs)} />
      <JsonLd data={faqSchema(faq)} />
    </>
  );
}
