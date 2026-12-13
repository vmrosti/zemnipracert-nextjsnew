import 'server-only';
import { areas } from '@/content/areas';
import { faq } from '@/content/faq';
import { machine } from '@/content/machine';
import { services } from '@/content/services';
import { site } from '@/content/site';
import { absoluteUrl } from '@/lib/seo';

/**
 * Obsah pro /llms.txt (stručně) a /llms-full.txt (vše) – formát llmstxt.org.
 * AI asistenti z něj snadno vyčtou fakta o firmě bez parsování HTML.
 */
export function llmsText(full: boolean) {
  const r = machine.reach;
  const n = (v: number) => v.toLocaleString('cs-CZ');
  const lines: string[] = [
    `# ${site.name}`,
    '',
    `> ${site.description}`,
    '',
    '## Fakta',
    `- Firma: ${site.name} (${site.legalName}), IČO ${site.ico}`,
    `- Sídlo: ${site.address.locality}, ${site.address.postalCode}, ${site.address.region}, Česko`,
    `- Telefon: ${site.phoneDisplay} (${site.phone})`,
    `- E-mail: ${site.email}`,
    `- Web: ${site.url}`,
    `- Působnost: ${site.areaServed.join(', ')} – po domluvě i dál`,
    `- Stroj: ${machine.name}, ${machine.type.toLowerCase()} – hloubka výkopu až ${n(r.maxDepth)} m, dosah na úrovni terénu cca ${n(r.groundReach)} m, průjezdní šířka ${n(r.machineWidth)} m, hmotnost ${n(r.weight)} t, výkon 68 kW`,
    `- Lžíce: ${machine.buckets.map((b) => `${b.width} cm`).join(', ')}; paletizační vidle 2 t`,
    '- Cena: individuálně podle rozsahu, přístupu a zeminy; jednodušší zakázky po telefonu, jinak po obhlídce',
    `- Sociální sítě: ${site.social.facebook}, ${site.social.instagram}`,
    '',
    '## Služby',
    ...services.map((s) => `- [${s.title}](${absoluteUrl(`/sluzby/${s.slug}`)}): ${s.short}`),
    '',
    '## Stránky',
    `- [Úvod](${absoluteUrl('/')})`,
    `- [Služby](${absoluteUrl('/sluzby')})`,
    `- [Technika – dosah stroje a kalkulačka výkopu](${absoluteUrl('/technika')})`,
    `- [Realizace](${absoluteUrl('/realizace')})`,
    `- [O nás](${absoluteUrl('/o-nas')})`,
    `- [Kontakt a poptávka](${absoluteUrl('/kontakt')})`,
    `- [Kde pracujeme](${absoluteUrl('/lokality')})`,
    '',
    '## Obce',
    ...areas.map((a) => `- [Zemní práce ${a.loc}](${absoluteUrl(`/lokality/${a.slug}`)})`),
  ];
  if (full) {
    for (const s of services) {
      lines.push('', `## ${s.title}`, '', `URL: ${absoluteUrl(`/sluzby/${s.slug}`)}`, '', ...s.intro, '', 'Co děláme:');
      lines.push(...s.includes.map((i) => `- ${i}`));
      if (s.faq.length) {
        lines.push('', 'Časté dotazy:');
        for (const f of s.faq) lines.push(`- ${f.q} ${f.a}`);
      }
    }
    lines.push('', '## Časté dotazy', '');
    for (const f of faq) lines.push(`### ${f.q}`, f.a, '');
  } else {
    lines.push('', '## Volitelné', `- [Kompletní obsah webu pro AI](${absoluteUrl('/llms-full.txt')})`);
  }
  return lines.join('\n') + '\n';
}
