'use client';

import Link from 'next/link';
import { useId, useState } from 'react';
import { ArrowRight, Check, TriangleAlert, X } from 'lucide-react';

type Bucket = { width: number; label: string; use: string };

const LOOSE = 1.25; // koeficient nakypření běžné zeminy (orientačně 1,2–1,3)
const TRUCK = 8; // m³ nakypřené zeminy na jednu jízdu (orientačně)

const num = (v: string) => {
  const n = parseFloat(v.replace(',', '.'));
  return Number.isFinite(n) && n > 0 ? n : 0;
};
const f1 = (n: number) => n.toLocaleString('cs-CZ', { maximumFractionDigits: 1 });

/** Orientační kalkulačka výkopu + kontrola průjezdu stroje. */
export default function DigCalculator({
  buckets,
  maxDepth,
  machineWidth,
}: {
  buckets: readonly Bucket[];
  maxDepth: number;
  machineWidth: number;
}) {
  const id = useId();
  const [len, setLen] = useState('12');
  const [wid, setWid] = useState('0.6');
  const [dep, setDep] = useState('1.2');
  const [gate, setGate] = useState('300');

  const L = num(len),
    W = num(wid),
    H = num(dep);
  const solid = L * W * H;
  const loose = solid * LOOSE;
  const trips = loose > 0 ? Math.ceil(loose / TRUCK) : 0;
  const bucket =
    [...buckets].filter((b) => b.width / 100 <= W + 1e-6).sort((a, b) => b.width - a.width)[0] ?? buckets[0];

  const g = num(gate) / 100;
  const gateState = g === 0 ? 'empty' : g >= machineWidth + 0.1 ? 'ok' : g >= machineWidth ? 'tight' : 'no';

  return (
    <div className="calc">
      <form className="calc__card" onSubmit={(e) => e.preventDefault()} aria-labelledby={`${id}-t1`}>
        <h3 className="h3" id={`${id}-t1`}>
          Kolik toho vykopeme?
        </h3>
        <div className="calc__inputs">
          <label>
            <span className="mono">Délka (m)</span>
            <input inputMode="decimal" value={len} onChange={(e) => setLen(e.target.value)} />
          </label>
          <label>
            <span className="mono">Šířka (m)</span>
            <select value={wid} onChange={(e) => setWid(e.target.value)}>
              {[...new Set(buckets.map((b) => b.width))].map((w) => (
                <option key={w} value={String(w / 100)}>
                  {f1(w / 100)} m – lžíce {w} cm
                </option>
              ))}
              <option value="2">2 m – plošný výkop</option>
              <option value="4">4 m – plošný výkop</option>
              <option value="8">8 m – základová deska</option>
            </select>
          </label>
          <label>
            <span className="mono">Hloubka (m)</span>
            <input inputMode="decimal" value={dep} onChange={(e) => setDep(e.target.value)} />
          </label>
        </div>
        <dl className="calc__out" aria-live="polite">
          <div>
            <dt className="mono">Objem v rostlém</dt>
            <dd>
              {f1(solid)} <small>m³</small>
            </dd>
          </div>
          <div>
            <dt className="mono">Po vykopání (nakypřené)</dt>
            <dd>
              {f1(loose)} <small>m³</small>
            </dd>
          </div>
          <div>
            <dt className="mono">Odvoz</dt>
            <dd>
              ≈ {trips} <small>{trips === 1 ? 'jízda' : trips >= 2 && trips <= 4 ? 'jízdy' : 'jízd'}</small>
            </dd>
          </div>
          <div>
            <dt className="mono">Vhodná lžíce</dt>
            <dd className="calc__bucket">{bucket.label}</dd>
          </div>
        </dl>
        {H > maxDepth && (
          <p className="calc__note calc__note--warn">
            <TriangleAlert size={16} aria-hidden="true" /> Hloubka nad {f1(maxDepth)} m – zavolejte, domluvíme řešení.
          </p>
        )}
        {H > 1.3 && H <= maxDepth && (
          <p className="calc__note">
            <TriangleAlert size={16} aria-hidden="true" /> U výkopů hlubších než cca 1,3 m je potřeba zajistit stěny
            (svahování nebo pažení). Poradíme.
          </p>
        )}
        <p className="small">
          Orientační výpočet: nakypření ×{f1(LOOSE)}, odvoz po cca {TRUCK} m³. Skutečnost závisí na zemině a přístupu.
        </p>
      </form>

      <form className="calc__card" onSubmit={(e) => e.preventDefault()} aria-labelledby={`${id}-t2`}>
        <h3 className="h3" id={`${id}-t2`}>
          Projede stroj k vám?
        </h3>
        <label className="calc__gate">
          <span className="mono">Šířka vjezdu / brány (cm)</span>
          <input inputMode="numeric" value={gate} onChange={(e) => setGate(e.target.value)} />
        </label>
        <div className={`calc__verdict calc__verdict--${gateState}`} aria-live="polite">
          {gateState === 'ok' && (
            <>
              <Check size={20} aria-hidden="true" /> Projede bez problémů.
            </>
          )}
          {gateState === 'tight' && (
            <>
              <TriangleAlert size={20} aria-hidden="true" /> Projede, ale těsně – raději se podíváme na místě.
            </>
          )}
          {gateState === 'no' && (
            <>
              <X size={20} aria-hidden="true" /> Stroj potřebuje {f1(machineWidth)} m. Zavolejte – často se dá vyřešit
              (např. sundáním plotového pole).
            </>
          )}
          {gateState === 'empty' && <>Zadejte šířku vjezdu.</>}
        </div>
        <ul className="calc__list">
          <li>
            Průjezdní šířka stroje <b>{f1(machineWidth)} m</b>
          </li>
          <li>
            Hmotnost <b>8 t</b> – měkký trávník nebo dlažba může utrpět, poradíme s ochranou
          </li>
          <li>
            Před výkopem je potřeba <b>vytyčit podzemní sítě</b> (plyn, elektřina, voda, sdělovací kabely)
          </li>
          <li>
            Počítejte s místem na <b>výkopek</b>, nebo objednejte odvoz
          </li>
        </ul>
        <Link className="btn btn--primary" href="/kontakt#poptavka">
          Poslat poptávku <ArrowRight size={18} aria-hidden="true" />
        </Link>
      </form>
    </div>
  );
}
