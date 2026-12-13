import Link from 'next/link';
import JsonLd from '@/components/JsonLd';
import PageHero from '@/components/PageHero';
import { mailHref, site } from '@/content/site';
import { breadcrumbSchema, pageMetadata } from '@/lib/seo';

const crumbs = [{ name: 'Právní informace', path: '/pravni-informace' }];

export const metadata = pageMetadata({
  title: 'Právní informace a provozovatel webu',
  description: `Provozovatel webu ${site.name}: ${site.owner}, IČO ${site.ico}. Informace pro spotřebitele, mimosoudní řešení sporů a autorská práva.`,
  path: '/pravni-informace',
});

export default function LegalPage() {
  const addr = [site.address.street, `${site.address.postalCode} ${site.address.locality}`].filter(Boolean).join(', ');
  return (
    <>
      <PageHero crumbs={crumbs} title="Právní informace" lead="Kdo za webem stojí a co byste měli vědět, když si u nás objednáte práci." />
      <section className="section section--paper">
        <div className="wrap narrow prose">
          <h2 className="h3">Provozovatel webu</h2>
          <p>
            <strong>{site.owner}</strong>
            <br />
            IČO: {site.ico}
            <br />
            Sídlo: {addr}
            <br />
            Fyzická osoba podnikající podle živnostenského zákona, zapsaná v živnostenském rejstříku.
            <br />
            Telefon: {site.phoneDisplay}, e-mail: <a href={mailHref}>{site.email}</a>
          </p>

          <h2 className="h3">Ceny a objednávky</h2>
          <p>
            Informace na webu nejsou nabídkou k uzavření smlouvy. Cenu vždy stanovíme individuálně podle rozsahu práce,
            přístupu a dopravy a potvrdíme ji předem. Kalkulačka výkopu na webu slouží jen k orientačnímu odhadu.
          </p>

          <h2 className="h3">Mimosoudní řešení spotřebitelských sporů</h2>
          <p>
            Pokud jste spotřebitel a nepodaří se nám spor vyřešit dohodou, můžete se obrátit na Českou obchodní inspekci,
            která je subjektem mimosoudního řešení spotřebitelských sporů – více na{' '}
            <a href="https://adr.coi.cz" target="_blank" rel="noopener noreferrer">
              adr.coi.cz
            </a>
            . Dozor nad dodržováním živnostenských předpisů vykonává příslušný živnostenský úřad, nad ochranou
            spotřebitele Česká obchodní inspekce.
          </p>

          <h2 className="h3">Autorská práva</h2>
          <p>
            Texty, grafika, logo a 3D vizualizace na tomto webu jsou chráněny autorským právem. Bez souhlasu provozovatele
            je nekopírujte. Ilustrační fotografie u některých služeb jsou orientační a nemusí zobrazovat naše zakázky.
          </p>

          <h2 className="h3">Osobní údaje a cookies</h2>
          <p>
            Viz <Link href="/ochrana-osobnich-udaju">Ochrana osobních údajů</Link> a <Link href="/cookies">Cookies</Link>.
          </p>
        </div>
      </section>
      <JsonLd data={breadcrumbSchema(crumbs)} />
    </>
  );
}
