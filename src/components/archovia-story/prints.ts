import { FACES, MODULE, STACKED_TRACKING, WORDMARK } from './archovia-vectors';
import { C, FLOORS, LIFT, STOREY, iso, sheetTone, type Box, type Layout } from './scenes';

/**
 * Everything printed on the pieces once they have arrived: dimensions, level markers, labels, the drawing around the plan.
 * Nothing fades. Type rises out of a slot and lines draw themselves, as they do on the client's website.
 */
export type Fonts = { display: string; body: string; mono: string; serif: string };
export type Ctx = CanvasRenderingContext2D;
/** In and out of a scene, both 0 to 1 */
export type Show = { in: number; out: number; /** 0 to 1 through the scene's stay */ stay: number };

const TAU = Math.PI * 2;
const clamp = (v: number) => Math.min(1, Math.max(0, v));
const soft = (v: number) => 1 - (1 - clamp(v)) ** 3;
/** One item of a staggered group */
const step = (v: number, i: number, n: number, overlap = 0.6) => {
  const each = 1 / (1 + (n - 1) * (1 - overlap));
  return soft((v - i * each * (1 - overlap)) / each);
};
/** Drawn as the scene goes on, from `a` to `b` of its stay */
const during = (s: Show, a: number, b: number) => soft((s.stay - a) / (b - a)) * (1 - s.out);

// Built on first use, because there is no Path2D while the page is being prerendered
const cache = new Map<string, Path2D>();
const path = (d: string) => {
  let p = cache.get(d);
  if (!p) cache.set(d, (p = new Path2D(d)));
  return p;
};
const markPath = () => path(FACES.map((f) => `M${f.map(([x, y]) => `${(x * MODULE).toFixed(3)} ${y}`).join('L')}Z`).join(''));

type TextOpts = { size: number; font: string; weight?: number; color: string; align?: CanvasTextAlign; spacing?: number; max?: number; italic?: boolean };

function setFont(ctx: Ctx, o: TextOpts) {
  ctx.font = `${o.italic ? 'italic ' : ''}${o.weight ?? 400} ${o.size}px ${o.font}`;
  if ('letterSpacing' in ctx) ctx.letterSpacing = `${(o.spacing ?? 0) * o.size}px`;
}

/** A line of type rising out of a slot (y is the baseline) */
function rise(ctx: Ctx, text: string, x: number, y: number, s: { in: number; out: number }, o: TextOpts, i = 0, n = 1) {
  const a = step(s.in, i, n);
  const b = step(s.out, i, n);
  if (a <= 0 || b >= 1) return;
  let size = o.size;
  setFont(ctx, o);
  if (o.max) {
    const w = ctx.measureText(text).width;
    if (w > o.max) setFont(ctx, { ...o, size: (size = (o.size * o.max) / w) });
  }
  ctx.textAlign = o.align ?? 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = o.color;
  const moving = a < 1 || b > 0;
  if (moving) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(x - 4000, y - size * 1.22, 8000, size * 1.52);
    ctx.clip();
  }
  ctx.fillText(text, x, y + (1 - a - b) * size * 1.55);
  if (moving) ctx.restore();
}

function line(ctx: Ctx, x1: number, y1: number, x2: number, y2: number, p = 1) {
  if (p <= 0) return;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x1 + (x2 - x1) * p, y1 + (y2 - y1) * p);
  ctx.stroke();
}

/** Draws in the box's own coordinates, clipped to it */
function inside(ctx: Ctx, b: Box, fn: (w: number, h: number) => void) {
  ctx.save();
  ctx.beginPath();
  ctx.rect(b.x, b.y, b.w, b.h);
  ctx.clip();
  ctx.translate(b.x, b.y);
  fn(b.w, b.h);
  ctx.restore();
}

/** The mark, `h` tall with its centre at (x, y), built from the top down */
function mark(ctx: Ctx, x: number, y: number, h: number, color: string, p = 1) {
  if (p <= 0) return;
  ctx.save();
  ctx.translate(x, y - h / 2);
  ctx.scale(h / 16, h / 16);
  ctx.translate(-2 * MODULE, 0);
  if (p < 1) {
    ctx.beginPath();
    ctx.rect(-1, 0, 4 * MODULE + 2, 16 * p);
    ctx.clip();
  }
  ctx.fillStyle = ctx.strokeStyle = color;
  ctx.lineWidth = 0.04;
  ctx.fill(markPath());
  ctx.stroke(markPath());
  ctx.restore();
}

/** The short slash that ends a dimension line */
const tick = (ctx: Ctx, x: number, y: number, r: number) => line(ctx, x - r, y + r, x + r, y - r);

/** A dimension string that grows out of its label. Vertical ones read from the bottom up. */
function dimension(ctx: Ctx, x1: number, y1: number, x2: number, y2: number, label: string, p: number, size: number, f: Fonts, color: string, ground?: string) {
  if (p <= 0) return;
  const upright = x1 === x2;
  const len = upright ? Math.abs(y2 - y1) : Math.abs(x2 - x1);
  ctx.save();
  ctx.translate((x1 + x2) / 2, (y1 + y2) / 2);
  if (upright) ctx.rotate(-Math.PI / 2);
  setFont(ctx, { size, font: f.mono, weight: 500, color });
  const gap = Math.min(len / 2, ctx.measureText(label).width / 2 + size * 0.7);
  ctx.strokeStyle = color;
  const reach = gap + (len / 2 - gap) * p;
  line(ctx, -gap, 0, -reach, 0);
  line(ctx, gap, 0, reach, 0);
  if (p > 0.96) {
    for (const x of [-len / 2, len / 2]) {
      line(ctx, x, -size * 0.6, x, size * 0.6);
      tick(ctx, x, 0, size * 0.32);
    }
  }
  if (ground) {
    ctx.fillStyle = ground;
    ctx.fillRect(-gap * p, -size * 0.7, gap * 2 * p, size * 1.4);
  }
  rise(ctx, label, 0, size * 0.35, { in: p, out: 0 }, { size, font: f.mono, weight: 500, color, align: 'center' });
  ctx.restore();
}

/** The level marker of an elevation: a half filled triangle standing on the line it measures */
function level(ctx: Ctx, x: number, y: number, r: number, color: string, p: number) {
  if (p <= 0) return;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(p, p);
  ctx.strokeStyle = ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(-r, -r * 1.3);
  ctx.lineTo(r, -r * 1.3);
  ctx.closePath();
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(-r, -r * 1.3);
  ctx.lineTo(0, -r * 1.3);
  ctx.fill();
  ctx.restore();
}

/* ─── Under the pieces ───────────────────────────────────── */

/** Isometric paper, opening from the middle. The box is in modules and units from (x, y). */
function isoPaper(ctx: Ctx, x: number, y: number, m: number, u: number, b: Box, color: string, p: number, alpha: number) {
  if (p <= 0) return;
  ctx.save();
  ctx.beginPath();
  const half = (b.w * m * p) / 2;
  ctx.rect(x + (b.x + b.w / 2) * m - half, y + b.y * u, half * 2, b.h * u);
  ctx.clip();
  ctx.strokeStyle = color;
  ctx.globalAlpha = alpha;
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let i = Math.ceil(b.x); i <= b.x + b.w; i++) {
    ctx.moveTo(x + i * m, y + b.y * u);
    ctx.lineTo(x + i * m, y + (b.y + b.h) * u);
  }
  const even = (v: number) => Math.floor(v / 2) * 2;
  for (let c = even(b.y - b.x - b.w); c <= b.y + b.h + b.w + Math.abs(b.x); c += 2) {
    for (const d of [1, -1]) {
      ctx.moveTo(x + b.x * m, y + (c + d * b.x) * u);
      ctx.lineTo(x + (b.x + b.w) * m, y + (c + d * (b.x + b.w)) * u);
    }
  }
  ctx.stroke();
  ctx.restore();
}

export function underTower(ctx: Ctx, L: Layout, s: Show) {
  const { x, y, m, u } = L.axon;
  const w = L.tall ? 14 : 16;
  isoPaper(ctx, x, y, m, u, { x: -w / 2 + 1, y: -16, w, h: 28 }, C.rose, soft(s.in) * (1 - s.out), 0.28);
}

export function underMark(ctx: Ctx, L: Layout, s: Show) {
  const { x, y, m, u } = L.mark;
  isoPaper(ctx, x, y, m, u, { x: -2, y: -2, w: 8, h: 20 }, C.concrete, soft(s.in) * (1 - s.out), 0.45);
}

/* ─── On top ─────────────────────────────────────────────── */

/** 12 400 is the length of the house on the client's website, in millimetres */
export function printLine(ctx: Ctx, L: Layout, s: Show, f: Fonts) {
  const { line: b, unit: u } = L;
  const y = b.y + 58 * u;
  ctx.lineWidth = Math.max(1, 1.3 * u);
  const p = during(s, 0.55, 0.9);
  ctx.strokeStyle = C.concrete;
  for (const x of [b.x, b.x + b.w]) line(ctx, x, b.y + 16 * u, x, b.y + 72 * u, p);
  dimension(ctx, b.x, y, b.x + b.w, y, '12 400', p, 17 * u, f, C.paper);
}

const metres = (v: number) => (v < 0.01 ? '±0.00' : `+${(Math.round(v * 20) / 20).toFixed(2)}`);

export function printHouse(ctx: Ctx, L: Layout, s: Show, f: Fonts) {
  const { house: h, unit: u } = L;
  const x0 = h.x + h.left * h.k;
  const x1 = h.x - 10.4 * h.k;
  const floors = [0, 5, 10, h.ridge];
  floors.forEach((v, i) => {
    const y = h.y - v * h.k;
    const p = step(s.in, i, floors.length) * (1 - s.out);
    const size = 15 * u;
    ctx.lineWidth = Math.max(1, 1.2 * u);
    ctx.strokeStyle = C.concreteDark;
    ctx.setLineDash([10 * u, 4 * u, 2 * u, 4 * u]);
    if (i) line(ctx, x0, y, v > h.eave ? h.x - 1.2 * h.k : x1, y, p);
    ctx.setLineDash([]);
    level(ctx, x0 + 9 * u, y, 7 * u, C.brand, p);
    rise(ctx, metres(v * 0.64), x0 + 24 * u, y - 5 * u, { in: p, out: s.out }, { size, font: f.mono, weight: 500, color: C.ink });
  });
  // Mullions and a door handle
  const p = during(s, 0.05, 0.4);
  const X = (x: number) => h.x + x * h.k;
  const Y = (y: number) => h.y - y * h.k;
  const [g0, g1] = h.eave > 12 ? [h.eave - 7.4, h.eave - 2] : [h.eave - 4.6, h.eave - 1.4];
  ctx.strokeStyle = C.ink;
  ctx.lineWidth = Math.max(1, h.k * 0.16);
  for (const c of [-5.5, 5.5]) line(ctx, X(c), Y(g1), X(c), Y(g0), p);
  for (let i = 1; i < 4; i++) {
    const x = X(11.4 + ((h.wing - 2.8 - 10) * i) / 4);
    line(ctx, x, Y(3.6), x, Y(0.9), p);
  }
  ctx.fillStyle = C.paper;
  ctx.beginPath();
  ctx.arc(X(0.1), Y(2.2), h.k * 0.2 * p, 0, TAU);
  ctx.fill();
}

export function printFloors(ctx: Ctx, L: Layout, s: Show, f: Fonts) {
  const { unit: u } = L;
  const p = soft(s.in) * (1 - s.out);
  if (p <= 0) return;
  ctx.save();
  ctx.strokeStyle = C.paper;
  ctx.lineWidth = Math.max(1, 1.2 * u);
  FLOORS.forEach((b, n) => {
    const z = n * (STOREY + LIFT);
    if (n) {
      ctx.setLineDash([6 * u, 5 * u]);
      for (const [x, y] of [[b.x[0], b.y[1]], [b.x[1], b.y[1]], [b.x[1], b.y[0]]]) {
        const a = iso(L, x, y, z);
        const c = iso(L, x, y, z - LIFT);
        line(ctx, a[0], a[1], c[0], c[1], p);
      }
      ctx.setLineDash([]);
    }
    const from = iso(L, b.x[1], b.y[0], z);
    const x = L.axon.x + 5.9 * L.axon.m;
    line(ctx, from[0] + 6 * u, from[1], x + 8 * u, from[1], p);
    level(ctx, x + 18 * u, from[1], 7 * u, C.rose, p);
    rise(ctx, metres(n * 3.2), x + 8 * u, from[1] + 22 * u, { in: step(s.in, n, 3), out: s.out }, { size: 15 * u, font: f.mono, weight: 500, color: C.paper });
  });
  ctx.restore();
}

export function printMark(ctx: Ctx, L: Layout, s: Show, f: Fonts) {
  const { x, y, m, u: U, h } = L.mark;
  const { unit: u, tall } = L;
  const size = 15 * u;
  const w = 4 * m;
  ctx.save();
  ctx.lineWidth = Math.max(1, 1.3 * u);
  const a = during(s, 0.05, 0.3);
  dimension(ctx, x, y - 1.15 * U, x + w, y - 1.15 * U, '4M', a, size, f, C.ink, C.paper);
  dimension(ctx, x + w + 0.85 * m, y, x + w + 0.85 * m, y + h, '16U', a, size, f, C.ink, C.paper);

  // One gap and one bar
  const b = during(s, 0.18, 0.42);
  const gx = x - 0.45 * m;
  ctx.strokeStyle = C.brand;
  line(ctx, gx, y + 6 * U, gx, y + 9 * U, b);
  [6, 7, 9].forEach((v, i) => line(ctx, gx - 6 * u, y + v * U, gx + 6 * u, y + v * U, step(b, i, 3)));
  const note = { size, font: f.mono, weight: 500, color: C.brand, align: 'right' as const };
  rise(ctx, '1U', gx - 13 * u, y + 6.5 * U + size * 0.35, { in: b, out: 0 }, note);
  rise(ctx, '2U', gx - 13 * u, y + 8 * U + size * 0.35, { in: b, out: 0 }, note);

  // The pitch of every edge
  const c = during(s, 0.3, 0.55);
  const top = x + 2 * m;
  ctx.setLineDash([5 * u, 4 * u]);
  line(ctx, top, y, top + 1.9 * m, y, c);
  ctx.setLineDash([]);
  if (c > 0) {
    ctx.beginPath();
    ctx.arc(top, y, 1.15 * m, 0, Math.atan2(U, m) * c);
    ctx.stroke();
  }
  rise(ctx, '30°', top + 1.35 * m, y + 0.62 * U + size * 0.3, { in: c, out: 0 }, { ...note, align: 'left' });

  // Names of the three parts, in the guide's words
  const names: [string, number][] = [['Arch', 3], ['Gable', 6], ['Return', 12]];
  const lx = x + w + 1.35 * m;
  names.forEach(([name, at], i) => {
    const d = during(s, 0.4 + i * 0.09, 0.62 + i * 0.09);
    const yy = y + at * U;
    ctx.fillStyle = C.brand;
    ctx.fillRect(lx, yy - 9 * u, 9 * u * d, 18 * u);
    rise(ctx, name.toUpperCase(), lx + 18 * u, yy + 8 * u, { in: d, out: 0 }, { size: (tall ? 19 : 23) * u, font: f.display, weight: 700, color: C.ink, spacing: -0.01 });
  });
  ctx.restore();
}

const SWATCHES = [
  ['paper', 'Paper', C.paper, C.ink, '28%'],
  ['brand', 'Oxblood', C.brand, C.paper, '4%'],
  ['rose', 'Rosé', C.rose, C.ink, ''],
  ['ink2', 'Ink 2', C.ink2, C.paper, ''],
  ['ink3', 'Ink 3', C.ink3, C.paper, ''],
  ['concreteDark', 'Concrete dark', C.concreteDark, C.paper, ''],
  ['concrete', 'Concrete', C.concrete, C.ink, ''],
  ['paper2', 'Paper 2', C.paper2, C.ink, ''],
] as const;

export function printPalette(ctx: Ctx, L: Layout, s: Show, f: Fonts) {
  const { unit: u, tall, W, H } = L;
  const mono = { size: 15 * u, font: f.mono, weight: 500 };
  if (tall) rise(ctx, `Ink ${C.ink}`, W * 0.94, H - 16 * u, s, { ...mono, size: 14 * u, color: C.concrete, align: 'right' });
  else {
    const y = H * 0.09 + 44 * u;
    rise(ctx, 'INK', W * 0.05, y, s, { size: 54 * u, font: f.display, weight: 700, color: C.paper, spacing: -0.04 });
    rise(ctx, `${C.ink}  60%`, W * 0.05, y + 30 * u, s, { ...mono, color: C.paper });
  }
  SWATCHES.forEach(([key, name, hex, on, share], i) => {
    const b = L.swatch[key];
    const o = { in: step(s.in, i, 8), out: s.out };
    const pad = (tall ? 12 : 22) * u;
    if (i < 3) {
      const size = tall ? 38 * u : Math.min(54 * u, b.w * 0.2);
      const big = { size, font: f.display, weight: 700, color: on, spacing: -0.04 };
      if (tall) {
        rise(ctx, name.toLocaleUpperCase('en'), b.x + pad * 1.6, b.y + b.h - pad * 1.2, o, big);
        rise(ctx, share ? `${hex}  ${share}` : hex, b.x + b.w - pad * 1.6, b.y + b.h - pad * 1.4, o, { ...mono, color: on, align: 'right' });
      } else {
        rise(ctx, hex, b.x + pad, b.y + b.h - pad, o, { ...mono, color: on, max: b.w - pad * 1.5 });
        rise(ctx, name.toLocaleUpperCase('en'), b.x + pad, b.y + b.h - pad - 28 * u, o, big);
        if (share) rise(ctx, share, b.x + pad, b.y + pad + 14 * u, o, { ...mono, color: on });
      }
    } else {
      const small = { size: (tall ? 13 : 18) * u, font: f.display, weight: 700, color: on, max: b.w - pad * 1.3 };
      rise(ctx, name, b.x + pad * 0.7, b.y + b.h - pad - (tall ? 0 : 24 * u), o, small);
      if (!tall) rise(ctx, hex, b.x + pad * 0.7, b.y + b.h - pad, o, { ...mono, size: 14 * u, color: on, max: b.w - pad * 1.3 });
    }
  });
}

export function printType(ctx: Ctx, L: Layout, s: Show, f: Fonts) {
  const { word, unit: u, W, band, tall, cx } = L;
  const y = word.y + word.cap + 52 * u;
  const e = soft(s.in) * (1 - s.out);
  // The string measures the word: its count runs up as the ends are reached
  rise(ctx, String(Math.round((12400 * soft(s.stay * 2.6)) / 5) * 5).replace(/(\d)(?=\d{3}$)/, '$1 '), cx, y + 6.5 * u, s, { size: 19 * u, font: f.mono, weight: 500, color: C.ink, align: 'center' });
  ctx.strokeStyle = C.ink;
  ctx.lineWidth = Math.max(1.5, 2 * u);
  if (e > 0.6) {
    for (const x of [word.x, word.x + word.w]) {
      line(ctx, x, y - 12 * u, x, y + 12 * u);
      tick(ctx, x, y, 7 * u);
    }
  }
  const faces: [string, string, number, number, boolean][] = [
    ['Space Grotesk', f.display, 700, 1, false],
    ['Inter', f.body, 500, 1, false],
    ['Instrument Serif', f.serif, 400, 1.18, true],
    ['JetBrains Mono', f.mono, 500, 0.88, false],
  ];
  const size = tall ? 25 * u : Math.min(30 * u, W * 0.019);
  const x0 = tall ? W * 0.06 : W * 0.05;
  const x1 = tall ? W * 0.94 : word.x + word.w;
  faces.forEach(([name, font, weight, k, italic], i) => {
    const at = tall ? (i % 2 ? x1 : x0) : [x0, x0 + (x1 - x0) * 0.37, x0 + (x1 - x0) * 0.66, x1][i];
    const align = tall ? (i % 2 ? 'right' : 'left') : (['left', 'center', 'center', 'right'] as const)[i];
    const yy = tall ? band * (i < 2 ? 0.44 : 0.8) : band * 0.5 + size * 0.35;
    rise(ctx, name, at, yy, s, { size: size * k, font, weight, italic, color: i === 2 ? C.rose : C.paper, align }, i, 4);
  });
}

/* The floor plan around the walls: same numbers and same drawing order as the one on the client's website */
const AXES_X: [string, number][] = [['A', 80], ['B', 440], ['C', 580], ['D', 720]];
const AXES_Y: [string, number][] = [['1', 80], ['2', 260], ['3', 440]];
const GLASS = 'M165 77H315M165 83H315M525 77H635M525 83H635M717 145V215M723 145V215M625 437H685M625 443H685M77 205V315M83 205V315';
const DOORS = 'M300 440V380M300 380A60 60 0 0 1 360 440M440 240H490M490 240A50 50 0 0 0 440 190M440 300H490M490 300A50 50 0 0 1 440 350M670 260V310M670 310A50 50 0 0 1 620 260';
const FURNITURE =
  'M110 330H280V374H110ZM110 344H280M334 170A34 34 0 1 1 266 170A34 34 0 1 1 334 170M285 117H315V133H285ZM285 207H315V223H285ZM590 100H702V224H590ZM598 108H642V130H598ZM650 108H694V130H650ZM446 404H574V432H446ZM499 418A9 9 0 1 1 481 418A9 9 0 1 1 499 418M546 418A6 6 0 1 1 534 418A6 6 0 1 1 546 418M628 370H714V434H628ZM617 290A12 16 0 1 1 593 290A12 16 0 1 1 617 290';
const ROOMS: [string, string, number, number][] = [['SALON', '48.6 m²', 200, 262], ['YATAK ODASI', '18.9 m²', 516, 172], ['MUTFAK', '9.5 m²', 514, 364], ['BANYO', '9.5 m²', 662, 340]];

export function printPlan(ctx: Ctx, L: Layout, s: Show, f: Fonts) {
  const { plan: g, tall } = L;
  const out = 1 - s.out;
  const at = (a: number, b: number) => during(s, a, b);
  const px = Math.max(1, 1.1 * L.unit) / g.k;
  const small = tall ? 21 : 13.5;
  const mono = { size: small, font: f.mono, weight: 500, color: C.paper, align: 'center' as const };
  ctx.save();
  ctx.translate(g.x, g.y);
  ctx.scale(g.k, g.k);
  ctx.strokeStyle = C.concrete;
  ctx.lineWidth = px;

  const p = soft(s.in) * out;
  ctx.setLineDash([12, 5, 2, 5]);
  ctx.globalAlpha = 0.55;
  AXES_X.forEach(([, x], i) => line(ctx, x, -16, x, 520, step(p, i, 7)));
  AXES_Y.forEach(([, y], i) => line(ctx, -2, y, 790, y, step(p, i + 4, 7)));
  ctx.setLineDash([]);
  ctx.globalAlpha = 1;
  const r = tall ? 17 : 13;
  [...AXES_X.map(([l, x]) => [l, x, -16 - r] as const), ...AXES_Y.map(([l, y]) => [l, -2 - r, y] as const)].forEach(([l, x, y], i) => {
    const q = step(p, i, 7);
    if (q <= 0) return;
    ctx.beginPath();
    ctx.arc(x, y, r, -Math.PI / 2, -Math.PI / 2 + TAU * q);
    ctx.stroke();
    rise(ctx, l, x, y + small * 0.35, { in: q, out: s.out }, mono);
  });

  /** Lines of known length draw themselves with a dash as long as the longest one */
  const draw = (d: string, q: number, len: number, color: string) => {
    if (q <= 0) return;
    ctx.strokeStyle = color;
    ctx.setLineDash(q < 1 ? [len, len] : []);
    ctx.lineDashOffset = len * (1 - q);
    ctx.stroke(path(d));
    ctx.setLineDash([]);
  };
  draw(GLASS, at(0, 0.25), 160, C.paper);
  draw(DOORS, at(0.1, 0.4), 100, C.rose);
  draw(FURNITURE, at(0.22, 0.6), 480, C.concrete);

  const q = at(0.4, 0.75);
  const y1 = 36;
  if (!tall) {
    dimension(ctx, 80, y1, 440, y1, '6 975', q, small, f, C.paper, C.ink);
    dimension(ctx, 440, y1, 720, y1, '5 425', q, small, f, C.paper, C.ink);
  }
  dimension(ctx, 80, 492, 720, 492, '12 400', q, small, f, C.paper, C.ink);
  dimension(ctx, 768, 440, 768, 80, '6 975', q, small, f, C.paper, C.ink);

  ROOMS.forEach(([name, size, x, y], i) => {
    const o = { in: at(0.3 + i * 0.06, 0.55 + i * 0.06), out: 0 };
    rise(ctx, name, x, y, o, { size: tall ? 19 : 17, font: f.display, weight: 700, color: C.paper, align: 'center', spacing: 0.02 });
    rise(ctx, size, x, y + (tall ? 24 : 18), o, { ...mono, color: C.rose });
  });
  ctx.restore();
}

/** Sheet numbers and names from the guide, each with a small drawing on a 24 by 24 grid */
const SHEETS: [string, string, string][] = [
  ['A-000', 'Cover', 'M2 4H22V20H2ZM5 16L12 10L19 16'],
  ['A-101', 'Mark', 'M6 9V5L12 2L18 5V9L12 6ZM6 15V13L12 10L18 13V15L12 12ZM18 19L12 22L6 19V18L12 15L18 18'],
  ['A-102', 'Construction', 'M12 2L22 7V17L12 22L2 17V7ZM2 7L12 12L22 7M12 12V22M7 4.5L17 9.5V19.5M17 4.5L7 9.5V19.5'],
  ['A-103', 'Usage', 'M2 13L7 18L15 6M17 14L22 19M22 14L17 19'],
  ['A-201', 'Colour', 'M2 4H13V20H2ZM13 4H19V20H13ZM19 4H22V20H19Z'],
  ['A-301', 'Typography', 'M3 20L9 4L15 20M5.2 14H12.8M22 20V11M22 15.5A3 4.5 0 1 1 16.5 15.5A3 4.5 0 1 1 22 15.5'],
  ['A-401', 'Drafting', 'M2 12H22M2 8V16M22 8V16M0.5 13.5L3.5 10.5M20.5 13.5L23.5 10.5'],
  ['A-501', 'Components', 'M7 5H17A3.5 3.5 0 0 1 17 12H7A3.5 3.5 0 0 1 7 5ZM2 16H22M2 20H22'],
  ['A-601', 'Motion', 'M3 3V21H21M3 21C5 5 9 4 21 4'],
  ['A-701', 'Applications', 'M2 4H15V13H2ZM2 7H15M17 4H22V13H17ZM2 15H9V21H2ZM11 15H22V21H11Z'],
];

export function printSheets(ctx: Ctx, L: Layout, s: Show, f: Fonts) {
  const { unit: u, tall } = L;
  SHEETS.forEach(([no, name, icon], n) => {
    const b = L.sheet(n);
    const tone = sheetTone(n);
    const on = tone === C.paper ? C.ink : C.paper;
    const o = { in: step(s.in, n, 11, 0.75), out: s.out };
    const p = Math.min(18 * u, b.w * 0.08);
    rise(ctx, name.toUpperCase(), b.x + p, b.y + b.h - p, o, { size: Math.min(b.h * 0.19, b.w * 0.115), font: f.display, weight: 700, color: on, spacing: -0.02, max: b.w - p * 2 });
    rise(ctx, no, b.x + b.w - p, b.y + p + 11 * u, o, { size: 15 * u, font: f.mono, weight: 500, color: tone === C.paper ? C.brand : tone === C.brand ? C.paper : C.rose, align: 'right' });
    const draw = o.in * (1 - o.out);
    if (draw <= 0) return;
    const k = Math.min(b.h * 0.42, b.w * 0.34) / 24;
    ctx.save();
    ctx.translate(b.x + p, b.y + p);
    ctx.scale(k, k);
    ctx.strokeStyle = on;
    ctx.lineWidth = 1.3;
    if (draw < 1) {
      ctx.setLineDash([80, 80]);
      ctx.lineDashOffset = 80 * (1 - draw);
    }
    ctx.stroke(path(icon));
    ctx.restore();
  });

  // The title block every sheet carries
  const b = L.sheet(10);
  const o = { in: step(s.in, 10, 11, 0.75), out: s.out };
  const e = o.in * (1 - o.out);
  mark(ctx, b.x + b.w * 0.13, b.y + b.h / 2, b.h * 0.62, C.paper, e);
  ctx.strokeStyle = C.concreteDark;
  ctx.lineWidth = 1;
  const cells: [string, string, number][] = [['Project', tall ? 'Archovia' : 'Archovia studio', 0.26], ['Scale', '1:1', 0.66], ['Rev.', '02', 0.84]];
  cells.forEach(([k, v, x], i) => {
    const px = b.x + b.w * x;
    line(ctx, px, b.y + b.h * 0.16, px, b.y + b.h * 0.84, e);
    const q = { in: step(o.in, i, 3), out: o.out };
    rise(ctx, k, px + 12 * u, b.y + b.h * 0.42, q, { size: 13 * u, font: f.mono, color: C.concrete });
    rise(ctx, v, px + 12 * u, b.y + b.h * 0.68, q, { size: Math.min(20 * u, b.h * 0.2), font: f.display, weight: 700, color: C.paper, max: b.w * 0.36 });
  });
}

/** The arrow and asterisk of the client's own glyph set */
function arrow(ctx: Ctx, x: number, y: number, r: number, color: string, p: number) {
  if (p <= 0) return;
  ctx.strokeStyle = color;
  ctx.lineWidth = r * 0.24;
  line(ctx, x - r * 0.7, y + r * 0.7, x + r * 0.62, y - r * 0.62, p);
  if (p < 0.9) return;
  ctx.beginPath();
  ctx.moveTo(x - r * 0.45, y - r * 0.7);
  ctx.lineTo(x + r * 0.7, y - r * 0.7);
  ctx.lineTo(x + r * 0.7, y + r * 0.45);
  ctx.stroke();
}

/** Corner marks inside a plate */
function crops(ctx: Ctx, w: number, h: number, inset: number, color: string, p: number) {
  if (p <= 0) return;
  ctx.strokeStyle = color;
  ctx.lineWidth = Math.max(0.75, inset * 0.09);
  const r = inset * 0.9 * p;
  for (const [x, dx] of [[inset, 1], [w - inset, -1]])
    for (const [y, dy] of [[inset, 1], [h - inset, -1]]) {
      ctx.beginPath();
      ctx.moveTo(x + dx * r, y);
      ctx.lineTo(x, y);
      ctx.lineTo(x, y + dy * r);
      ctx.stroke();
    }
}

export function printApps(ctx: Ctx, L: Layout, s: Show, f: Fonts) {
  const e = soft(s.in) * (1 - s.out);
  const caps = { font: f.display, weight: 700, spacing: -0.04 };
  const mono = { font: f.mono, weight: 500 };

  inside(ctx, L.app('browser'), (w, h) => {
    const bar = h * 0.078;
    ctx.fillStyle = C.concreteDark;
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.arc(bar * (0.65 + i * 0.5), bar / 2, bar * 0.15 * e, 0, TAU);
      ctx.fill();
    }
    rise(ctx, 'cheerios-design.github.io/archovia-website', bar * 2.3, bar * 0.64, s, { ...mono, size: bar * 0.38, color: C.concrete });
    const ny = h * 0.132;
    mark(ctx, w * 0.026, ny, h * 0.062, C.paper, e);
    rise(ctx, 'ARCHOVIA', w * 0.042, ny + h * 0.013, s, { size: h * 0.036, font: f.display, weight: 700, spacing: 0.06, color: C.paper });
    ['Hakkımızda', 'Hizmetler', 'Projeler', 'İletişim'].forEach((t, i) =>
      rise(ctx, t.toLocaleUpperCase('tr'), w * [0.37, 0.485, 0.585, 0.675][i], ny + h * 0.009, s, { size: h * 0.024, font: f.body, weight: 500, color: C.concrete, spacing: 0.04 }),
    );
    rise(ctx, 'TEKLİF ALIN', w * 0.935, ny + h * 0.009, s, { size: h * 0.022, font: f.display, weight: 700, color: C.ink, align: 'center' });
    rise(ctx, 'ARCHOVIA', w * 0.035, h * 0.435, s, { ...caps, size: h * 0.295, spacing: -0.06, color: C.ink });
    arrow(ctx, w * 0.935, h * 0.27, h * 0.045, C.ink, e);
    ctx.lineWidth = Math.max(0.75, h * 0.0025);
    dimension(ctx, w * 0.038, h * 0.48, w * 0.962, h * 0.48, '12 400', e, h * 0.024, f, C.concreteDark);
    rise(ctx, 'MİMARLIK, İÇ MİMARLIK VE ÜRÜN TASARIMI STÜDYOSU', w * 0.038, h * 0.557, s, { size: h * 0.027, font: f.display, weight: 700, color: C.ink });
    rise(ctx, 'Est. 2024', w * 0.962, h * 0.563, s, { size: h * 0.05, font: f.display, weight: 500, color: C.ink, align: 'right' });
    // Boards and a round window on the gable, and the light side of its roof
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(w * 0.475, h * 0.975);
    ctx.lineTo(w * 0.68, h * 0.73);
    ctx.lineTo(w * 0.885, h * 0.975);
    ctx.clip();
    ctx.fillStyle = C.concrete;
    ctx.fillRect(w * 0.47, h * (0.975 - 0.25 * e), w * 0.42, h * 0.25);
    ctx.strokeStyle = C.concreteDark;
    for (let x = 0.48; x < 0.89; x += 0.016) line(ctx, w * x, h * 0.975, w * x, h * 0.72, e);
    ctx.restore();
    ctx.fillStyle = C.ink;
    ctx.beginPath();
    ctx.arc(w * 0.68, h * 0.85, h * 0.032 * e, 0, TAU);
    ctx.fill();
  });

  inside(ctx, L.app('back'), (w, h) => mark(ctx, w / 2, h / 2, h * 0.5, C.paper, e));

  inside(ctx, L.app('front'), (w, h) => {
    crops(ctx, w, h, h * 0.055, C.concrete, e);
    rise(ctx, 'ARCHOVIA STÜDYO', w * 0.065, h * 0.2, s, { ...caps, spacing: -0.02, size: h * 0.115, color: C.ink });
    rise(ctx, 'Mimarlık, iç mimarlık, ürün', w * 0.065, h * 0.32, s, { ...mono, size: h * 0.07, color: C.brand });
    mark(ctx, w * 0.91, h * 0.21, h * 0.2, C.ink, e);
    ctx.strokeStyle = C.ink;
    ctx.lineWidth = Math.max(0.75, h * 0.008);
    line(ctx, w * 0.065, h * 0.7, w * 0.935, h * 0.7, e);
    rise(ctx, 'info@archovia.com', w * 0.065, h * 0.86, s, { size: h * 0.082, font: f.body, weight: 500, color: C.ink });
  });

  inside(ctx, L.app('post'), (w, h) => {
    rise(ctx, 'PROJELER', w * 0.07, h * 0.12, s, { size: w * 0.045, font: f.display, weight: 700, color: C.ink, spacing: 0.06 });
    rise(ctx, 'A-301', w * 0.93, h * 0.12, s, { ...mono, size: w * 0.042, color: C.brand, align: 'right' });
    // Glazing on the broken roof
    ctx.strokeStyle = C.ink;
    ctx.lineWidth = Math.max(1, w * 0.007);
    for (let i = 0; i < 6; i++) {
      const x = 0.5 + i * 0.072;
      line(ctx, w * x, h * 0.62, w * x, h * (0.2 + ((x - 0.5) / 0.43) * 0.24 + 0.06), step(e, i, 6));
    }
    line(ctx, w * 0.5, h * 0.44, w * 0.86, h * 0.44, e);
    rise(ctx, 'KIRIK ÇATI', w * 0.07, h * 0.79, s, { ...caps, size: w * 0.135, color: C.ink });
    if (e > 0) {
      setFont(ctx, { ...caps, size: w * 0.135, color: C.ink });
      const at = w * 0.07 + ctx.measureText('KIRIK ÇATI ').width;
      rise(ctx, 'Evi', at, h * 0.79, s, { size: w * 0.155, font: f.serif, italic: true, color: C.brand });
    }
    ctx.lineWidth = Math.max(0.75, w * 0.004);
    dimension(ctx, w * 0.07, h * 0.9, w * 0.93, h * 0.9, 'KONUT 2024', e, w * 0.036, f, C.concreteDark);
  });

  inside(ctx, L.app('letter'), (w, h) => {
    mark(ctx, w * 0.1, h * 0.085, h * 0.065, C.ink, e);
    rise(ctx, 'ARCHOVIA', w * 0.16, h * 0.097, s, { size: w * 0.06, font: f.display, weight: 700, spacing: 0.06, color: C.ink });
    ctx.fillStyle = C.ink;
    ctx.fillRect(w * 0.08, h * 0.19, w * 0.5 * e, h * 0.009);
    ctx.fillStyle = C.concrete;
    [0.84, 0.84, 0.78, 0.6, 0, 0.84, 0.8, 0.84, 0.4].forEach((x, i) => ctx.fillRect(w * 0.08, h * (0.24 + i * 0.034), w * x * step(e, i, 9), Math.max(0.75, h * 0.004)));
    ctx.strokeStyle = C.ink;
    ctx.lineWidth = Math.max(0.75, h * 0.003);
    if (e > 0) ctx.strokeRect(w * 0.08, h * 0.86, w * 0.84 * e, h * 0.075);
    ['Archovia', '1:1', 'L-001'].forEach((t, i) => {
      if (i) line(ctx, w * (0.08 + i * 0.28), h * 0.86, w * (0.08 + i * 0.28), h * 0.935, e);
      rise(ctx, t, w * (0.11 + i * 0.28), h * 0.908, s, { ...mono, size: w * 0.045, color: i === 2 ? C.brand : C.ink });
    });
  });

  inside(ctx, L.app('story'), (w, h) => {
    // The mark as an outline, larger than the frame
    if (e > 0) {
      ctx.save();
      ctx.translate(w * 0.74, h * 0.03);
      const k = (h * 0.92) / 16;
      ctx.scale(k, k);
      ctx.translate(-2 * MODULE, 0);
      ctx.fillStyle = C.brand;
      ctx.beginPath();
      ctx.rect(-1, 0, 12, 16 * e);
      ctx.clip();
      ctx.fill(markPath());
      ctx.strokeStyle = C.brand;
      ctx.lineWidth = 0.05;
      ctx.stroke(markPath());
      ctx.restore();
    }
    ctx.fillStyle = C.ink;
    ctx.fillRect(0, h * (1 - 0.27 * e), w, h);
    rise(ctx, 'BİRLİKTE', w * 0.09, h * 0.825, s, { ...caps, size: w * 0.16, color: C.paper });
    rise(ctx, 'tasarlayalım', w * 0.09, h * 0.92, s, { size: w * 0.17, font: f.serif, italic: true, color: C.rose });
  });

  inside(ctx, L.app('plaque'), (w, h) => {
    const r = Math.min(w, h);
    ctx.fillStyle = C.ink;
    for (const x of [0.05, 0.95]) for (const y of [0.05, 0.95]) {
      ctx.beginPath();
      ctx.arc(w / 2 + (x - 0.5) * (w - r * 0.02), h / 2 + (y - 0.5) * (h - r * 0.02), r * 0.014 * e, 0, TAU);
      ctx.fill();
    }
    mark(ctx, w / 2, h * 0.4, h * 0.42, C.paper, e);
    rise(ctx, 'ARCHOVIA', w / 2, h * 0.755, s, { size: Math.min(h * 0.072, w * 0.12), font: f.display, weight: 700, spacing: 0.16, color: C.paper, align: 'center' });
    rise(ctx, 'STÜDYO', w / 2, h * 0.84, s, { ...mono, size: Math.min(h * 0.042, w * 0.075), spacing: 0.1, color: C.rose, align: 'center' });
  });
}

export function printLockup(ctx: Ctx, L: Layout, s: Show) {
  const { lock, tall } = L;
  const [tx, ty, k] = lock.text;
  ctx.save();
  ctx.translate(lock.x + tx * lock.s, lock.y + ty * lock.s);
  ctx.scale(lock.s * k, lock.s * k);
  ctx.beginPath();
  ctx.rect(-50, -760, 8000, 790);
  ctx.clip();
  ctx.fillStyle = C.paper;
  WORDMARK.forEach((d, i) => {
    ctx.save();
    ctx.translate(tall ? i * STACKED_TRACKING : 0, (1 - step(s.in, i, 8)) * 800);
    ctx.fill(path(d));
    ctx.restore();
  });
  ctx.restore();
}
