import type { MetadataRoute } from 'next';
import { site } from '@/content/site';

/**
 * Vyhledávače i AI asistenti mají web výslovně povolený – cílem je, aby firmu
 * našel Google, Seznam, Bing i ChatGPT, Claude, Perplexity nebo Gemini.
 */
const bots = [
  'Googlebot',
  'Bingbot',
  'SeznamBot',
  'DuckDuckBot',
  'Applebot',
  'GPTBot',
  'OAI-SearchBot',
  'ChatGPT-User',
  'ClaudeBot',
  'Claude-User',
  'Claude-SearchBot',
  'PerplexityBot',
  'Perplexity-User',
  'Google-Extended',
  'Applebot-Extended',
  'CCBot',
];

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      ...bots.map((userAgent) => ({ userAgent, allow: '/' })),
      { userAgent: '*', allow: '/' },
    ],
    sitemap: `${site.url}/sitemap.xml`,
    host: site.url,
  };
}
