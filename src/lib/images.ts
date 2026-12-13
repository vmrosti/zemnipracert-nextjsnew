import 'server-only';
import { existsSync } from 'node:fs';
import path from 'node:path';

/** Vrátí cestu ke skutečné fotce, pokud je nahraná v /public, jinak null. Vyhodnocuje se při buildu. */
export function realPhoto(photo: string) {
  return existsSync(path.join(process.cwd(), 'public', photo)) ? photo : null;
}

/**
 * Obrázek služby: pokud existuje public/images/sluzby/<slug>.jpg, použije se,
 * jinak se vezme výchozí obrázek z content/services.ts. Viz docs/AI-OBRAZKY.md.
 */
export function serviceImage(s: { slug: string; image: string }) {
  return realPhoto(`/images/sluzby/${s.slug}.jpg`) ?? s.image;
}

/** Libovolný „slot“ obrázku s náhradou – např. slot('/images/o-nas.jpg', '/images/realizace-teren.jpg'). */
export function slot(preferred: string, fallback: string) {
  return realPhoto(preferred) ?? fallback;
}
