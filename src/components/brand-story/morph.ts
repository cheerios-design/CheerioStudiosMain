/**
 * Shape morphing. A shape is a list of closed outlines: the first is the outside, the rest are holes.
 * Any shape can turn into any other. Corners stay sharp at both ends.
 */
export type Pt = [number, number];
export type Shape = Pt[][];

const TAU = Math.PI * 2;
const UNIFORM = 150;

/* ─── Shape builders ─────────────────────────────────────── */

export function circle(cx: number, cy: number, r: number, n = 180): Shape {
  return [Array.from({ length: n }, (_, i): Pt => [cx + Math.cos((i / n) * TAU) * r, cy + Math.sin((i / n) * TAU) * r])];
}

export function rect(x: number, y: number, w: number, h: number): Shape {
  return [[[x, y], [x + w, y], [x + w, y + h], [x, y + h]]];
}

export function roundRect(x: number, y: number, w: number, h: number, r: number): Shape {
  const q = Math.min(r, w / 2, h / 2);
  const out: Pt[] = [];
  const corner = (cx: number, cy: number, from: number) => {
    for (let i = 0; i <= 14; i++) {
      const a = from + (i / 14) * (Math.PI / 2);
      out.push([cx + Math.cos(a) * q, cy + Math.sin(a) * q]);
    }
  };
  corner(x + w - q, y + q, -Math.PI / 2);
  corner(x + w - q, y + h - q, 0);
  corner(x + q, y + h - q, Math.PI / 2);
  corner(x + q, y + q, Math.PI);
  return [out];
}

/** An eye: two arcs meeting in a point at each side */
export function almond(cx: number, cy: number, w: number, h: number): Shape {
  const a = w / 2;
  const b = h / 2;
  const R = (a * a + b * b) / (2 * b);
  const half = Math.asin(Math.min(1, a / R));
  const out: Pt[] = [];
  const n = 60;
  for (let i = 0; i < n; i++) {
    const t = -half + (i / n) * 2 * half;
    out.push([cx + Math.sin(t) * R, cy + (R - b) - Math.cos(t) * R]);
  }
  for (let i = 0; i < n; i++) {
    const t = half - (i / n) * 2 * half;
    out.push([cx + Math.sin(t) * R, cy - (R - b) + Math.cos(t) * R]);
  }
  return [out];
}

export function transform(shape: Shape, x: number, y: number, scale: number, angle = 0): Shape {
  const c = Math.cos(angle) * scale;
  const s = Math.sin(angle) * scale;
  return shape.map((o) => o.map(([px, py]): Pt => [x + px * c - py * s, y + px * s + py * c]));
}

/** Turn a finished shape about a point */
export const rotate = (shape: Shape, cx: number, cy: number, angle: number): Shape =>
  shape.map((o) =>
    o.map(([px, py]): Pt => {
      const c = Math.cos(angle);
      const s = Math.sin(angle);
      return [cx + (px - cx) * c - (py - cy) * s, cy + (px - cx) * s + (py - cy) * c];
    }),
  );

/* ─── Pairing two shapes ─────────────────────────────────── */

const area = (o: Pt[]) => {
  let a = 0;
  for (let i = 0; i < o.length; i++) {
    const [x1, y1] = o[i];
    const [x2, y2] = o[(i + 1) % o.length];
    a += x1 * y2 - x2 * y1;
  }
  return a / 2;
};

const centre = (o: Pt[]): Pt => {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const [x, y] of o) {
    if (x < x0) x0 = x;
    if (x > x1) x1 = x;
    if (y < y0) y0 = y;
    if (y > y1) y1 = y;
  }
  return [(x0 + x1) / 2, (y0 + y1) / 2];
};

type Loop = { pts: Pt[]; at: number[]; corners: number[] };

function loop(o: Pt[], clockwise: boolean): Loop {
  const pts = area(o) >= 0 === clockwise ? o : [...o].reverse();
  const at = [0];
  for (let i = 0; i < pts.length; i++) {
    const [x1, y1] = pts[i];
    const [x2, y2] = pts[(i + 1) % pts.length];
    at.push(at[i] + Math.hypot(x2 - x1, y2 - y1));
  }
  const total = at[pts.length] || 1;
  for (let i = 0; i < at.length; i++) at[i] /= total;
  const corners: number[] = [];
  for (let i = 0; i < pts.length; i++) {
    const a = pts[(i + pts.length - 1) % pts.length];
    const b = pts[i];
    const c = pts[(i + 1) % pts.length];
    let turn = Math.atan2(c[1] - b[1], c[0] - b[0]) - Math.atan2(b[1] - a[1], b[0] - a[0]);
    turn = Math.abs(Math.atan2(Math.sin(turn), Math.cos(turn)));
    if (turn > 0.2) corners.push(at[i]);
  }
  return { pts, at, corners };
}

function sample(l: Loop, u: number): Pt {
  const v = ((u % 1) + 1) % 1;
  let lo = 0;
  let hi = l.at.length - 1;
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (l.at[mid] <= v) lo = mid;
    else hi = mid;
  }
  const span = l.at[hi] - l.at[lo];
  const k = span > 0 ? (v - l.at[lo]) / span : 0;
  const a = l.pts[lo];
  const b = l.pts[(lo + 1) % l.pts.length];
  return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
}

/** Points of one outline, relative to its centre, at both ends of the morph */
type Track = { n: number; a: Float32Array; b: Float32Array; ca: Pt; cb: Pt };
export type Morph = { tracks: Track[]; spin: number };

function pair(from: Pt[], to: Pt[], clockwise: boolean, spin: number, pivot?: Pt): Track {
  const A = loop(from, clockwise);
  const B = loop(to, clockwise);
  const ca = pivot ?? centre(from);
  const cb = pivot ?? centre(to);

  // Line up the starting points so the outline travels as little as possible
  const N = 48;
  const size = (l: Loop, c: Pt) => Math.max(1e-6, ...l.pts.map((p) => Math.hypot(p[0] - c[0], p[1] - c[1])));
  const sa = size(A, ca);
  const sb = size(B, cb);
  const cos = Math.cos(spin);
  const sin = Math.sin(spin);
  const as = Array.from({ length: N }, (_, i): Pt => {
    const p = sample(A, i / N);
    const x = (p[0] - ca[0]) / sa;
    const y = (p[1] - ca[1]) / sa;
    return [x * cos - y * sin, x * sin + y * cos];
  });
  const M = N * 2;
  const bs = Array.from({ length: M }, (_, i): Pt => {
    const p = sample(B, i / M);
    return [(p[0] - cb[0]) / sb, (p[1] - cb[1]) / sb];
  });
  let best = 0;
  let cost = Infinity;
  for (let r = 0; r < M; r++) {
    let d = 0;
    for (let i = 0; i < N && d < cost; i++) {
      const p = bs[(i * 2 + r) % M];
      d += (p[0] - as[i][0]) ** 2 + (p[1] - as[i][1]) ** 2;
    }
    if (d < cost) {
      cost = d;
      best = r;
    }
  }
  const shift = best / M;

  // Even spacing plus every corner of both shapes
  const us = Array.from({ length: UNIFORM }, (_, i) => i / UNIFORM);
  for (const c of A.corners) us.push(c);
  for (const c of B.corners) us.push((((c - shift) % 1) + 1) % 1);
  us.sort((x, y) => x - y);

  const n = us.length;
  const a = new Float32Array(n * 2);
  const b = new Float32Array(n * 2);
  us.forEach((u, i) => {
    const p = sample(A, u);
    const q = sample(B, u + shift);
    a[i * 2] = p[0] - ca[0];
    a[i * 2 + 1] = p[1] - ca[1];
    b[i * 2] = q[0] - cb[0];
    b[i * 2 + 1] = q[1] - cb[1];
  });
  return { n, a, b, ca, cb };
}

/** `spin` turns the shape on the way. With a `pivot` it circles that point instead of its own centre. */
export function morph(from: Shape, to: Shape, spin = 0, pivot?: Pt): Morph {
  const count = Math.max(from.length, to.length);
  const tracks: Track[] = [];
  for (let i = 0; i < count; i++) {
    // A hole with no partner opens from, or closes to, a single point
    const a = from[i] ?? [centre(from[0])];
    const b = to[i] ?? [centre(to[0])];
    tracks.push(pair(a, b, i === 0, spin, pivot));
  }
  return { tracks, spin };
}

/** Adds the in-between outline to the current path. `bend` curves the way there, as a share of the distance. */
export function trace(ctx: CanvasRenderingContext2D, m: Morph, p: number, bend = 0) {
  const ta = m.spin * p;
  const tb = -m.spin * (1 - p);
  const ac = Math.cos(ta), as = Math.sin(ta), bc = Math.cos(tb), bs = Math.sin(tb);
  const q = 1 - p;
  const arc = Math.sin(p * Math.PI) * bend;
  for (const t of m.tracks) {
    const dx = t.cb[0] - t.ca[0];
    const dy = t.cb[1] - t.ca[1];
    const cx = t.ca[0] + dx * p - dy * arc;
    const cy = t.ca[1] + dy * p + dx * arc;
    for (let i = 0; i < t.n; i++) {
      const ax = t.a[i * 2], ay = t.a[i * 2 + 1], bx = t.b[i * 2], by = t.b[i * 2 + 1];
      const x = cx + (ax * ac - ay * as) * q + (bx * bc - by * bs) * p;
      const y = cy + (ax * as + ay * ac) * q + (bx * bs + by * bc) * p;
      if (i) ctx.lineTo(x, y);
      else ctx.moveTo(x, y);
    }
    ctx.closePath();
  }
}

/* ─── Colour, mixed in OKLab so nothing turns muddy halfway ─── */

type Lab = [number, number, number];

export function toLab(hex: string): Lab {
  const v = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  const l = Math.cbrt(0.4122214708 * v[0] + 0.5363325363 * v[1] + 0.0514459929 * v[2]);
  const m = Math.cbrt(0.2119034982 * v[0] + 0.6806995451 * v[1] + 0.1073969566 * v[2]);
  const s = Math.cbrt(0.0883024619 * v[0] + 0.2817188376 * v[1] + 0.6299787005 * v[2]);
  return [
    0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
  ];
}

/** `via` pulls the mix towards a third colour on the way */
export function mix(a: Lab, b: Lab, p: number, via?: Lab): string {
  const at = (i: 0 | 1 | 2) => {
    const straight = a[i] + (b[i] - a[i]) * p;
    return via ? straight + (via[i] - (a[i] + b[i]) / 2) * 2 * p * (1 - p) : straight;
  };
  const L = at(0);
  const A = at(1);
  const B = at(2);
  const l = (L + 0.3963377774 * A + 0.2158037573 * B) ** 3;
  const m = (L - 0.1055613458 * A - 0.0638541728 * B) ** 3;
  const s = (L - 0.0894841775 * A - 1.291485548 * B) ** 3;
  const enc = (c: number) => {
    const g = c <= 0.0031308 ? 12.92 * c : 1.055 * Math.max(0, c) ** (1 / 2.4) - 0.055;
    return Math.round(Math.min(1, Math.max(0, g)) * 255);
  };
  return `rgb(${enc(4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s)},${enc(-1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s)},${enc(-0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s)})`;
}
