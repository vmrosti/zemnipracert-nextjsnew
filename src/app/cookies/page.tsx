import Link from 'next/link';
import JsonLd from '@/components/JsonLd';
import PageHero from '@/components/PageHero';
import { mailHref, site } from '@/content/site';
import { breadcrumbSchema, pageMetadata } from '@/lib/seo';

const crumbs = [{ name: 'Cookies', path: '/cookies' }];

export const metadata = pageMetadata({
  title: 'Cookies – web je nepoužívá',
  description: 'Web Zemní práce RT nepoužívá cookies, analytiku ani reklamní sledování. Proto po vás nechceme souhlas v cookie liště.',
  path: '/cookies',
});

export default function CookiesPage() {
  return (
    <>
      <PageHero crumbs={crumbs} title="Cookies" lead="Krátce: tento web cookies nepoužívá, a proto se vás na souhlas neptá." />
      <section className="section section--paper">
        <div className="wrap narrow prose">
          <h2 className="h3">Žádné cookies, žádné sledování</h2>
          <p>
            Web neukládá do vašeho prohlížeče žádné cookies a nepoužívá Google Analytics, reklamní pixely (Facebook,
            Google Ads), mapy ani videa třetích stran. Písma i obrázky se načítají přímo z našeho webu, takže se o vaší
            návštěvě nedozví žádná další firma.
          </p>

          <h2 className="h3">Co se v prohlížeči přece jen uloží</h2>
          <p>
            Jediná věc je technická značka <code>rt-seen</code> v úložišti relace prohlížeče (sessionStorage). Jen si
            pamatuje, že jste úvodní animaci už viděli, aby se při přechodu mezi stránkami neopakovala. Neobsahuje žádné
            osobní údaje, nikam se neodesílá a smaže se sama po zavření okna prohlížeče.
          </p>

          <h2 className="h3">Proč tu není cookie lišta</h2>
          <p>
            Souhlas je potřeba jen u cookies a podobných technologií, které nejsou nezbytné – typicky analytika
            a reklama. Protože nic takového nepoužíváme, souhlas nepotřebujeme a nebudeme vás obtěžovat lištou.
          </p>

          <h2 className="h3">Kdybychom to změnili</h2>
          <p>
            Pokud bychom v budoucnu přidali měření návštěvnosti nebo jiný nástroj, který cookies používá, zapneme ho až
            po vašem výslovném souhlasu a tuto stránku aktualizujeme.
          </p>

          <p>
            Jak zpracováváme údaje z poptávkového formuláře, najdete v části{' '}
            <Link href="/ochrana-osobnich-udaju">Ochrana osobních údajů</Link>. Dotazy pište na{' '}
            <a href={mailHref}>{site.email}</a>.
          </p>
        </div>
      </section>
      <JsonLd data={breadcrumbSchema(crumbs)} />
    </>
  );
}
