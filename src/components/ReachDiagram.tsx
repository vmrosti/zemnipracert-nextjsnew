'use client';

import { useEffect, useRef, useState } from 'react';

/**
 * Interaktivní bokorys dosahu rýpadla. Lžíce sleduje kurzor / prst
 * (v rámci pracovního prostoru), jinak se pomalu pohybuje sama.
 * Souřadnice v metrech: x od osy otáčení ramene, y od terénu (nahoru +).
 */

type P = [number, number];

const PIVOT: P = [0, 1.3];
const L1 = 3.6;
const L2 = 3.3;

function envelope(depth: number, reach: number, height: number): P[] {
  const d = depth,
    r = reach,
    h = height;
  return [
    [0.9, h],
    [r * 0.43, h + 0.4],
    [r * 0.75, h * 0.9],
    [r * 0.94, h * 0.45],
    [r, 0],
    [r * 0.96, -d * 0.37],
    [r * 0.81, -d * 0.7],
    [r * 0.58, -d * 0.93],
    [r * 0.32, -d],
    [1.0, -d * 0.95],
    [0.8, -d * 0.5],
    [0.9, 0],
  ];
}

function inside(p: P, poly: P[]) {
  let c = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i];
    const [xj, yj] = poly[j];
    if (yi > p[1] !== yj > p[1] && p[0] < ((xj - xi) * (p[1] - yi)) / (yj - yi) + xi) c = !c;
  }
  return c;
}
function clampTo(p: P, poly: P[]): P {
  if (inside(p, poly)) return p;
  let best: P = poly[0];
  let bd = Infinity;
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i],
      b = poly[(i + 1) % poly.length];
    const abx = b[0] - a[0],
      aby = b[1] - a[1];
    const t = Math.max(0, Math.min(1, ((p[0] - a[0]) * abx + (p[1] - a[1]) * aby) / (abx * abx + aby * aby)));
    const q: P = [a[0] + abx * t, a[1] + aby * t];
    const d = (q[0] - p[0]) ** 2 + (q[1] - p[1]) ** 2;
    if (d < bd) {
      bd = d;
      best = q;
    }
  }
  return best;
}
function ik(tip: P) {
  const D: P = [tip[0] - 0.15, tip[1] + 0.75];
  const dx = D[0] - PIVOT[0],
    dy = D[1] - PIVOT[1];
  const d = Math.min(Math.max(Math.hypot(dx, dy), Math.abs(L1 - L2) + 0.01), L1 + L2 - 0.01);
  const base = Math.atan2(dy, dx);
  const alpha = Math.acos((L1 * L1 + d * d - L2 * L2) / (2 * L1 * d));
  const t1 = base + alpha;
  const E: P = [PIVOT[0] + Math.cos(t1) * L1, PIVOT[1] + Math.sin(t1) * L1];
  const t2 = Math.atan2(D[1] - E[1], D[0] - E[0]);
  const Dd: P = [E[0] + Math.cos(t2) * L2, E[1] + Math.sin(t2) * L2];
  return { E, D: Dd };
}
const fmt = (n: number) => n.toLocaleString('cs-CZ', { minimumFractionDigits: 1, maximumFractionDigits: 1 });

export default function ReachDiagram({ depth, reach, height }: { depth: number; reach: number; height: number }) {
  const env = envelope(depth, reach, height);
  const svgRef = useRef<SVGSVGElement>(null);
  const [tip, setTip] = useState<P>([reach * 0.55, -depth * 0.6]);
  const [manual, setManual] = useState(false);

  useEffect(() => {
    if (manual) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let raf = 0;
    const start = performance.now();
    const loop = (now: number) => {
      const t = (now - start) / 1000;
      const x = reach * (0.55 + 0.3 * Math.sin(t * 0.5));
      const y = -depth * (0.5 + 0.42 * Math.sin(t * 0.37 + 1));
      setTip(clampTo([x, y], env));
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [manual, depth, reach]);

  const toWorld = (e: React.PointerEvent) => {
    const svg = svgRef.current;
    if (!svg) return null;
    const pt = svg.createSVGPoint();
    pt.x = e.clientX;
    pt.y = e.clientY;
    const m = svg.getScreenCTM();
    if (!m) return null;
    const p = pt.matrixTransform(m.inverse());
    return [p.x, -p.y] as P;
  };
  const onMove = (e: React.PointerEvent) => {
    const p = toWorld(e);
    if (!p) return;
    setManual(true);
    setTip(clampTo(p, env));
  };

  const { E, D } = ik(tip);
  const ang = Math.atan2(tip[1] - D[1], tip[0] - D[0]);
  const bucket = [
    [D[0], D[1]],
    [D[0] + Math.cos(ang + 0.9) * 0.55, D[1] + Math.sin(ang + 0.9) * 0.55],
    [tip[0], tip[1]],
  ]
    .map(([x, y]) => `${x},${-y}`)
    .join(' ');
  const below = Math.max(0, -tip[1]);
  const dist = Math.max(0, tip[0]);

  return (
    <div className="reach">
      <div className="reach__readout" aria-live="polite">
        <div>
          <span className="mono">Hloubka pod terénem</span>
          <strong>{fmt(below)} m</strong>
        </div>
        <div>
          <span className="mono">Vzdálenost od osy ramene</span>
          <strong>{fmt(dist)} m</strong>
        </div>
        <div>
          <span className="mono">Výška nad terénem</span>
          <strong>{fmt(Math.max(0, tip[1]))} m</strong>
        </div>
      </div>
      <svg
        ref={svgRef}
        className="reach__svg"
        viewBox={`-6.4 ${-height - 1.6} ${reach + 8} ${height + depth + 2.6}`}
        role="img"
        aria-label={`Pracovní dosah rýpadla: hloubka výkopu až ${fmt(depth)} m, dosah na úrovni terénu přibližně ${fmt(reach)} m, výška vysypání přibližně ${fmt(height)} m.`}
        onPointerMove={onMove}
        onPointerDown={onMove}
        onPointerLeave={() => setManual(false)}
      >
        <defs>
          <pattern id="reach-soil" width="0.5" height="0.5" patternUnits="userSpaceOnUse">
            <circle cx="0.12" cy="0.14" r="0.035" className="reach__dot" />
            <circle cx="0.37" cy="0.38" r="0.025" className="reach__dot" />
          </pattern>
        </defs>
        {/* mřížka po 1 m */}
        {Array.from({ length: Math.ceil(depth + height) + 2 }, (_, i) => {
          const y = -Math.ceil(height) - 1 + i;
          return <line key={`h${i}`} x1={-6.4} x2={reach + 1.6} y1={y} y2={y} className="reach__grid" />;
        })}
        {Array.from({ length: Math.ceil(reach) + 8 }, (_, i) => (
          <line key={`v${i}`} x1={-6 + i} x2={-6 + i} y1={-height - 1.6} y2={depth + 1} className="reach__grid" />
        ))}
        {/* zemina */}
        <rect x={-6.4} y={0} width={reach + 8} height={depth + 1} className="reach__soil" />
        <rect x={-6.4} y={0} width={reach + 8} height={depth + 1} fill="url(#reach-soil)" />
        {/* pracovní prostor */}
        <polygon points={env.map(([x, y]) => `${x},${-y}`).join(' ')} className="reach__env" />
        <line x1={-6.4} x2={reach + 1.6} y1={0} y2={0} className="reach__ground" />

        {/* kóty */}
        <g className="reach__dim">
          <line x1={reach * 0.32} x2={reach * 0.32} y1={0} y2={depth} />
          <text x={reach * 0.32 + 0.15} y={depth / 2}>{`${fmt(depth)} m`}</text>
          <line x1={0} x2={reach} y1={-0.35} y2={-0.35} />
          <text x={reach / 2} y={-0.5} textAnchor="middle">{`≈ ${fmt(reach)} m`}</text>
          <line x1={reach * 0.43} x2={reach * 0.43} y1={0} y2={-height - 0.4} />
          <text x={reach * 0.43 + 0.15} y={-height + 0.4}>{`≈ ${fmt(height)} m`}</text>
        </g>

        {/* stroj (bokorys podle skutečných proporcí JCB 3CX) */}
        <MachineSide />
        {/* rameno */}
        <g className="reach__arm">
          <line x1={PIVOT[0]} y1={-PIVOT[1]} x2={E[0]} y2={-E[1]} className="reach__boom" />
          <line x1={E[0]} y1={-E[1]} x2={D[0]} y2={-D[1]} className="reach__dipper" />
          <polygon points={bucket} className="reach__bucket" />
          <circle cx={PIVOT[0]} cy={-PIVOT[1]} r={0.16} />
          <circle cx={E[0]} cy={-E[1]} r={0.14} />
          <circle cx={D[0]} cy={-D[1]} r={0.11} />
        </g>
        <circle cx={tip[0]} cy={-tip[1]} r={0.26} className="reach__tip" />
      </svg>
      <p className="small">
        Přejeďte myší (nebo prstem) přes nákres – lžíce ukáže, kam stroj dosáhne. Hodnoty jsou orientační, přesné
        možnosti ověříme na místě.
      </p>
    </div>
  );
}

/** Bokorys traktorbagru v metrech (x doleva = dopředu, y nahoru; v SVG se y obrací). */
const pts = (a: P[]) => a.map(([x, y]) => `${x},${-y}`).join(' ');
const arc = (cx: number, cy: number, rr: number, a0: number, a1: number) => {
  const p = (a: number) => `${cx + Math.cos((a * Math.PI) / 180) * rr},${-(cy + Math.sin((a * Math.PI) / 180) * rr)}`;
  return `M${p(a0)} A${rr} ${rr} 0 0 0 ${p(a1)}`;
};
function Wheel({ x, y, r }: { x: number; y: number; r: number }) {
  return (
    <g>
      <circle cx={x} cy={-y} r={r} className="reach__tyre" />
      <circle cx={x} cy={-y} r={r - 0.07} className="reach__tread" />
      <circle cx={x} cy={-y} r={r * 0.56} className="reach__rim" />
      <circle cx={x} cy={-y} r={r * 0.2} className="reach__hub" />
    </g>
  );
}
function MachineSide() {
  return (
    <g className="reach__machine">
      {/* zadní rám, otoč, patka */}
      <polygon points={pts([[-0.55, 0.55], [0.0, 0.55], [0.0, 1.55], [-0.55, 1.55]])} className="reach__y" />
      <rect x={-0.2} y={-1.75} width={0.42} height={1.2} rx={0.06} className="reach__y2" />
      <rect x={0.04} y={-1.5} width={0.22} height={1.38} rx={0.04} className="reach__y" />
      <rect x={-0.12} y={-0.08} width={0.5} height={0.08} rx={0.02} className="reach__dark" />
      {/* spodek pod kabinou, nádrž */}
      <rect x={-2.42} y={-1.28} width={1.95} height={0.72} rx={0.06} className="reach__dark" />
      {/* kapota se sklonem k masce + maska */}
      <polygon points={pts([[-2.38, 1.94], [-3.82, 1.7], [-3.92, 1.58], [-3.92, 1.0], [-2.38, 1.0]])} className="reach__y" />
      <rect x={-3.99} y={-1.6} width={0.1} height={0.58} rx={0.03} className="reach__dark" />
      <rect x={-4.12} y={-1.02} width={0.72} height={0.5} rx={0.06} className="reach__y2" />
      {/* výfuk */}
      <rect x={-2.66} y={-3.0} width={0.09} height={1.12} rx={0.04} className="reach__chrome" />
      {/* kabina */}
      <polygon points={pts([[-0.47, 1.18], [-0.62, 2.82], [-2.36, 2.82], [-2.38, 1.18]])} className="reach__glass" />
      <line x1={-1.45} y1={-1.2} x2={-1.47} y2={-2.8} className="reach__pillar" />
      <rect x={-2.48} y={-2.98} width={2.0} height={0.17} rx={0.07} className="reach__y" />
      {[-2.3, -2.14, -1.98].map((x) => (
        <circle key={x} cx={x} cy={-2.79} r={0.045} className="reach__lamp" />
      ))}
      {/* blatníky */}
      <path d={arc(-1.305, 0.72, 0.85, 12, 168)} className="reach__fender" />
      <path d={arc(-3.44, 0.51, 0.64, 25, 155)} className="reach__fender" />
      <Wheel x={-1.305} y={0.72} r={0.72} />
      <Wheel x={-3.44} y={0.51} r={0.53} />
      {/* přední nakladač: rameno, jeden válec, lopata */}
      <polyline points={pts([[-2.42, 1.15], [-4.1, 0.9], [-4.86, 0.48]])} className="reach__loader" />
      <rect x={-3.44} y={-2.02} width={0.18} height={0.42} rx={0.04} className="reach__y" />
      <line x1={-3.35} y1={-1.95} x2={-4.66} y2={-1.18} className="reach__rod" />
      <line x1={-3.35} y1={-1.95} x2={-4.05} y2={-1.54} className="reach__barrel" />
      <line x1={-4.66} y1={-1.18} x2={-5.12} y2={-0.92} className="reach__link" />
      <polygon points={pts([[-5.06, 0.98], [-5.18, 0.12], [-5.86, 0.03], [-5.42, 0.98]])} className="reach__steel" />
      <circle cx={-2.42} cy={-1.15} r={0.07} className="reach__pin" />
      <circle cx={-4.86} cy={-0.48} r={0.06} className="reach__pin" />
    </g>
  );
}
