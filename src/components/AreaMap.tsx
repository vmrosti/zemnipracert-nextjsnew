'use client';

import { useState } from 'react';
import Link from 'next/link';
import { MapPin } from 'lucide-react';
import { areas, distanceKm, kmXY } from '@/content/areas';

const km = kmXY;
const dist = (lat: number, lng: number) => distanceKm({ lat, lng });
const TOWNS = areas.filter((a) => a.slug !== 'velke-mezirici');

/** Dálnice D1 – zjednodušená trasa přes oblast */
const D1: [number, number][] = [
  [49.418, 15.76],
  [49.388, 15.87],
  [49.365, 15.95],
  [49.343, 16.02],
  [49.322, 16.11],
  [49.296, 16.2],
  [49.276, 16.3],
].map(([la, ln]) => {
  const [x, y] = km(la, ln);
  return [x, -y];
});

const towns = TOWNS.map((t) => {
  const [x, y] = km(t.lat, t.lng);
  return { ...t, x, y: -y, d: dist(t.lat, t.lng) };
}).sort((a, b) => a.d - b.d);

export default function AreaMap() {
  const [hot, setHot] = useState<string | null>(null);
  const fmt = (d: number) => `${Math.round(d)} km`;

  return (
    <div className="area" data-hot={hot ? '' : undefined}>
      <ul className="area__list" onPointerLeave={() => setHot(null)}>
        <li className="area__home">
          <Link href="/lokality/velke-mezirici">
            <MapPin size={18} aria-hidden="true" />
            <span>Velké Meziříčí</span>
            <b>základna</b>
          </Link>
        </li>
        {towns.map((t) => (
          <li key={t.name} data-on={hot === t.name || undefined} onPointerEnter={() => setHot(t.name)}>
            <Link href={`/lokality/${t.slug}`} onFocus={() => setHot(t.name)} onBlur={() => setHot(null)}>
              <span>{t.name}</span>
              <b>{fmt(t.d)}</b>
            </Link>
          </li>
        ))}
      </ul>

      <figure className="area__map">
        <svg viewBox="-22 -27 50 45" role="img" aria-labelledby="area-map-title">
          <title id="area-map-title">Mapa oblasti, kde pracujeme – okruh kolem Velkého Meziříčí</title>
          <defs>
            <radialGradient id="area-glow">
              <stop offset="0" stopColor="#f5b400" stopOpacity="0.3" />
              <stop offset="1" stopColor="#f5b400" stopOpacity="0" />
            </radialGradient>
            <pattern id="area-grid" width="5" height="5" patternUnits="userSpaceOnUse">
              <path d="M5 0H0V5" fill="none" stroke="rgb(255 255 255 / 0.05)" strokeWidth="0.08" />
            </pattern>
          </defs>
          <rect x="-22" y="-27" width="50" height="45" fill="url(#area-grid)" />
          <circle r="22" fill="url(#area-glow)" />
          {[10, 20, 30].map((r) => (
            <g key={r}>
              <circle r={r} className="area__ring" />
              <text x={-r * 0.707 - 0.5} y={r * 0.707 + 1.2} textAnchor="end" className="area__ring-l">
                {r} km
              </text>
            </g>
          ))}
          <polyline points={D1.map((p) => p.join(',')).join(' ')} className="area__road" />
          <g transform={`translate(${D1[5][0] + 1.6} ${D1[5][1] + 2.6})`}>
            <rect x="-1.5" y="-1.05" width="3" height="2.1" rx="0.4" className="area__shield" />
            <text className="area__shield-t">D1</text>
          </g>
          {towns.map((t) => (
            <g
              key={t.name}
              className="area__town"
              data-on={hot === t.name || undefined}
              transform={`translate(${t.x} ${t.y})`}
              onPointerEnter={() => setHot(t.name)}
              onPointerLeave={() => setHot(null)}
            >
              <line x1={-t.x} y1={-t.y} x2={0} y2={0} className="area__ray" />
              <circle r="0.75" className="area__dot" />
              <text x={t.anchor === 'end' ? -1.2 : 1.2} y="0.4" textAnchor={t.anchor ?? 'start'} className="area__name">
                {t.name}
              </text>
              <text x={t.anchor === 'end' ? -1.2 : 1.2} y="1.75" textAnchor={t.anchor ?? 'start'} className="area__km">
                {fmt(t.d)}
              </text>
            </g>
          ))}
          <circle r="2.6" className="area__pulse" />
          <circle r="1.25" className="area__home-dot" />
          <text y="-2.2" textAnchor="middle" className="area__home-t">
            Velké Meziříčí
          </text>
        </svg>
        <figcaption className="mono">Vzdálenosti vzdušnou čarou · po domluvě jezdíme i dál</figcaption>
      </figure>
    </div>
  );
}
