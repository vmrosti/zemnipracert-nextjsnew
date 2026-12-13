import { site } from '@/content/site';

export const dynamic = 'force-static';

/** RFC 9116 – kontakt pro hlášení bezpečnostních problémů. Platnost se obnoví každým buildem. */
export function GET() {
  const expires = new Date(Date.now() + 360 * 24 * 60 * 60 * 1000).toISOString();
  const body = [
    `Contact: mailto:${site.email}`,
    `Expires: ${expires}`,
    'Preferred-Languages: cs, en',
    `Canonical: ${site.url}/.well-known/security.txt`,
    '',
  ].join('\n');
  return new Response(body, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
}
