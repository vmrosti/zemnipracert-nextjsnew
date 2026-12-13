'use client';

import { useEffect, useRef } from 'react';

/**
 * 3D diorama ve WebGL (bez knihoven): řez terénem s vrstvami zeminy, výkop
 * a traktorbagr, který plynule kope a sype zeminu na hromadu.
 * – oblé hrany (zkosené kvádry s hladkými normálami), soustružené díly (kola, kužely, hromady)
 * – stínová mapa (PCF), tónování ACES, lineární barvy
 * Kreslí se jen když je scéna vidět; s „omezeným pohybem“ jeden statický snímek.
 */

type V3 = [number, number, number];
type M4 = Float32Array;

/* ---------- matice (column-major) ---------- */
const I = (): M4 => new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
const mul = (a: M4, b: M4): M4 => {
  const o = new Float32Array(16);
  for (let c = 0; c < 4; c++)
    for (let r = 0; r < 4; r++) {
      let s = 0;
      for (let k = 0; k < 4; k++) s += a[k * 4 + r] * b[c * 4 + k];
      o[c * 4 + r] = s;
    }
  return o;
};
const T = (x: number, y: number, z: number): M4 => {
  const m = I();
  m[12] = x;
  m[13] = y;
  m[14] = z;
  return m;
};
const Sc3 = (x: number, y: number, z: number): M4 => {
  const m = I();
  m[0] = x;
  m[5] = y;
  m[10] = z;
  return m;
};
const Sc = (s: number): M4 => {
  const m = I();
  m[0] = m[5] = m[10] = s;
  return m;
};
const Ry = (a: number): M4 => {
  const c = Math.cos(a),
    s = Math.sin(a);
  return new Float32Array([c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, 0, 0, 0, 1]);
};
const Rz = (a: number): M4 => {
  const c = Math.cos(a),
    s = Math.sin(a);
  return new Float32Array([c, s, 0, 0, -s, c, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
};
const Rx = (a: number): M4 => {
  const c = Math.cos(a),
    s = Math.sin(a);
  return new Float32Array([1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, 0, 0, 0, 1]);
};
const chain = (...ms: M4[]) => ms.reduce((a, b) => mul(a, b));
const persp = (fovy: number, asp: number, n: number, f: number, sx = 0, sy = 0): M4 => {
  const t = 1 / Math.tan(fovy / 2);
  return new Float32Array([t / asp, 0, 0, 0, 0, t, 0, 0, -sx, -sy, (f + n) / (n - f), -1, 0, 0, (2 * f * n) / (n - f), 0]);
};
const ortho = (s: number, n: number, f: number): M4 =>
  new Float32Array([1 / s, 0, 0, 0, 0, 1 / s, 0, 0, 0, 0, -2 / (f - n), 0, 0, 0, -(f + n) / (f - n), 1]);
const lookAt = (e: V3, c: V3): M4 => {
  let zx = e[0] - c[0],
    zy = e[1] - c[1],
    zz = e[2] - c[2];
  let l = Math.hypot(zx, zy, zz);
  zx /= l;
  zy /= l;
  zz /= l;
  let xx = zz,
    xz = -zx;
  l = Math.hypot(xx, xz);
  xx /= l;
  xz /= l;
  const yx = zy * xz,
    yy = zz * xx - zx * xz,
    yz = -zy * xx;
  return new Float32Array([
    xx, yx, zx, 0,
    0, yy, zy, 0,
    xz, yz, zz, 0,
    -(xx * e[0] + xz * e[2]),
    -(yx * e[0] + yy * e[1] + yz * e[2]),
    -(zx * e[0] + zy * e[1] + zz * e[2]),
    1,
  ]);
};
const apply = (m: M4, p: V3): V3 => [
  m[0] * p[0] + m[4] * p[1] + m[8] * p[2] + m[12],
  m[1] * p[0] + m[5] * p[1] + m[9] * p[2] + m[13],
  m[2] * p[0] + m[6] * p[1] + m[10] * p[2] + m[14],
];
const applyN = (m: M4, n: V3): V3 => {
  const v: V3 = [m[0] * n[0] + m[4] * n[1] + m[8] * n[2], m[1] * n[0] + m[5] * n[1] + m[9] * n[2], m[2] * n[0] + m[6] * n[1] + m[10] * n[2]];
  const l = Math.hypot(v[0], v[1], v[2]) || 1;
  return [v[0] / l, v[1] / l, v[2] / l];
};
const deg = (d: number) => (d * Math.PI) / 180;

/* ---------- barvy (sRGB, v shaderu se převádí do lineárních) ---------- */
const hex = (h: string): V3 => [parseInt(h.slice(1, 3), 16) / 255, parseInt(h.slice(3, 5), 16) / 255, parseInt(h.slice(5, 7), 16) / 255];
const C = {
  grass: hex('#8fae4a'),
  topsoil: hex('#5a4030'),
  clay: hex('#b8824e'),
  sand: hex('#d9bb86'),
  gravel: hex('#9b968c'),
  rock: hex('#8a857d'),
  yellow: hex('#f0ab12'),
  yellowDark: hex('#d39a00'),
  black: hex('#24272b'),
  tire: hex('#2b2826'),
  bucket: hex('#5d5550'),
  steel: hex('#9aa1a8'),
  chrome: hex('#d6dadf'),
  glass: hex('#5d7182'),
  dark: hex('#34373b'),
  rim: hex('#f2a900'),
  orange: hex('#ff8a1f'),
  pipe: hex('#e0742f'),
  white: hex('#f2f2ee'),
  light: hex('#fff2c4'),
};
/** Materiály: 0 lak/kov, 1 zemina, 2 tráva, 3 svítí, 4 zachytávač stínu */
const MAT = { paint: 0, soil: 1, grass: 2, emit: 3, catcher: 4 } as const;

/* ---------- stavebnice meshů ---------- */
class Mesh {
  pos: number[] = [];
  nor: number[] = [];
  col: number[] = [];
  mat: number[] = [];
  m: number = MAT.paint;
  g = 0.35;
  set(m: number, g: number) {
    this.m = m;
    this.g = g;
    return this;
  }
  v(p: V3, n: V3, c: V3) {
    this.pos.push(p[0], p[1], p[2]);
    this.nor.push(n[0], n[1], n[2]);
    this.col.push(c[0], c[1], c[2]);
    this.mat.push(this.m, this.g);
  }
  quad(M: M4, P: V3[], N: V3[], c: V3) {
    const p = P.map((x) => apply(M, x));
    const n = N.map((x) => applyN(M, x));
    this.v(p[0], n[0], c);
    this.v(p[1], n[1], c);
    this.v(p[2], n[2], c);
    this.v(p[0], n[0], c);
    this.v(p[2], n[2], c);
    this.v(p[3], n[3], c);
  }
  /** Kvádr se zkosenými hranami (poloosy h, zkosení r) – hladké stínování hran. */
  rbox(M: M4, h: V3, r: number, c: V3) {
    r = Math.min(r, h[0] * 0.95, h[1] * 0.95, h[2] * 0.95);
    const pt = (a: number, va: number, b: number, vb: number, cc: number, vc: number): V3 => {
      const p: V3 = [0, 0, 0];
      p[a] = va;
      p[b] = vb;
      p[cc] = vc;
      return p;
    };
    const e = (a: number, s: number): V3 => {
      const n: V3 = [0, 0, 0];
      n[a] = s;
      return n;
    };
    for (let a = 0; a < 3; a++) {
      const b = (a + 1) % 3,
        cc = (a + 2) % 3;
      for (const s of [-1, 1]) {
        const hb = h[b] - r,
          hc = h[cc] - r;
        const n = e(a, s);
        this.quad(M, [pt(a, s * h[a], b, -hb, cc, -hc), pt(a, s * h[a], b, hb, cc, -hc), pt(a, s * h[a], b, hb, cc, hc), pt(a, s * h[a], b, -hb, cc, hc)], [n, n, n, n], c);
      }
    }
    if (r <= 0) return;
    const pairs: [number, number, number][] = [
      [0, 1, 2],
      [0, 2, 1],
      [1, 2, 0],
    ];
    for (const [a, b, cc] of pairs)
      for (const sa of [-1, 1])
        for (const sb of [-1, 1]) {
          const hc = h[cc] - r;
          const A = (cs: number) => pt(a, sa * h[a], b, sb * (h[b] - r), cc, cs * hc);
          const B = (cs: number) => pt(a, sa * (h[a] - r), b, sb * h[b], cc, cs * hc);
          const na = e(a, sa),
            nb = e(b, sb);
          this.quad(M, [A(-1), A(1), B(1), B(-1)], [na, na, nb, nb], c);
        }
    for (const sx of [-1, 1])
      for (const sy of [-1, 1])
        for (const sz of [-1, 1]) {
          const P: V3[] = [
            [sx * h[0], sy * (h[1] - r), sz * (h[2] - r)],
            [sx * (h[0] - r), sy * h[1], sz * (h[2] - r)],
            [sx * (h[0] - r), sy * (h[1] - r), sz * h[2]],
          ];
          const N: V3[] = [
            [sx, 0, 0],
            [0, sy, 0],
            [0, 0, sz],
          ];
          for (let i = 0; i < 3; i++) this.v(apply(M, P[i]), applyN(M, N[i]), c);
        }
  }
  /** Kvádr zadaný rozsahy. */
  rb(M: M4, x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, r: number, c: V3) {
    this.rbox(mul(M, T((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2)), [(x1 - x0) / 2, (y1 - y0) / 2, (z1 - z0) / 2], r, c);
  }
  /** Nosník mezi dvěma body v rovině XY. */
  beam(M: M4, p0: [number, number], p1: [number, number], z: number, hy: number, hz: number, r: number, c: V3) {
    const dx = p1[0] - p0[0],
      dy = p1[1] - p0[1];
    const L = Math.hypot(dx, dy);
    this.rbox(chain(M, T((p0[0] + p1[0]) / 2, (p0[1] + p1[1]) / 2, z), Rz(Math.atan2(dy, dx))), [L / 2, hy, hz], r, c);
  }
  /** Hladký obloukový pás (blatník) kolem osy Z se středem (cx, cy). */
  arcStrip(M: M4, cx: number, cy: number, r: number, a0: number, a1: number, z0: number, z1: number, th: number, c: V3) {
    const n = 28;
    const P = (a: number, rr: number, z: number): V3 => [cx + Math.cos(a) * rr, cy + Math.sin(a) * rr, z];
    for (let i = 0; i < n; i++) {
      const u0 = deg(a0 + ((a1 - a0) * i) / n),
        u1 = deg(a0 + ((a1 - a0) * (i + 1)) / n);
      const n0: V3 = [Math.cos(u0), Math.sin(u0), 0],
        n1: V3 = [Math.cos(u1), Math.sin(u1), 0];
      const i0: V3 = [-n0[0], -n0[1], 0],
        i1: V3 = [-n1[0], -n1[1], 0];
      this.quad(M, [P(u0, r + th, z0), P(u1, r + th, z0), P(u1, r + th, z1), P(u0, r + th, z1)], [n0, n1, n1, n0], c);
      this.quad(M, [P(u0, r, z0), P(u1, r, z0), P(u1, r, z1), P(u0, r, z1)], [i0, i1, i1, i0], c);
      for (const [z, nz] of [
        [z0, -1],
        [z1, 1],
      ] as const) {
        const N: V3 = [0, 0, nz];
        this.quad(M, [P(u0, r, z), P(u1, r, z), P(u1, r + th, z), P(u0, r + th, z)], [N, N, N, N], c);
      }
    }
  }
  /** Plochý konvexní mnohoúhelník v rovině z (bočnice). */
  plate(M: M4, pts: [number, number][], z: number, nz: number, c: V3) {
    const n = applyN(M, [0, 0, nz]);
    const P = pts.map((q) => apply(M, [q[0], q[1], z]));
    for (let i = 1; i < P.length - 1; i++) {
      this.v(P[0], n, c);
      this.v(P[i], n, c);
      this.v(P[i + 1], n, c);
    }
  }
  /** Kvádr podél úsečky p0→p1 ve 3D (průřez hx × hz). */
  seg3(M: M4, p0: V3, p1: V3, hs: [number, number], r: number, c: V3) {
    const d: V3 = [p1[0] - p0[0], p1[1] - p0[1], p1[2] - p0[2]];
    const L = Math.hypot(d[0], d[1], d[2]);
    const y: V3 = [d[0] / L, d[1] / L, d[2] / L];
    let x: V3 = [y[1], -y[0], 0];
    const lx = Math.hypot(x[0], x[1]) || 1;
    x = [x[0] / lx, x[1] / lx, 0];
    const z: V3 = [x[1] * y[2] - x[2] * y[1], x[2] * y[0] - x[0] * y[2], x[0] * y[1] - x[1] * y[0]];
    const B = new Float32Array([...x, 0, ...y, 0, ...z, 0, (p0[0] + p1[0]) / 2, (p0[1] + p1[1]) / 2, (p0[2] + p1[2]) / 2, 1]);
    this.rbox(mul(M, B), [hs[0], L / 2, hs[1]], r, c);
  }
  /** Statický hydraulický válec (pouzdro + píst) v rovině XY. */
  ram(M: M4, p0: [number, number], p1: [number, number], z: number, barrel: number, r: number) {
    const L = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]);
    const k = Math.min(barrel, L * 0.9) / L;
    const pm: [number, number] = [p0[0] + (p1[0] - p0[0]) * k, p0[1] + (p1[1] - p0[1]) * k];
    const keep = [this.m, this.g] as const;
    this.set(MAT.paint, 0.95);
    this.beam(M, p0, p1, z, r * 0.5, r * 0.5, r * 0.45, C.chrome);
    this.set(MAT.paint, 0.35);
    this.beam(M, p0, pm, z, r, r, r * 0.9, C.black);
    this.set(keep[0], keep[1]);
  }
  /** Rotační těleso kolem osy Y z profilu [r, y] (zdola nahoru), hladké normály. */
  revolve(M: M4, prof: [number, number][], c: V3, seg = 32, wobble?: (a: number) => number) {
    const sn: [number, number][] = [];
    for (let j = 0; j < prof.length - 1; j++) {
      const dr = prof[j + 1][0] - prof[j][0],
        dy = prof[j + 1][1] - prof[j][1];
      const L = Math.hypot(dr, dy) || 1;
      sn.push([dy / L, -dr / L]);
    }
    const blend = (a: [number, number], b: [number, number]): [number, number] => {
      if (a[0] * b[0] + a[1] * b[1] < 0.6) return a;
      const x = a[0] + b[0],
        y = a[1] + b[1];
      const l = Math.hypot(x, y) || 1;
      return [x / l, y / l];
    };
    for (let j = 0; j < prof.length - 1; j++) {
      const n0 = j > 0 ? blend(sn[j], sn[j - 1]) : sn[j];
      const n1 = j < sn.length - 1 ? blend(sn[j], sn[j + 1]) : sn[j];
      for (let i = 0; i < seg; i++) {
        const a0 = (i / seg) * Math.PI * 2,
          a1 = ((i + 1) / seg) * Math.PI * 2;
        const w0 = wobble ? wobble(a0) : 1,
          w1 = wobble ? wobble(a1) : 1;
        const P = (k: number, a: number, w: number): V3 => [prof[k][0] * w * Math.cos(a), prof[k][1], prof[k][0] * w * Math.sin(a)];
        const N = (n: [number, number], a: number): V3 => [n[0] * Math.cos(a), n[1], n[0] * Math.sin(a)];
        this.quad(M, [P(j, a0, w0), P(j, a1, w1), P(j + 1, a1, w1), P(j + 1, a0, w0)], [N(n0, a0), N(n0, a1), N(n1, a1), N(n1, a0)], c);
      }
    }
  }
  /** Kolo: pneumatika + disk + náboj. Osa kola = Z. */
  wheel(M: M4, R: number, w: number) {
    const W = chain(M, Rx(Math.PI / 2));
    const hw = w / 2,
      ri = R * 0.58,
      b = R * 0.16;
    this.set(MAT.paint, 0.08);
    this.revolve(W, [[ri, -hw], [R - b, -hw], [R - 0.03, -hw + b], [R - 0.03, hw - b], [R - b, hw], [ri, hw]], C.tire, 40);
    // dezén – šípové bloky
    const NL = 22;
    for (let k = 0; k < NL; k++)
      for (const sd of [-1, 1]) {
        const a = ((k + (sd > 0 ? 0.5 : 0)) / NL) * Math.PI * 2;
        this.rbox(chain(W, Ry(-a), T(R - 0.035, sd * hw * 0.42, 0), Rx(sd * 0.6)), [0.05, hw * 0.4, 0.06], 0.025, C.tire);
      }
    this.set(MAT.paint, 0.55);
    this.revolve(W, [[0, -hw + 0.1], [ri * 0.9, -hw + 0.08], [ri, -hw + 0.12], [ri, hw - 0.12], [ri * 0.9, hw - 0.08], [0, hw - 0.1]], C.rim, 32);
    this.set(MAT.paint, 0.45);
    for (const s of [-1, 1]) {
      const y = s * (hw - 0.09);
      this.revolve(W, s > 0 ? [[R * 0.24, y], [R * 0.2, y + 0.07], [0, y + 0.09]] : [[0, y - 0.09], [R * 0.2, y - 0.07], [R * 0.24, y]], C.black, 20);
      for (let k = 0; k < 8; k++) {
        const a = (k / 8) * Math.PI * 2;
        this.rbox(chain(W, Ry(-a), T(R * 0.32, y + s * 0.02, 0)), [0.025, 0.025, 0.025], 0.012, C.steel);
      }
    }
  }
}

/* Rozměry scény (metry, přibližně) */
const BX = 6.2,
  BZ = 4.2,
  BOTTOM = -3.1;
const PIT = { x0: 0.5, x1: 4.6, z0: -1.7, z1: 1.7, floor: -2.3 };
const LAYERS: [number, number, V3][] = [
  [-0.14, -0.75, C.topsoil],
  [-0.75, -1.5, C.clay],
  [-1.5, -2.0, C.sand],
  [-2.0, BOTTOM, C.gravel],
];
const MACHINE_X = -2.55;
/** Otočný čep ramene (dle JCB 3CX: střed otoče ~1,36 m za zadní nápravou). */
const HOE: V3 = [MACHINE_X + 2.3, 1.05, 0];
const BOOM_L = 2.7,
  DIP_L = 2.3;

function buildGround() {
  const m = new Mesh();
  const I0 = I();
  m.set(MAT.soil, 0.05);
  for (const [ya, yb, col] of LAYERS) {
    const parts: [number, number][] = yb >= PIT.floor || ya <= PIT.floor ? [[yb, ya]] : [[PIT.floor, ya], [yb, PIT.floor]];
    for (const [y0, y1] of parts) {
      if (y0 < PIT.floor - 1e-6) {
        m.rb(I0, -BX, BX, y0, y1, -BZ, BZ, 0, col);
        continue;
      }
      m.rb(I0, -BX, PIT.x0, y0, y1, -BZ, BZ, 0, col);
      m.rb(I0, PIT.x1, BX, y0, y1, -BZ, BZ, 0, col);
      m.rb(I0, PIT.x0, PIT.x1, y0, y1, PIT.z1, BZ, 0, col);
      m.rb(I0, PIT.x0, PIT.x1, y0, y1, -BZ, PIT.z0, 0, col);
    }
  }
  m.set(MAT.grass, 0.1);
  for (const [x0, x1, z0, z1] of [
    [-BX, PIT.x0, -BZ, BZ],
    [PIT.x1, BX, -BZ, BZ],
    [PIT.x0, PIT.x1, PIT.z1, BZ],
    [PIT.x0, PIT.x1, -BZ, PIT.z0],
  ])
    m.rb(I0, x0, x1, -0.14, 0.0, z0, z1, 0.035, C.grass);

  // kameny na dně jámy
  m.set(MAT.soil, 0.2);
  for (let i = 0; i < 7; i++) {
    const x = PIT.x0 + 0.6 + ((i * 1.37) % 3.2);
    const z = -1.2 + ((i * 0.91) % 2.4);
    const s = 0.12 + (i % 3) * 0.06;
    m.rbox(chain(T(x, PIT.floor + s * 0.7, z), Ry(i * 1.3), Rz(i * 0.4)), [s * 1.3, s * 0.8, s], s * 0.5, C.rock);
  }
  // hromady výkopku (oblé, nepravidelné)
  m.set(MAT.soil, 0.05);
  const mound = (cx: number, cz: number, r: number, h: number, col: V3, seed: number) =>
    m.revolve(
      T(cx, 0, cz),
      [[0, 0.0], [r, 0.0], [r * 0.82, h * 0.32], [r * 0.55, h * 0.72], [r * 0.25, h * 0.95], [0, h]],
      col,
      36,
      (a) => 1 + 0.08 * Math.sin(3 * a + seed) + 0.05 * Math.sin(7 * a + seed * 2),
    );
  mound(-0.3, -2.85, 1.45, 1.15, C.clay, 1);
  mound(1.05, -3.25, 0.85, 0.6, C.topsoil, 2);
  // trubky připravené na přípojku
  m.set(MAT.paint, 0.45);
  for (const y of [0.2, 0.6]) {
    const M = chain(T(2.6, y, PIT.z1 + 1.0), Rz(Math.PI / 2));
    m.revolve(M, [[0.11, -1.7], [0.2, -1.7], [0.2, 1.7], [0.11, 1.7]], C.pipe, 28);
    m.revolve(M, [[0.2, -1.76], [0.235, -1.72], [0.235, -1.45], [0.2, -1.4]], C.pipe, 28);
  }
  // dopravní kužely
  for (const [x, z] of [
    [5.1, 2.1],
    [5.1, -2.1],
    [0.1, 2.3],
  ]) {
    const M = T(x, 0, z);
    m.set(MAT.paint, 0.2);
    m.rb(M, -0.24, 0.24, 0, 0.06, -0.24, 0.24, 0.03, C.black);
    m.set(MAT.paint, 0.5);
    m.revolve(M, [[0.17, 0.06], [0.12, 0.3], [0.1, 0.36]], C.orange, 24);
    m.revolve(M, [[0.1, 0.36], [0.08, 0.46]], C.white, 24);
    m.revolve(M, [[0.08, 0.46], [0.03, 0.66], [0, 0.67]], C.orange, 24);
  }
  return m;
}

/** Body kvadratické Bézierovy křivky. */
const bez = (a: [number, number], c: [number, number], b: [number, number], n: number) =>
  Array.from({ length: n + 1 }, (_, i) => {
    const t = i / n,
      u = 1 - t;
    return [u * u * a[0] + 2 * u * t * c[0] + t * t * b[0], u * u * a[1] + 2 * u * t * c[1] + t * t * b[1]] as [number, number];
  });
/** Skořepina lžíce: plech po křivce + bočnice (konvexní profil). */
function shell(m: Mesh, M: M4, pts: [number, number][], hz: number, th: number, c: V3) {
  for (let i = 0; i < pts.length - 1; i++) m.beam(M, pts[i], pts[i + 1], 0, th, hz, th * 0.6, c);
  for (const s of [-1, 1]) m.plate(M, pts, s * hz, s, c);
}

function buildMachine() {
  /* Rozměry odečtené z referenčního modelu JCB 3CX (pohledy s metrovou mřížkou):
     rozvor 2,15 m, zadní kolo Ø 1,44 m, přední Ø 1,06 m, střecha 2,95 m, kabina šíře 1,75 m. */
  const m = new Mesh();
  const M = T(MACHINE_X, 0, 0);
  const Y = C.yellow,
    K = C.black,
    D = C.dark;
  const FX = -1.13, // přední náprava
    RX = 1.0; // zadní náprava
  // podvozek, nápravy
  m.set(MAT.paint, 0.3);
  m.rb(M, -1.9, 2.1, 0.42, 0.86, -0.42, 0.42, 0.05, K);
  m.rb(M, FX - 0.1, FX + 0.1, 0.42, 0.6, -0.86, 0.86, 0.04, K);
  m.rb(M, RX - 0.11, RX + 0.11, 0.62, 0.82, -0.8, 0.8, 0.05, K);
  // přední rám nakladače / závaží pod maskou
  m.set(MAT.paint, 0.7);
  m.rb(M, -1.86, -1.45, 0.48, 0.98, -0.56, 0.56, 0.08, Y);
  // kapota: rovný spodek + horní díl skloněný k masce (1,92 m u kabiny → 1,68 m vpředu)
  m.rb(M, -1.58, -0.06, 0.86, 1.5, -0.54, 0.54, 0.09, Y);
  m.rbox(chain(M, T(-0.84, 1.62, 0), Rz(0.165)), [0.76, 0.2, 0.54], 0.15, Y);
  // maska
  m.set(MAT.paint, 0.3);
  m.rb(M, -1.64, -1.54, 0.98, 1.62, -0.44, 0.44, 0.03, D);
  m.set(MAT.paint, 0.55);
  for (let i = 0; i < 5; i++) m.rb(M, -1.66, -1.62, 1.04 + i * 0.09, 1.07 + i * 0.09, -0.38, 0.38, 0.01, K);
  m.set(MAT.emit, 0);
  for (const z of [-0.33, 0.33]) m.rb(M, -1.66, -1.58, 1.5, 1.6, z - 0.07, z + 0.07, 0.03, C.light);
  // nádrž / schránka a schůdky mezi koly
  m.set(MAT.paint, 0.35);
  for (const s of [-1, 1]) {
    m.rb(M, -0.66, 0.26, 0.56, 1.14, s > 0 ? 0.42 : -0.76, s > 0 ? 0.76 : -0.42, 0.05, D);
    m.set(MAT.paint, 0.6);
    for (const y of [0.52, 0.8]) m.rb(M, -0.05, 0.25, y, y + 0.035, s > 0 ? 0.74 : -0.92, s > 0 ? 0.92 : -0.74, 0.01, C.steel);
    m.set(MAT.paint, 0.35);
  }
  // spodek kabiny (užší, mezi zadními koly) a zadní žlutý rám
  m.rb(M, -0.08, 1.86, 0.88, 1.62, -0.7, 0.7, 0.06, D);
  m.set(MAT.paint, 0.7);
  m.rb(M, 1.7, 2.06, 0.48, 1.5, -0.78, 0.78, 0.06, Y);
  m.set(MAT.emit, 0);
  for (const z of [-0.62, 0.62]) m.rb(M, 2.04, 2.09, 1.25, 1.4, z - 0.07, z + 0.07, 0.015, hex('#ff3b2f'));
  // výfuk – světlá trubka těsně před kabinou vpravo
  m.set(MAT.paint, 0.85);
  m.revolve(mul(M, T(-0.24, 1.85, 0.25)), [[0.055, 0], [0.055, 0.85], [0.066, 0.88], [0.052, 0.92]], C.chrome, 16);
  // kabina – menší, prosklená, tmavé sloupky
  m.set(MAT.paint, 0.95);
  m.rb(M, 0.02, 1.74, 1.6, 2.62, -0.74, 0.74, 0.05, C.glass);
  m.rb(M, 0.02, 0.28, 1.16, 1.62, -0.74, 0.74, 0.04, C.glass); // dolní sklo dveří před kolem
  m.set(MAT.paint, 0.35);
  for (const x of [-0.02, 1.68]) for (const z of [-0.78, 0.68]) m.rb(M, x, x + 0.1, 1.14, 2.65, z, z + 0.1, 0.03, D); // rohové sloupky
  for (const z of [-0.78, 0.68]) m.rb(M, 0.92, 1.0, 1.6, 2.65, z, z + 0.1, 0.02, D); // dveřní sloupek
  m.rb(M, -0.02, 1.78, 2.57, 2.64, -0.78, 0.78, 0.03, D);
  m.rb(M, -0.02, 0.32, 1.1, 1.18, -0.78, 0.78, 0.02, D);
  // střecha s pracovními světly a majákem
  m.set(MAT.paint, 0.7);
  m.rb(M, -0.08, 1.84, 2.62, 2.76, -0.82, 0.82, 0.08, Y);
  m.rb(M, 0.1, 1.64, 2.74, 2.79, -0.64, 0.64, 0.04, Y);
  for (const x of [-0.12, 1.88]) {
    for (const z of [-0.5, -0.32, -0.14, 0.14, 0.32, 0.5]) {
      m.set(MAT.paint, 0.9);
      m.revolve(chain(M, T(x, 2.68, z), Rz(Math.PI / 2)), [[0, -0.035], [0.055, -0.035], [0.055, 0.035], [0, 0.04]], C.white, 14);
    }
    m.set(MAT.emit, 0);
    for (const z of [-0.68, 0.68]) m.rb(M, x - 0.035, x + 0.035, 2.64, 2.71, z - 0.05, z + 0.05, 0.02, C.orange);
  }
  m.revolve(mul(M, T(0.6, 2.79, -0.35)), [[0, 0], [0.07, 0], [0.07, 0.08], [0.042, 0.14], [0, 0.15]], C.orange, 16); // maják
  // zrcátka na ramenech před kabinou
  m.set(MAT.paint, 0.45);
  for (const s of [-1, 1]) {
    m.seg3(M, [0.02, 2.4, s * 0.76], [-0.1, 2.36, s * 0.94], [0.018, 0.018], 0.008, D);
    m.rb(M, -0.14, -0.08, 2.08, 2.36, s * 0.94 - 0.06, s * 0.94 + 0.06, 0.02, K);
  }
  // kola + tmavé blatníky (zadní navazují na kabinu)
  for (const s of [-1, 1]) {
    m.wheel(mul(M, T(RX, 0.72, s * 0.96)), 0.72, 0.42);
    m.wheel(mul(M, T(FX, 0.53, s * 1.0)), 0.53, 0.34);
    m.set(MAT.paint, 0.35);
    m.arcStrip(M, RX, 0.72, 0.8, 22, 168, s * 0.96 - 0.27, s * 0.96 + 0.27, 0.06, D);
    m.arcStrip(M, FX, 0.53, 0.6, 30, 150, s * 1.0 - 0.2, s * 1.0 + 0.2, 0.05, D);
  }
  // ---- přední nakladač: ramena po stranách kapoty, nad předními koly ----
  const pL: [number, number] = [-0.12, 1.3],
    kL: [number, number] = [-1.82, 1.12],
    bL: [number, number] = [-2.54, 0.5];
  m.set(MAT.paint, 0.7);
  for (const s of [-1, 1]) {
    const z = s * 1.02;
    m.rb(M, -0.32, 0.12, 0.95, 1.5, s > 0 ? 0.72 : -1.12, s > 0 ? 1.12 : -0.72, 0.05, Y); // čep ramene u kabiny
    m.beam(M, pL, kL, z, 0.1, 0.07, 0.04, Y);
    m.beam(M, kL, bL, z, 0.1, 0.07, 0.04, Y);
    m.rbox(chain(M, T(kL[0], kL[1], z)), [0.13, 0.11, 0.075], 0.05, Y);
    m.rb(M, -2.72, -2.46, 0.36, 0.66, z - 0.06, z + 0.06, 0.03, Y); // úchyt lopaty
    // jediný válec na stranu: od držáku na boku kapoty k horní hraně lopaty
    m.rb(M, -1.1, -0.86, 1.62, 1.95, s * 0.58 - 0.07, s * 0.58 + 0.07, 0.03, Y);
    m.ram(M, [-0.98, 1.86], [-2.8, 1.0], s * 0.58, 1.0, 0.065);
  }
  m.set(MAT.paint, 0.6);
  m.revolve(chain(M, T(-2.42, 0.6, 0), Rx(Math.PI / 2)), [[0.07, -1.0], [0.07, 1.0]], Y, 16);
  // lopata – rovná záda, ploché dno, ocelová (opotřebovaná) barva
  m.set(MAT.paint, 0.45);
  shell(m, M, [[-2.84, 1.08], [-2.88, 0.42], [-2.94, 0.24], [-3.08, 0.15], [-3.52, 0.12]], 1.2, 0.035, C.bucket);
  m.beam(M, [-2.84, 1.08], [-3.04, 1.16], 0, 0.035, 1.2, 0.02, C.bucket);
  for (const s of [-1, 1]) m.rb(M, -2.9, -2.78, 0.3, 1.05, s * 0.58 - 0.05, s * 0.58 + 0.05, 0.02, C.bucket);
  m.set(MAT.paint, 0.75);
  m.beam(M, [-3.5, 0.12], [-3.64, 0.11], 0, 0.025, 1.21, 0.01, C.steel);
  // ---- zadní část: otoč a svislé patky ----
  m.set(MAT.paint, 0.35);
  m.rb(M, 1.9, 2.62, 1.36, 1.46, -0.36, 0.36, 0.04, K);
  m.rb(M, 1.9, 2.62, 0.34, 0.44, -0.36, 0.36, 0.04, K);
  m.set(MAT.paint, 0.7);
  m.rb(M, 1.86, 2.22, 1.15, 1.4, -1.12, 1.12, 0.05, Y); // příčník patek
  for (const s of [-1, 1]) {
    const z = s * 1.2;
    m.set(MAT.paint, 0.7);
    m.rb(M, 1.88, 2.24, 0.68, 1.58, z - 0.16, z + 0.16, 0.06, Y);
    m.set(MAT.paint, 0.5);
    m.rb(M, 1.94, 2.18, 0.12, 0.74, z - 0.1, z + 0.1, 0.035, C.yellowDark);
    m.set(MAT.paint, 0.35);
    m.rb(M, 1.96, 2.16, 1.58, 1.68, z - 0.09, z + 0.09, 0.03, K);
    m.rb(M, 1.96, 2.16, 0.06, 0.16, z - 0.09, z + 0.09, 0.03, K);
    m.rb(M, 1.82, 2.3, 0.0, 0.07, z - 0.24, z + 0.24, 0.025, K);
  }
  return m;
}

/* Rameno – díly v lokálních souřadnicích (osa X podél dílu, čep v počátku) */
function buildKingpost() {
  const m = new Mesh().set(MAT.paint, 0.65);
  m.rb(I(), -0.24, 0.22, -0.86, 0.26, -0.3, 0.3, 0.09, C.yellowDark);
  m.set(MAT.paint, 0.5);
  m.revolve(Rx(Math.PI / 2), [[0.1, -0.34], [0.1, 0.34]], C.steel, 16);
  m.rb(I(), 0.1, 0.38, -0.66, -0.44, -0.12, 0.12, 0.04, C.black); // úchyt válce
  return m;
}
function buildBoom() {
  const m = new Mesh().set(MAT.paint, 0.7);
  const knee: [number, number] = [1.2, 0.4];
  m.beam(I(), [0, 0], knee, 0, 0.17, 0.14, 0.07, C.yellow);
  m.beam(I(), knee, [BOOM_L + 0.12, 0], 0, 0.15, 0.13, 0.06, C.yellow);
  m.rbox(T(knee[0], knee[1], 0), [0.26, 0.18, 0.135], 0.08, C.yellow);
  m.set(MAT.paint, 0.4);
  m.rb(I(), 0.95, 1.25, 0.5, 0.7, -0.06, 0.06, 0.03, C.black); // úchyt válce násady
  m.rb(I(), 0.9, 1.12, 0.0, 0.18, -0.07, 0.07, 0.03, C.black); // úchyt zdvihacího válce
  m.set(MAT.paint, 0.5);
  for (const x of [0, BOOM_L]) m.revolve(chain(T(x, 0, 0), Rx(Math.PI / 2)), [[0.07, -0.19], [0.07, 0.19]], C.steel, 14);
  return m;
}
function buildDipper() {
  const m = new Mesh().set(MAT.paint, 0.7);
  m.rb(I(), -0.62, DIP_L - 0.1, -0.13, 0.13, -0.11, 0.11, 0.06, C.yellow);
  m.rb(I(), DIP_L - 0.3, DIP_L + 0.08, -0.12, 0.1, -0.17, 0.17, 0.05, C.yellow);
  m.set(MAT.paint, 0.4);
  m.rb(I(), 0.2, 0.5, 0.1, 0.28, -0.06, 0.06, 0.03, C.black);
  m.set(MAT.paint, 0.5);
  m.revolve(chain(T(DIP_L, 0, 0), Rx(Math.PI / 2)), [[0.06, -0.36], [0.06, 0.36]], C.steel, 14);
  return m;
}
/** Lžíce rypadla: čep v počátku, zuby ve směru +X, záda +Y, ústí −Y. */
function buildBucket() {
  const m = new Mesh().set(MAT.paint, 0.4);
  shell(m, I(), bez([0, 0.02], [0.36, 0.78], [0.86, 0], 10), 0.32, 0.03, C.bucket);
  m.rb(I(), -0.08, 0.2, -0.02, 0.38, -0.12, 0.12, 0.04, C.bucket); // úchyty
  m.set(MAT.paint, 0.75);
  m.beam(I(), [0.84, 0], [0.92, -0.02], 0, 0.03, 0.32, 0.01, C.steel);
  for (let i = 0; i < 5; i++) {
    const z = -0.26 + i * 0.13;
    m.rbox(chain(T(0.98, -0.03, z), Rz(-0.05)), [0.09, 0.03, 0.035], 0.015, C.steel);
  }
  return m;
}
/** Hlína v lžíci (kreslí se v rámu lžíce, měřítko = míra naplnění). */
function buildLoad() {
  const m = new Mesh().set(MAT.soil, 0.05);
  m.rbox(I(), [0.33, 0.15, 0.28], 0.14, C.clay);
  m.rbox(T(0.05, -0.1, 0.02), [0.2, 0.1, 0.2], 0.09, C.topsoil);
  return m;
}
/** Hydraulický válec: jednotková délka podél X (měřítko X = délka). */
function buildRamBarrel() {
  const m = new Mesh().set(MAT.paint, 0.35);
  m.revolve(Rz(-Math.PI / 2), [[0, 0], [0.075, 0.01], [0.085, 0.06], [0.085, 0.94], [0.065, 1.0], [0, 1.0]], C.black, 14);
  return m;
}
function buildRamRod() {
  const m = new Mesh().set(MAT.paint, 0.95);
  m.revolve(Rz(-Math.PI / 2), [[0.038, 0], [0.038, 1]], C.chrome, 12);
  return m;
}
function buildClod() {
  const m = new Mesh().set(MAT.soil, 0.05);
  m.rbox(I(), [0.5, 0.42, 0.46], 0.2, C.clay);
  return m;
}
function buildCatcher() {
  const m = new Mesh().set(MAT.catcher, 0);
  const y = BOTTOM - 0.02;
  m.quad(I(), [[-18, y, -14], [18, y, -14], [18, y, 14], [-18, y, 14]], [[0, 1, 0], [0, 1, 0], [0, 1, 0], [0, 1, 0]], [0, 0, 0]);
  return m;
}

/* ---------- animace ramene ----------
 * Pořadí jako u skutečné obsluhy: násada se vysune a lžíce otevře → zanoření →
 * přitahování násady se současným zavíráním lžíce → plné zavření a zdvih →
 * otočení k hromadě → vysypání (otevření lžíce) → návrat.
 * Úhly jsou absolutní v rovině ramene; lžíce: 0 = zuby ven (otevřená), −180° = ústím nahoru (plná).
 * Interpolace: monotónní kubický Hermite s tečnami v čase → plynulá rychlost, bez překmitů. */
type Pose = [number, number, number, number]; // otočení, výložník, násada, lžíce
const KEYS: { p: Pose; d: number }[] = [
  { p: [0, deg(40), deg(-60), deg(-20)], d: 1.4 }, // 0 nad jámou, lžíce otevřená
  { p: [0, deg(-2), deg(-78), deg(-55)], d: 1.2 }, // 1 zanoření
  { p: [0, deg(1), deg(-92), deg(-105)], d: 1.2 }, // 2 přitahuje + zavírá
  { p: [0, deg(-3), deg(-108), deg(-150)], d: 1.2 }, // 3 nabráno
  { p: [0, deg(50), deg(-95), deg(-178)], d: 1.7 }, // 4 zdvih, ústím nahoru
  { p: [deg(88), deg(60), deg(-45), deg(-165)], d: 1.0 }, // 5 nad hromadou
  { p: [deg(88), deg(62), deg(-40), deg(15)], d: 1.3 }, // 6 vysypáno
  { p: [deg(40), deg(48), deg(-55), deg(-40)], d: 1.4 }, // 7 návrat
];
const DUMP = 5;
const TOTAL = KEYS.reduce((s, k) => s + k.d, 0);
const NK = KEYS.length;
/** Tečny (rychlosti) v klíčových bodech – monotónní, aby rameno nepřekmitávalo. */
const TAN: number[][] = KEYS.map((k, i) => {
  const prev = KEYS[(i - 1 + NK) % NK],
    next = KEYS[(i + 1) % NK];
  return [0, 1, 2, 3].map((j) => {
    const s0 = (k.p[j] - prev.p[j]) / prev.d,
      s1 = (next.p[j] - k.p[j]) / k.d;
    if (s0 * s1 <= 0) return 0;
    const m = (s0 * k.d + s1 * prev.d) / (prev.d + k.d);
    const lim = 3 * Math.min(Math.abs(s0), Math.abs(s1));
    return Math.sign(m) * Math.min(Math.abs(m), lim);
  });
});
function pose(time: number): { p: Pose; seg: number; f: number } {
  let u = ((time % TOTAL) + TOTAL) % TOTAL;
  let i = 0;
  while (u > KEYS[i].d && i < NK - 1) {
    u -= KEYS[i].d;
    i++;
  }
  const d = KEYS[i].d;
  const f = Math.min(u / d, 1);
  const a = KEYS[i].p,
    b = KEYS[(i + 1) % NK].p;
  const ma = TAN[i],
    mb = TAN[(i + 1) % NK];
  const t2 = f * f,
    t3 = t2 * f;
  const h00 = 2 * t3 - 3 * t2 + 1,
    h10 = t3 - 2 * t2 + f,
    h01 = -2 * t3 + 3 * t2,
    h11 = t3 - t2;
  return { p: [0, 1, 2, 3].map((j) => h00 * a[j] + h10 * d * ma[j] + h01 * b[j] + h11 * d * mb[j]) as Pose, seg: i, f };
}
const sstep = (a: number, b: number, x: number) => {
  const t = Math.min(Math.max((x - a) / (b - a), 0), 1);
  return t * t * (3 - 2 * t);
};
/** Míra naplnění lžíce 0..1 podle fáze cyklu. */
function loadOf(seg: number, f: number) {
  if (seg === 1) return 0.35 * sstep(0.3, 1, f);
  if (seg === 2) return 0.35 + 0.65 * sstep(0, 1, f);
  if (seg === 3 || seg === 4) return 1;
  if (seg === DUMP) return 1 - sstep(0.4, 0.8, f);
  return 0;
}

/* ---------- shadery ---------- */
const LIGHT: V3 = (() => {
  const v: V3 = [0.5, 0.78, 0.4];
  const l = Math.hypot(...v);
  return [v[0] / l, v[1] / l, v[2] / l];
})();

const DEPTH_VS = `
attribute vec3 aPos;
uniform mat4 uLightVP, uModel;
void main(){ gl_Position = uLightVP * uModel * vec4(aPos, 1.0); }`;
const DEPTH_FS = `
precision highp float;
void main(){
  vec4 e = fract(vec4(1.0, 255.0, 65025.0, 16581375.0) * gl_FragCoord.z);
  e -= e.yzww * vec4(1.0/255.0, 1.0/255.0, 1.0/255.0, 0.0);
  gl_FragColor = e;
}`;
const VS = `
attribute vec3 aPos; attribute vec3 aNor; attribute vec3 aCol; attribute vec2 aMat;
uniform mat4 uProj, uView, uModel, uLightVP;
varying vec3 vN; varying vec3 vCol; varying vec3 vW; varying vec2 vMat; varying vec4 vLP;
void main(){
  vec4 w = uModel * vec4(aPos, 1.0);
  vW = w.xyz; vCol = aCol; vMat = aMat;
  vN = mat3(uModel) * aNor;
  vLP = uLightVP * w;
  gl_Position = uProj * uView * w;
}`;
const FS = `
precision highp float;
varying vec3 vN; varying vec3 vCol; varying vec3 vW; varying vec2 vMat; varying vec4 vLP;
uniform vec3 uEye; uniform vec3 uLight; uniform sampler2D uShadow; uniform float uTexel; uniform float uTime;
float unpack(vec4 c){ return dot(c, vec4(1.0, 1.0/255.0, 1.0/65025.0, 1.0/16581375.0)); }
float shadow(float bias){
  vec3 p = vLP.xyz / vLP.w * 0.5 + 0.5;
  if (p.x < 0.0 || p.x > 1.0 || p.y < 0.0 || p.y > 1.0 || p.z > 1.0) return 1.0;
  float s = 0.0;
  for (int x = -2; x <= 2; x++)
    for (int y = -2; y <= 2; y++) {
      float d = unpack(texture2D(uShadow, p.xy + vec2(float(x), float(y)) * uTexel));
      s += (p.z - bias > d) ? 0.0 : 1.0;
    }
  return s / 25.0;
}
float hash(vec3 p){ return fract(sin(dot(p, vec3(12.9898, 78.233, 37.719))) * 43758.5453); }
void main(){
  float mat = vMat.x; float gloss = vMat.y;
  if (mat > 3.5) {
    float sh = shadow(0.004);
    vec2 q = vW.xz * vec2(1.0 / 8.5, 1.0 / 6.0);
    float ao = smoothstep(1.25, 0.55, length(q));
    float a = clamp((1.0 - sh) * 0.32 + ao * 0.2, 0.0, 1.0);
    gl_FragColor = vec4(0.0, 0.0, 0.0, a);
    return;
  }
  vec3 base = pow(vCol, vec3(2.2));
  vec3 N = normalize(vN);
  vec3 V = normalize(uEye - vW);
  if (mat > 0.5 && mat < 2.5) {
    float g = hash(floor(vW * 28.0));
    base *= 0.93 + 0.12 * g;
    if (mat > 1.5) base *= 0.93 + 0.07 * sin(vW.x * 4.0 + vW.z * 0.6);
  }
  if (mat > 2.5) {
    float pulse = 0.65 + 0.35 * sin(uTime * 5.0);
    vec3 e = base * (1.6 + 1.6 * pulse);
    e = (e * (2.51 * e + 0.03)) / (e * (2.43 * e + 0.59) + 0.14);
    gl_FragColor = vec4(pow(clamp(e, 0.0, 1.0), vec3(1.0 / 2.2)), 1.0);
    return;
  }
  float ndl = dot(N, uLight);
  float sh = ndl > 0.0 ? shadow(0.0016 + 0.003 * (1.0 - ndl)) : 0.0;
  float diff = max(ndl, 0.0) * sh;
  vec3 sun = vec3(1.0, 0.94, 0.84) * 2.6;
  vec3 sky = mix(vec3(0.36, 0.32, 0.28), vec3(0.66, 0.72, 0.82), 0.5 + 0.5 * N.y);
  vec3 col = base * (sky * 0.7 + sun * diff * 0.5);
  col *= mix(0.5, 1.0, smoothstep(-3.0, -0.1, vW.y));
  vec3 H = normalize(uLight + V);
  float spec = pow(max(dot(N, H), 0.0), mix(12.0, 120.0, gloss)) * gloss * sh;
  col += sun * spec * 0.4;
  float fres = pow(1.0 - max(dot(N, V), 0.0), 4.0);
  col += sky * fres * (0.06 + 0.25 * gloss);
  col *= 0.95;
  col = (col * (2.51 * col + 0.03)) / (col * (2.43 * col + 0.59) + 0.14);
  gl_FragColor = vec4(pow(clamp(col, 0.0, 1.0), vec3(1.0 / 2.2)), 1.0);
}`;

function compile(gl: WebGLRenderingContext, vs: string, fs: string) {
  const p = gl.createProgram()!;
  for (const [type, src] of [
    [gl.VERTEX_SHADER, vs],
    [gl.FRAGMENT_SHADER, fs],
  ] as const) {
    const s = gl.createShader(type)!;
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) ?? 'shader');
    gl.attachShader(p, s);
  }
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p) ?? 'link');
  return p;
}

type Props = {
  /** 'site' = celá scéna (úvod), 'machine' = detail stroje (technika) */
  view?: 'site' | 'machine';
  className?: string;
};

export default function HeroScene({ view = 'site', className = 'hero__canvas' }: Props) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const gl = canvas.getContext('webgl', { antialias: true, alpha: true, premultipliedAlpha: true });
    if (!gl) return;
    let prog: WebGLProgram, dprog: WebGLProgram;
    try {
      prog = compile(gl, VS, FS);
      dprog = compile(gl, DEPTH_VS, DEPTH_FS);
    } catch {
      return;
    }

    const upload = (mesh: Mesh) => {
      const mk = (arr: number[]) => {
        const b = gl.createBuffer()!;
        gl.bindBuffer(gl.ARRAY_BUFFER, b);
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(arr), gl.STATIC_DRAW);
        return b;
      };
      return { p: mk(mesh.pos), n: mk(mesh.nor), c: mk(mesh.col), m: mk(mesh.mat), count: mesh.pos.length / 3 };
    };
    type GMesh = ReturnType<typeof upload>;
    const meshes = {
      ground: upload(buildGround()),
      machine: upload(buildMachine()),
      boom: upload(buildBoom()),
      dipper: upload(buildDipper()),
      bucket: upload(buildBucket()),
      king: upload(buildKingpost()),
      load: upload(buildLoad()),
      barrel: upload(buildRamBarrel()),
      rod: upload(buildRamRod()),
      clod: upload(buildClod()),
      catcher: upload(buildCatcher()),
    };

    // stínová mapa (hloubka zakódovaná do RGBA)
    const small = Math.min(window.innerWidth, window.innerHeight) < 700;
    const SM = small ? 1024 : 2048;
    const shTex = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, shTex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, SM, SM, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    const shRb = gl.createRenderbuffer()!;
    gl.bindRenderbuffer(gl.RENDERBUFFER, shRb);
    gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, SM, SM);
    const shFb = gl.createFramebuffer()!;
    gl.bindFramebuffer(gl.FRAMEBUFFER, shFb);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, shTex, 0);
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, shRb);
    const shadowsOk = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE;
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);

    const lightVP = mul(ortho(9.5, 1, 50), lookAt([LIGHT[0] * 24, LIGHT[1] * 24, LIGHT[2] * 24], [0, 0, 0]));

    const L = {
      pos: gl.getAttribLocation(prog, 'aPos'),
      nor: gl.getAttribLocation(prog, 'aNor'),
      col: gl.getAttribLocation(prog, 'aCol'),
      mat: gl.getAttribLocation(prog, 'aMat'),
      proj: gl.getUniformLocation(prog, 'uProj'),
      view: gl.getUniformLocation(prog, 'uView'),
      model: gl.getUniformLocation(prog, 'uModel'),
      lvp: gl.getUniformLocation(prog, 'uLightVP'),
      eye: gl.getUniformLocation(prog, 'uEye'),
      light: gl.getUniformLocation(prog, 'uLight'),
      shadow: gl.getUniformLocation(prog, 'uShadow'),
      texel: gl.getUniformLocation(prog, 'uTexel'),
      time: gl.getUniformLocation(prog, 'uTime'),
    };
    const D = {
      pos: gl.getAttribLocation(dprog, 'aPos'),
      lvp: gl.getUniformLocation(dprog, 'uLightVP'),
      model: gl.getUniformLocation(dprog, 'uModel'),
    };

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const seen = document.documentElement.dataset.seen === '1' || view !== 'site';
    const delay = seen || reduced ? 0.1 : 1.0;

    let w = 0,
      h = 0;
    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = canvas.clientWidth;
      h = canvas.clientHeight;
      canvas.width = Math.max(1, Math.round(w * dpr));
      canvas.height = Math.max(1, Math.round(h * dpr));
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);

    const target = { x: 0, y: 0 },
      cur = { x: 0, y: 0 };
    const onMove = (e: PointerEvent) => {
      target.x = (e.clientX / window.innerWidth) * 2 - 1;
      target.y = (e.clientY / window.innerHeight) * 2 - 1;
    };
    window.addEventListener('pointermove', onMove, { passive: true });

    let visible = true;
    let raf = 0;

    // otáčení tažením (myš i prst) se setrvačností; svislé posouvání stránky zůstává
    const host = canvas.parentElement!;
    host.style.touchAction = 'pan-y';
    host.classList.add('scene-host');
    const orbit = { yaw: 0, pitch: 0, vy: 0, vp: 0 };
    let drag: { id: number; x: number; y: number; moved: boolean } | null = null;
    const kick = () => {
      if (!raf) raf = requestAnimationFrame(frame);
    };
    const onDown = (e: PointerEvent) => {
      if (e.button !== 0 || (e.target as HTMLElement).closest('a,button,input,select,textarea,label,summary')) return;
      drag = { id: e.pointerId, x: e.clientX, y: e.clientY, moved: false };
    };
    const onDrag = (e: PointerEvent) => {
      if (!drag || e.pointerId !== drag.id) return;
      const dx = e.clientX - drag.x,
        dy = e.clientY - drag.y;
      if (!drag.moved) {
        if (Math.hypot(dx, dy) < 5) return;
        drag.moved = true;
        host.classList.add('is-dragging');
        host.setPointerCapture?.(e.pointerId);
        window.getSelection()?.removeAllRanges();
      }
      drag.x = e.clientX;
      drag.y = e.clientY;
      orbit.vy = dx * 0.006;
      orbit.vp = e.pointerType === 'touch' ? 0 : dy * 0.004;
      orbit.yaw += orbit.vy;
      orbit.pitch = Math.min(Math.max(orbit.pitch + orbit.vp, deg(-18)), deg(28));
      kick();
    };
    const onUp = (e: PointerEvent) => {
      if (!drag || e.pointerId !== drag.id) return;
      drag = null;
      host.classList.remove('is-dragging');
      kick();
    };
    const onDbl = (e: MouseEvent) => {
      if ((e.target as HTMLElement).closest('a,button,input,label')) return;
      orbit.vy = orbit.vp = 0;
      orbit.yaw = orbit.pitch = 0;
      kick();
    };
    host.addEventListener('pointerdown', onDown);
    host.addEventListener('pointermove', onDrag);
    host.addEventListener('pointerup', onUp);
    host.addEventListener('pointercancel', onUp);
    host.addEventListener('dblclick', onDbl);
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      if (visible && !raf) raf = requestAnimationFrame(frame);
    });
    io.observe(canvas);

    const clods = Array.from({ length: 16 }, (_, i) => ({
      vx: Math.sin(i * 12.9898) * 0.7,
      vz: Math.cos(i * 78.233) * 0.7,
      vy: 0.3 + ((i * 37) % 10) / 22,
      s: 0.07 + ((i * 53) % 10) / 90,
      r: i,
      d: (i % 5) * 0.06,
    }));

    const start = performance.now();
    const isMachine = view === 'machine';

    function frame(now: number) {
      raf = 0;
      if (!gl) return;
      const t = reduced ? 2.2 : (now - start) / 1000;
      if (!drag) {
        orbit.yaw += orbit.vy;
        orbit.pitch = Math.min(Math.max(orbit.pitch + orbit.vp, deg(-18)), deg(28));
        orbit.vy *= 0.93;
        orbit.vp *= 0.9;
      }
      cur.x += (target.x - cur.x) * 0.04;
      cur.y += (target.y - cur.y) * 0.04;

      const asp = w / Math.max(h, 1);
      const wide = asp > 1.05;
      const k0 = Math.min(Math.max((t - delay) / 2.2, 0), 1);
      const k = 1 - Math.pow(1 - k0, 3);

      // kamera
      const az = deg(isMachine ? 30 : -32) + (1 - k) * deg(-40) + orbit.yaw + cur.x * deg(8) + (reduced ? 0 : Math.sin(t * 0.12) * deg(3));
      const el = Math.min(Math.max(deg(isMachine ? 20 : 30) + orbit.pitch + cur.y * deg(-4) + (1 - k) * deg(10), deg(6)), deg(62));
      const center: V3 = isMachine ? [-0.8, 0.4, 0] : [0.4, -0.7, 0];
      const tanH = Math.tan(deg(14));
      let dist = isMachine ? 26 : 30;
      if (!wide) dist = (isMachine ? 5.8 : 7.2) / (tanH * Math.max(asp, 0.4));
      const eye: V3 = [
        center[0] + Math.sin(az) * Math.cos(el) * dist,
        center[1] + Math.sin(el) * dist,
        center[2] + Math.cos(az) * Math.cos(el) * dist,
      ];
      const viewM = lookAt(eye, center);
      const sx = wide ? (isMachine ? 0.46 : 0.44) : 0;
      const sy = wide ? 0.12 : isMachine ? 0.05 : 0.48;
      const proj = persp(deg(28), asp, 1, 120, sx, sy);

      // scéna
      const sc = 0.75 + 0.25 * k;
      const world = chain(T(0, (1 - k) * -3, 0), Sc(sc));
      const tt = reduced ? 0.6 : Math.max(t - delay - 0.8, 0);
      const arm = (p: Pose) => {
        const F = chain(world, T(HOE[0], HOE[1], HOE[2]), Ry(p[0]));
        const e1: [number, number] = [Math.cos(p[1]) * BOOM_L, Math.sin(p[1]) * BOOM_L];
        const e2: [number, number] = [e1[0] + Math.cos(p[2]) * DIP_L, e1[1] + Math.sin(p[2]) * DIP_L];
        return { F, e1, e2, boomM: mul(F, Rz(p[1])), dipM: chain(F, T(e1[0], e1[1], 0), Rz(p[2])), bucketM: chain(F, T(e2[0], e2[1], 0), Rz(p[3])) };
      };
      const { p, seg, f } = pose(tt);
      const A = arm(p);
      const rot = (a: number, q: [number, number]): [number, number] => [q[0] * Math.cos(a) - q[1] * Math.sin(a), q[0] * Math.sin(a) + q[1] * Math.cos(a)];
      const add = (a: [number, number], b: [number, number]): [number, number] => [a[0] + b[0], a[1] + b[1]];

      const calls: [GMesh, M4][] = [
        [meshes.ground, world],
        [meshes.machine, world],
        [meshes.king, A.F],
        [meshes.boom, A.boomM],
        [meshes.dipper, A.dipM],
        [meshes.bucket, A.bucketM],
      ];
      // hydraulické válce mezi úchyty – vysouvají se podle polohy ramene
      const ram = (q0: [number, number], q1: [number, number], barrel: number) => {
        const dx = q1[0] - q0[0],
          dy = q1[1] - q0[1];
        const L = Math.hypot(dx, dy);
        const base = chain(A.F, T(q0[0], q0[1], 0), Rz(Math.atan2(dy, dx)));
        calls.push([meshes.rod, mul(base, Sc3(L, 1, 1))]);
        calls.push([meshes.barrel, mul(base, Sc3(Math.min(barrel, L * 0.92), 1, 1))]);
      };
      ram([0.24, -0.55], rot(p[1], [1.0, 0.1]), 0.85); // zdvih výložníku
      ram(rot(p[1], [1.1, 0.62]), add(A.e1, rot(p[2], [-0.55, 0])), 1.0); // násada
      ram(add(A.e1, rot(p[2], [0.35, 0.22])), add(A.e2, rot(p[3], [0.06, 0.3])), 0.8); // lžíce
      const ld = reduced ? 0 : loadOf(seg, f);
      if (ld > 0.02) calls.push([meshes.load, chain(A.bucketM, T(0.43, 0.02 + 0.04 * ld, 0), Sc3(1, 0.4 + 0.6 * ld, 1), Sc(0.6 + 0.4 * ld))]);

      const EMIT = 0.45;
      const u =
        seg === DUMP ? (f - EMIT) * KEYS[DUMP].d : seg === DUMP + 1 ? (1 - EMIT) * KEYS[DUMP].d + f * KEYS[DUMP + 1].d : -1;
      if (!reduced && u > 0) {
        const o = apply(arm(pose(tt - u).p).bucketM, [0.45, -0.05, 0]);
        for (const c of clods) {
          const tc = u - c.d;
          if (tc <= 0) continue;
          const y = o[1] + c.vy * tc - 4.9 * tc * tc;
          if (y < 0.85) continue;
          calls.push([meshes.clod, chain(T(o[0] + c.vx * tc, y, o[2] + c.vz * tc), Ry(c.r + tc * 3), Rx(c.r + tc * 2), Sc(c.s * sc))]);
        }
      }

      const bindAttr = (b: WebGLBuffer, loc: number, size: number) => {
        if (loc < 0) return;
        gl.bindBuffer(gl.ARRAY_BUFFER, b);
        gl.enableVertexAttribArray(loc);
        gl.vertexAttribPointer(loc, size, gl.FLOAT, false, 0, 0);
      };

      // 1) stínová mapa
      gl.enable(gl.DEPTH_TEST);
      gl.disable(gl.BLEND);
      if (shadowsOk) {
        gl.bindFramebuffer(gl.FRAMEBUFFER, shFb);
        gl.viewport(0, 0, SM, SM);
        gl.clearColor(1, 1, 1, 1);
        gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
        gl.useProgram(dprog);
        gl.uniformMatrix4fv(D.lvp, false, lightVP);
        for (const [mesh, model] of calls) {
          gl.uniformMatrix4fv(D.model, false, model);
          bindAttr(mesh.p, D.pos, 3);
          gl.drawArrays(gl.TRIANGLES, 0, mesh.count);
        }
        gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      }

      // 2) scéna
      gl.viewport(0, 0, canvas!.width, canvas!.height);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.useProgram(prog);
      gl.uniformMatrix4fv(L.proj, false, proj);
      gl.uniformMatrix4fv(L.view, false, viewM);
      gl.uniformMatrix4fv(L.lvp, false, shadowsOk ? lightVP : ortho(1e-3, 1, 2));
      gl.uniform3f(L.eye, eye[0], eye[1], eye[2]);
      gl.uniform3f(L.light, LIGHT[0], LIGHT[1], LIGHT[2]);
      gl.uniform1f(L.texel, 1 / SM);
      gl.uniform1f(L.time, t);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, shTex);
      gl.uniform1i(L.shadow, 0);
      const drawMain = (mesh: GMesh, model: M4) => {
        gl.uniformMatrix4fv(L.model, false, model);
        bindAttr(mesh.p, L.pos, 3);
        bindAttr(mesh.n, L.nor, 3);
        bindAttr(mesh.c, L.col, 3);
        bindAttr(mesh.m, L.mat, 2);
        gl.drawArrays(gl.TRIANGLES, 0, mesh.count);
      };
      for (const [mesh, model] of calls) drawMain(mesh, model);
      // měkký stín pod blokem
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      gl.depthMask(false);
      drawMain(meshes.catcher, world);
      gl.depthMask(true);
      gl.disable(gl.BLEND);

      canvas!.dataset.ready = '1';
      if (visible && (!reduced || drag || Math.abs(orbit.vy) > 1e-4 || Math.abs(orbit.vp) > 1e-4)) raf = requestAnimationFrame(frame);
    }
    raf = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      window.removeEventListener('pointermove', onMove);
      host.removeEventListener('pointerdown', onDown);
      host.removeEventListener('pointermove', onDrag);
      host.removeEventListener('pointerup', onUp);
      host.removeEventListener('pointercancel', onUp);
      host.removeEventListener('dblclick', onDbl);
    };
  }, [view]);

  return (
    <>
      <canvas ref={ref} className={className} aria-hidden="true" />
      <p className="scene-hint" aria-hidden="true">
        <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M21 12a9 9 0 1 1-3-6.7" />
          <path d="M21 4v5h-5" />
        </svg>
        Otočte stroj tažením
      </p>
    </>
  );
}

/** Geometrie terénu (řez s vrstvami, jáma, hromady, kužely, trubky) pro jiné renderery. */
export function groundGeometry() {
  const g = buildGround();
  return { pos: g.pos, nor: g.nor, col: g.col, mat: g.mat, size: { BX, BZ, BOTTOM, MACHINE_X } };
}
