import { Cable, Hammer, House, Mountain, Route, Shovel, Truck, Waves, type LucideProps } from 'lucide-react';

const map = {
  'vykopove-prace': Shovel,
  'zaklady-rodinnych-domu': House,
  'inzenyrske-site-a-pripojky': Cable,
  'bazeny-jezirka-jimky': Waves,
  'terenni-upravy': Mountain,
  'cesty-a-zpevnene-plochy': Route,
  'doprava-a-manipulace': Truck,
  demolice: Hammer,
} as const;

/** Ikona služby podle slugu – stejná na úvodu, v přehledu i na detailu služby. */
export default function ServiceIcon({ slug, ...props }: { slug: string } & LucideProps) {
  const Icon = map[slug as keyof typeof map] ?? Shovel;
  return <Icon aria-hidden="true" strokeWidth={1.6} {...props} />;
}
