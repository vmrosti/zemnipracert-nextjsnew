import { site } from './site';

/**
 * Obce, kde firma pracuje – každá má vlastní stránku /lokality/[slug].
 * Souřadnice jsou přibližný střed obce (WGS84). Uvádějte jen místa, kam opravdu jezdíte.
 */
export type Area = {
  slug: string;
  name: string;
  /** 6. pád s předložkou: „v Třebíči“ */
  loc: string;
  /** 2. pád: „Třebíče“ (do …, z okolí …) */
  gen: string;
  district: 'Žďár nad Sázavou' | 'Třebíč';
  lat: number;
  lng: number;
  anchor?: 'start' | 'end';
};

export const areas: Area[] = [
  { slug: 'velke-mezirici', name: 'Velké Meziříčí', loc: 've Velkém Meziříčí', gen: 'Velkého Meziříčí', district: 'Žďár nad Sázavou', lat: site.geo.lat, lng: site.geo.lng },
  { slug: 'oslavice', name: 'Oslavice', loc: 'v Oslavicích', gen: 'Oslavic', district: 'Žďár nad Sázavou', lat: 49.338, lng: 15.996 },
  { slug: 'krizanov', name: 'Křižanov', loc: 'v Křižanově', gen: 'Křižanova', district: 'Žďár nad Sázavou', lat: 49.3865, lng: 16.1104 },
  { slug: 'netin', name: 'Netín', loc: 'v Netíně', gen: 'Netína', district: 'Žďár nad Sázavou', lat: 49.414, lng: 15.95, anchor: 'end' },
  { slug: 'bory', name: 'Bory', loc: 'v Borech', gen: 'Borů', district: 'Žďár nad Sázavou', lat: 49.4265, lng: 16.058 },
  { slug: 'merin', name: 'Měřín', loc: 'v Měříně', gen: 'Měřína', district: 'Žďár nad Sázavou', lat: 49.393, lng: 15.884, anchor: 'end' },
  { slug: 'osova-bityska', name: 'Osová Bítýška', loc: 'v Osové Bítýšce', gen: 'Osové Bítýšky', district: 'Žďár nad Sázavou', lat: 49.33, lng: 16.168 },
  { slug: 'velka-bites', name: 'Velká Bíteš', loc: 've Velké Bíteši', gen: 'Velké Bíteše', district: 'Žďár nad Sázavou', lat: 49.2886, lng: 16.2259 },
  { slug: 'trebic', name: 'Třebíč', loc: 'v Třebíči', gen: 'Třebíče', district: 'Třebíč', lat: 49.2149, lng: 15.8817, anchor: 'end' },
  { slug: 'namest-nad-oslavou', name: 'Náměšť nad Oslavou', loc: 'v Náměšti nad Oslavou', gen: 'Náměšti nad Oslavou', district: 'Třebíč', lat: 49.2073, lng: 16.1585 },
  { slug: 'zdar-nad-sazavou', name: 'Žďár nad Sázavou', loc: 've Žďáru nad Sázavou', gen: 'Žďáru nad Sázavou', district: 'Žďár nad Sázavou', lat: 49.5626, lng: 15.9392 },
];

const KX = 111.32 * Math.cos((site.geo.lat * Math.PI) / 180);
const KY = 110.95;
/** [východ, sever] v km od Velkého Meziříčí */
export const kmXY = (lat: number, lng: number) => [(lng - site.geo.lng) * KX, (lat - site.geo.lat) * KY] as const;
export const distanceKm = (a: { lat: number; lng: number }) => Math.hypot(...kmXY(a.lat, a.lng));
/** Orientační doba jízdy: silnice ≈ 1,3× vzdušná čára, průměr 55 km/h. */
export const driveMin = (a: { lat: number; lng: number }) => Math.max(5, Math.round(((distanceKm(a) * 1.3) / 55) * 60 / 5) * 5);
const DIRS = ['východně', 'severovýchodně', 'severně', 'severozápadně', 'západně', 'jihozápadně', 'jižně', 'jihovýchodně'];
export const direction = (a: { lat: number; lng: number }) => {
  const [x, y] = kmXY(a.lat, a.lng);
  return DIRS[(Math.round(Math.atan2(y, x) / (Math.PI / 4)) + 8) % 8];
};
export const getArea = (slug: string) => areas.find((a) => a.slug === slug);
/** nejbližší další obce (pro vnitřní odkazy) */
export const nearby = (a: Area, n = 4) =>
  areas
    .filter((b) => b.slug !== a.slug)
    .map((b) => ({ b, d: Math.hypot(...kmXY(b.lat, b.lng).map((v, i) => v - kmXY(a.lat, a.lng)[i])) }))
    .sort((p, q) => p.d - q.d)
    .slice(0, n)
    .map((p) => p.b);
