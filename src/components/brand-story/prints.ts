import { BLADES, BOARD_IRIS, HEPTAGON, LETTERING, PUPIL, DISC, RING, TAGLINE, WORDMARK, LOCKUP_IRIS } from './sdmt-vectors';
import { C, type Box, type Layout } from './scenes';

/**
 * Everything printed on the pieces once they have arrived: lettering, labels, icons, construction lines.
 * Nothing fades. Type rises out of a slot, lines draw themselves, the ring lettering sweeps round.
 */
export type Fonts = { display: string; body: string; mono: string };
export type Ctx = CanvasRenderingContext2D;
/** In and out of a scene, both 0 to 1 */
export type Show = { in: number; out: number; /** 0 to 1 through the scene's stay */ stay: number };

const TAU = Math.PI * 2;
const clamp = (v: number) => Math.min(1, Math.max(0, v));
/** One item of a staggered group */
const step = (v: number, i: number, n: number, overlap = 0.6) => {
  const each = 1 / (1 + (n - 1) * (1 - overlap));
  const p = clamp((v - i * each * (1 - overlap)) / each);
  return 1 - (1 - p) ** 3;
};

// Built on first use, because there is no Path2D while the page is being prerendered
const cache = new Map<string, Path2D>();
const path = (d: string) => {
  let p = cache.get(d);
  if (!p) cache.set(d, (p = new Path2D(d)));
  return p;
};
const bladePath = () => {
  let p = cache.get('blades');
  if (!p) {
    p = new Path2D();
    for (const b of BLADES) {
      b.forEach(([x, y], i) => (i ? p!.lineTo(x, y) : p!.moveTo(x, y)));
      p.closePath();
    }
    cache.set('blades', p);
  }
  return p;
};
const letters = [WORDMARK[0], WORDMARK[1] + WORDMARK[2], WORDMARK[3], WORDMARK[4]];

type TextOpts = { size: number; font: string; weight?: number; color: string; align?: CanvasTextAlign; stroke?: boolean; spacing?: number; max?: number };

export function setFont(ctx: Ctx, o: { size: number; font: string; weight?: number; spacing?: number }) {
  ctx.font = `${o.weight ?? 400} ${o.size}px ${o.font}`;
  if ('letterSpacing' in ctx) ctx.letterSpacing = `${(o.spacing ?? 0) * o.size}px`;
}

/** A line of type rising out of a slot (y is the baseline) */
function rise(ctx: Ctx, text: string, x: number, y: number, s: Show, o: TextOpts, i = 0, n = 1) {
  const a = step(s.in, i, n);
  const b = step(s.out, i, n);
  if (a <= 0 || b >= 1) return;
  setFont(ctx, o);
  let size = o.size;
  if (o.max) {
    const w = ctx.measureText(text).width;
    if (w > o.max) setFont(ctx, { ...o, size: (size = (o.size * o.max) / w) });
  }
  ctx.textAlign = o.align ?? 'left';
  ctx.textBaseline = 'alphabetic';
  const moving = a < 1 || b > 0;
  if (moving) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(x - 4000, y - size * 1.22, 8000, size * 1.52);
    ctx.clip();
  }
  const dy = ((1 - a) - b) * size * 1.55;
  if (o.stroke) {
    ctx.strokeStyle = o.color;
    ctx.lineWidth = Math.max(1, size * 0.022);
    ctx.lineJoin = 'round';
    ctx.strokeText(text, x, y + dy);
  } else {
    ctx.fillStyle = o.color;
    ctx.fillText(text, x, y + dy);
  }
  if (moving) ctx.restore();
}

function line(ctx: Ctx, x1: number, y1: number, x2: number, y2: number, p: number) {
  if (p <= 0) return;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x1 + (x2 - x1) * p, y1 + (y2 - y1) * p);
  ctx.stroke();
}

/** Draws in the box's own coordinates: 0,0 is its top left corner, turned with it */
function inside(ctx: Ctx, b: Box, fn: (w: number, h: number) => void, clip = false) {
  ctx.save();
  ctx.translate(b.x + b.w / 2, b.y + b.h / 2);
  ctx.rotate(b.angle);
  ctx.translate(-b.w / 2, -b.h / 2);
  if (clip) {
    ctx.beginPath();
    ctx.rect(0, 0, b.w, b.h);
    ctx.clip();
  }
  fn(b.w, b.h);
  ctx.restore();
}

/** The small mark used on applications */
function miniMark(ctx: Ctx, x: number, y: number, r: number, blade: string, pupil: string, p = 1, turn = 0, open = 1) {
  if (p <= 0) return;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(r * p, r * p);
  ctx.save();
  ctx.rotate(turn);
  ctx.scale(open, open);
  ctx.fillStyle = blade;
  ctx.fill(bladePath());
  ctx.restore();
  ctx.fillStyle = pupil;
  ctx.beginPath();
  ctx.arc(0, 0, PUPIL, 0, TAU);
  ctx.fill();
  ctx.restore();
}

/* ─── The badge ──────────────────────────────────────────── */

export function printBadge(ctx: Ctx, L: Layout, s: Show, f: Fonts) {
  const { cx, cy, badgeR: R, unit: u } = L;
  const sweep = clamp(s.in * 1.1) * (1 - s.out);
  if (sweep > 0) {
    ctx.save();
    ctx.translate(cx, cy);
    if (sweep < 1) {
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, R * RING, Math.PI * 0.75, Math.PI * 0.75 + TAU * sweep);
      ctx.closePath();
      ctx.clip();
    }
    ctx.scale(R / BOARD_IRIS, R / BOARD_IRIS);
    ctx.translate(-500, -500);
    ctx.fillStyle = C.dusk;
    ctx.fill(path(LETTERING));
    ctx.restore();
  }

  // Construction lines arrive while the badge is on screen and leave before it moves on
  const p = clamp((s.stay - 0.22) / 0.4) * (1 - s.out);
  if (p <= 0) return;
  const e = 1 - (1 - p) ** 2;
  ctx.save();
  ctx.lineWidth = Math.max(1, 1.2 * u);
  const rings: [number, string][] = [[RING, 'R 300'], [DISC, 'R 283'], [1, 'R 193'], [PUPIL, 'R 87']];
  rings.forEach(([r, label], i) => {
    const q = step(e, i, 6);
    ctx.strokeStyle = i === 0 ? C.paper : i === 3 ? C.periLight : C.ink;
    ctx.setLineDash([5 * u, 4 * u]);
    ctx.beginPath();
    ctx.arc(cx, cy, R * r, -Math.PI / 2, -Math.PI / 2 + TAU * q);
    ctx.stroke();
    if (!L.tall && q > 0) {
      ctx.setLineDash([]);
      const a = [-1.02, -0.72, -0.42, 0.04][i];
      const x1 = cx + Math.cos(a) * R * r;
      const y = cy + Math.sin(a) * R * r;
      const x2 = cx + R * RING + 34 * u;
      ctx.save();
      ctx.strokeStyle = C.ink;
      line(ctx, x1, y, x2, y, q);
      // Over the dark screen the same line has to be light
      ctx.beginPath();
      ctx.rect(0, 0, L.W, L.H);
      ctx.arc(cx, cy, R * RING, 0, TAU, true);
      ctx.clip();
      ctx.strokeStyle = C.peri;
      line(ctx, x1, y, x2, y, q);
      ctx.restore();
      rise(ctx, label, x2 + 10 * u, y + 5 * u, { in: q, out: s.out, stay: 1 }, { size: 15 * u, font: f.mono, color: C.paper });
    }
  });
  ctx.setLineDash([]);
  const q = step(e, 4, 6);
  if (q > 0) {
    ctx.strokeStyle = C.ink;
    for (let i = 0; i < 7; i++) {
      const [x1, y1] = HEPTAGON[i];
      const [x2, y2] = HEPTAGON[(i + 1) % 7];
      line(ctx, cx + x1 * R, cy + y1 * R, cx + x2 * R, cy + y2 * R, q);
    }
  }
  ctx.restore();
}

/* ─── Palette ────────────────────────────────────────────── */

const SWATCHES: [string, string, string, string][] = [
  ['peri', 'Peri', C.peri, C.ink], ['dusk', 'Dusk', C.dusk, C.paper], ['paper', 'Paper', C.paper, C.ink],
  ['inkSoft', 'Ink soft', C.inkSoft, C.paper], ['duskDark', 'Dusk dark', C.duskDark, C.paper], ['periDark', 'Peri dark', C.periDark, C.ink],
  ['periLight', 'Peri light', C.periLight, C.ink], ['mist', 'Mist', C.mist, C.ink],
];

export function printPalette(ctx: Ctx, L: Layout, s: Show, f: Fonts) {
  const { unit: u, tall } = L;
  const ink = L.swatch.ink;
  if (tall) rise(ctx, `Ink ${C.ink}`, L.W * 0.94, L.H - 18 * u, s, { size: 14 * u, font: f.mono, color: C.periLight, align: 'right' });
  else {
    const x = L.W * 0.05;
    rise(ctx, 'INK', x, ink.y + L.H * 0.09 + 50 * u, s, { size: 62 * u, font: f.display, color: C.paper });
    rise(ctx, C.ink, x, ink.y + L.H * 0.09 + 80 * u, s, { size: 15 * u, font: f.mono, color: C.paper });
  }
  SWATCHES.forEach(([key, name, hex, on], i) => {
    const b = L.swatch[key];
    const main = i < 3;
    const pad = (tall ? 12 : 22) * u;
    const o = { in: step(s.in, i, 8), out: s.out, stay: 1 };
    if (main) {
      const size = tall ? 38 * u : Math.min(62 * u, b.w * 0.34);
      if (tall) {
        rise(ctx, name.toUpperCase(), b.x + pad * 1.6, b.y + b.h - pad * 1.1, o, { size, font: f.display, color: on });
        rise(ctx, hex, b.x + b.w - pad * 1.6, b.y + b.h - pad * 1.3, o, { size: 15 * u, font: f.mono, color: on, align: 'right' });
      } else {
        rise(ctx, hex, b.x + pad, b.y + b.h - pad, o, { size: 15 * u, font: f.mono, color: on, max: b.w - pad * 1.5 });
        rise(ctx, name.toUpperCase(), b.x + pad, b.y + b.h - pad - 28 * u, o, { size, font: f.display, color: on });
      }
    } else if (tall) {
      rise(ctx, name, b.x + pad * 0.7, b.y + b.h - pad, o, { size: 13 * u, font: f.body, weight: 700, color: on, max: b.w - pad * 1.2 });
    } else {
      rise(ctx, name, b.x + pad * 0.8, b.y + b.h - pad - 24 * u, o, { size: 19 * u, font: f.body, weight: 700, color: on, max: b.w - pad * 1.4 });
      rise(ctx, hex, b.x + pad * 0.8, b.y + b.h - pad, o, { size: 14 * u, font: f.mono, color: on, max: b.w - pad * 1.4 });
    }
  });
}

/* ─── Type ───────────────────────────────────────────────── */

const pad2 = (n: number) => String(Math.floor(n)).padStart(2, '0');

export function printType(ctx: Ctx, L: Layout, s: Show, f: Fonts) {
  const { word, unit: u, W, band, tall, cx } = L;
  const pill = (text: string, x: number, y: number, a: number, color: string) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(a);
    rise(ctx, text, 0, 6.5 * u, s, { size: 20 * u, font: f.body, weight: 700, color, align: 'center' });
    ctx.restore();
  };
  pill('afiş', word.x + word.w * 0.9, word.y - 48 * u, 0.12, C.ink);
  pill('kurgu', word.x + word.w * 0.1, word.y - 46 * u, -0.14, C.peri);

  // Timecode rule: the time runs with the scroll, at 24 frames a second
  const y = word.y + word.cap + 50 * u;
  const e = step(s.in, 0, 1) * (1 - s.out);
  ctx.strokeStyle = C.ink;
  ctx.lineWidth = Math.max(1, 1.5 * u);
  const frames = Math.round(s.stay * 24 * 14);
  const tc = `00:01:${pad2(24 + frames / 24)}:${pad2(frames % 24)}`;
  const o = { size: 18 * u, font: f.mono, color: C.ink };
  // The rec dot sits in front of the time
  rise(ctx, tc, cx + 16 * u, y + 6 * u, s, o);
  const right = cx + 16 * u + 11 * 0.612 * o.size;
  line(ctx, cx - 24 * u, y, word.x, y, e);
  line(ctx, right + 12 * u, y, word.x + word.w, y, e);
  if (e > 0.98) {
    line(ctx, word.x, y - 9 * u, word.x, y + 9 * u, 1);
    line(ctx, word.x + word.w, y - 9 * u, word.x + word.w, y + 9 * u, 1);
  }

  // The three typefaces, each set in itself, on the torn band
  const faces: [string, string, number, number][] = [['ANTON', f.display, 400, 1.1], ['Space Grotesk', f.body, 700, 1], ['Space Mono', f.mono, 400, 0.94]];
  const size = tall ? 21 * u : 34 * u;
  const x0 = tall ? W * 0.06 : W * 0.05;
  const x1 = tall ? W * 0.94 : word.x + word.w;
  const xs = [x0, tall ? W * 0.45 : (x0 + x1) / 2, x1];
  faces.forEach(([name, font, weight, k], i) =>
    rise(ctx, name, xs[i], band * 0.5 + size * 0.36, s, { size: size * k, font, weight, color: C.paper, align: (['left', 'center', 'right'] as const)[i] }, i, 3),
  );
}

/* ─── Clapperboard ───────────────────────────────────────── */

export function printSlate(ctx: Ctx, L: Layout, s: Show, f: Fonts) {
  const { slate: b } = L;
  const e = step(s.in, 0, 1) * (1 - s.out);
  ctx.fillStyle = C.ink;
  // The fixed row of stripes leans the other way
  const w = b.w / 14;
  const lean = b.bar * 0.62;
  for (let i = 0; i < 7; i++) {
    const x = b.x + (i + 0.3) * (b.w / 7);
    const h = b.bar * step(e, i, 7);
    const k = h / b.bar;
    ctx.beginPath();
    ctx.moveTo(x - lean / 2, b.y);
    ctx.lineTo(x - lean / 2 + w, b.y);
    ctx.lineTo(x - lean / 2 + w + lean * k, b.y + h);
    ctx.lineTo(x - lean / 2 + lean * k, b.y + h);
    ctx.fill();
  }
  const top = b.y + b.bar;
  const h = b.h - b.bar;
  const p = b.w * 0.045;
  ctx.strokeStyle = C.ink;
  ctx.lineWidth = Math.max(1, b.w * 0.004);
  line(ctx, b.x + p, top + h * 0.56, b.x + b.w - p, top + h * 0.56, e);
  const col = (b.w - p * 2) / 3;
  line(ctx, b.x + p + col, top + h * 0.56, b.x + p + col, b.y + b.h - p * 0.6, e);
  line(ctx, b.x + p + col * 2, top + h * 0.56, b.x + p + col * 2, b.y + b.h - p * 0.6, e);
  rise(ctx, 'KISA FİLM GECESİ', b.x + p, top + h * 0.45, s, { size: h * 0.33, font: f.display, color: C.ink, max: b.w - p * 2 }, 0, 4);
  ([['Sahne', '02'], ['Çekim', '01'], ['Kare', '24']] as const).forEach(([k, v], i) => {
    const x = b.x + p + col * i + (i ? p * 0.6 : 0);
    rise(ctx, k, x, top + h * 0.69, s, { size: h * 0.082, font: f.mono, color: C.dusk }, i + 1, 4);
    rise(ctx, v, x, top + h * 0.91, s, { size: h * 0.2, font: f.display, color: C.ink }, i + 1, 4);
  });
}

/* ─── Film ───────────────────────────────────────────────── */

export function printFilm(ctx: Ctx, L: Layout, s: Show, offset: number) {
  const { film: m, cx, cy } = L;
  const e = clamp(s.in) * (1 - s.out);
  if (e <= 0) return;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(m.angle);
  ctx.translate(offset, 0);
  // Perforations open along both edges
  ctx.fillStyle = C.ink;
  const lane = (m.across - m.inner) / 2;
  const size = lane * 0.44;
  const pitch = size * 1.9;
  for (let x = -m.length / 2 + pitch / 2; x < m.length / 2; x += pitch) {
    const h = size * 1.25 * e;
    for (const y of [-m.across / 2 + lane / 2, m.across / 2 - lane / 2]) ctx.fillRect(x - size / 2, y - h / 2, size, h);
  }
  // Each frame holds the aperture a step further closed
  for (let i = 0; i < 8; i++) {
    const x = -m.length / 2 + m.gap + i * (m.along + m.gap);
    ctx.save();
    ctx.beginPath();
    ctx.rect(x, -m.inner / 2, m.along, m.inner);
    ctx.clip();
    ctx.translate(x + m.along / 2, 0);
    ctx.rotate(-m.angle);
    const k = i / 7;
    const light = i % 2 === 0;
    miniMark(ctx, 0, 0, Math.min(m.along, m.inner) * 0.4, light ? C.peri : C.ink, light ? C.paper : C.ink, step(e, i, 8, 0.8), (1 - k) * 1.5, 1 + (1 - k) * 1.7);
    ctx.restore();
  }
  ctx.restore();
}

/* ─── Contact sheet ──────────────────────────────────────── */

// Lucide icons (ISC licence), the set used in the club's guide
const TEAMS: [string, string][] = [
  ['Kısa film', 'm12.296 3.464 3.02 3.956M20.2 6 3 11l-.9-2.4c-.3-1.1.3-2.2 1.3-2.5l13.5-4c1.1-.3 2.2.3 2.5 1.3zM3 11h18v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2zM6.18 5.276l3.1 3.899'],
  ['Senaryo', 'M13 21h8M15 5l4 4M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497z'],
  ['Kamera', 'M13.997 4a2 2 0 0 1 1.76 1.05l.486.9A2 2 0 0 0 18.003 7H20a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2h1.997a2 2 0 0 0 1.759-1.048l.489-.904A2 2 0 0 1 10.004 4zM15 13a3 3 0 1 1-6 0a3 3 0 1 1 6 0'],
  ['Kurgu', 'M9 6a3 3 0 1 1-6 0a3 3 0 1 1 6 0M8.12 8.12 12 12M20 4 8.12 15.88M9 18a3 3 0 1 1-6 0a3 3 0 1 1 6 0M14.8 14.8 20 20'],
  ['Oyunculuk', 'M10 11h.01M14 6h.01M18 6h.01M6.5 13.1h.01M22 5c0 9-4 12-6 12s-6-3-6-12q0-3 6-3c6 0 6 1 6 3M17.4 9.9c-.8.8-2 .8-2.8 0M10.1 7.1C9 7.2 7.7 7.7 6 8.6c-3.5 2-4.7 3.9-3.7 5.6 4.5 7.8 9.5 8.4 11.2 7.4.9-.5 1.9-2.1 1.9-4.7M9.1 16.5c.3-1.1 1.4-1.7 2.4-1.4'],
  ['Grafik', 'M12 22a1 1 0 0 1 0-20 10 9 0 0 1 10 9 5 5 0 0 1-5 5h-2.25a1.75 1.75 0 0 0-1.4 2.8l.3.4a1.75 1.75 0 0 1-1.4 2.8zM13.5 6.5h.01M17.5 10.5h.01M6.5 12.5h.01M8.5 7.5h.01'],
  ['Sosyal medya', 'M6 2h12a2 2 0 0 1 2 2v16a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2M12 18h.01'],
  ['Ar-Ge', 'M15 14c.2-1 .7-1.7 1.5-2.5 1-.9 1.5-2.2 1.5-3.5A6 6 0 0 0 6 8c0 1 .2 2.2 1.5 3.5.7.7 1.3 1.5 1.5 2.5M9 18h6M10 22h4'],
  ['Koordinasyon', 'M8 2v3M16 2v3M5 4h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2M3 9h18M9 15l2 2 4-4'],
];

export function printSheet(ctx: Ctx, L: Layout, s: Show, f: Fonts) {
  const { cell: c, unit: u, tall } = L;
  TEAMS.forEach(([name, icon], n) => {
    const x = c.x + (n % 3) * (c.w + c.gap);
    const y = c.y + Math.floor(n / 3) * (c.h + c.gap);
    const on = ((n % 3) + Math.floor(n / 3)) % 3 === 2 ? C.ink : C.paper;
    const p = Math.min(20 * u, c.w * 0.09);
    const o = { in: step(s.in, n, 9, 0.75), out: s.out, stay: 1 };
    const size = Math.min(c.h * 0.24, c.w * (tall ? 0.165 : 0.155));
    rise(ctx, name.toLocaleUpperCase('tr'), x + p, y + c.h - p, o, { size, font: f.display, color: on, max: c.w - p * 2 });
    const draw = o.in * (1 - o.out);
    if (draw > 0) {
      const k = (Math.min(c.h * 0.32, c.w * 0.3)) / 24;
      ctx.save();
      ctx.translate(x + p, y + p);
      ctx.scale(k, k);
      ctx.strokeStyle = on;
      ctx.lineWidth = 1.4;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      if (draw < 1) {
        ctx.setLineDash([72, 72]);
        ctx.lineDashOffset = 72 * (1 - draw);
      }
      ctx.stroke(path(icon));
      ctx.restore();
    }
    if (!tall) rise(ctx, `0${n + 1}`, x + c.w - p, y + p + 11 * u, o, { size: 14 * u, font: f.mono, color: on, align: 'right' });
  });
}

/* ─── Applications ───────────────────────────────────────── */

function perforate(ctx: Ctx, w: number, h: number, e: number, color: string) {
  ctx.fillStyle = color;
  const lane = w * 0.055;
  ctx.fillRect(0, 0, lane * e, h);
  ctx.fillRect(w - lane * e, 0, lane * e, h);
  if (e < 1) return;
  ctx.fillStyle = C.paper;
  for (let y = lane * 0.5; y < h - lane * 0.5; y += lane * 1.05) {
    ctx.fillRect(lane * 0.25, y, lane * 0.5, lane * 0.5);
    ctx.fillRect(w - lane * 0.75, y, lane * 0.5, lane * 0.5);
  }
}

/** Only the back card needs this: it must be printed before the front card covers it */
export function printBackCard(ctx: Ctx, L: Layout, s: Show, f: Fonts) {
  const e = clamp(s.in) * (1 - s.out);
  if (e <= 0) return;
  inside(ctx, L.app('back'), (w, h) => {
    perforate(ctx, w, h, e, C.ink);
    miniMark(ctx, w * 0.5, h * 0.24, w * 0.16, C.ink, C.ink, e);
    const o = { size: w * 0.15, font: f.display, color: C.ink, align: 'center' as const, max: w * 0.76 };
    rise(ctx, 'KAMERA ARKASI', w / 2, h * 0.58, s, o);
    rise(ctx, 'SENİ BEKLİYOR.', w / 2, h * 0.69, s, o);
  });
}

export function printApps(ctx: Ctx, L: Layout, s: Show, f: Fonts) {
  const e = clamp(s.in) * (1 - s.out);
  const caps = f.display;

  inside(ctx, L.app('browser'), (w, h) => {
    const bar = h * 0.09;
    ctx.fillStyle = C.dusk;
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.arc(bar * (0.65 + i * 0.52), bar / 2, bar * 0.15 * e, 0, TAU);
      ctx.fill();
    }
    rise(ctx, 'baibusdmt.vercel.app', bar * 2.3, bar * 0.65, s, { size: bar * 0.4, font: f.mono, color: C.periLight });
    // Navigation pill opens from the middle
    const nw = w * 0.74 * e;
    const nh = h * 0.085;
    const ny = bar + h * 0.035;
    ctx.fillStyle = C.ink;
    ctx.beginPath();
    ctx.roundRect(w / 2 - nw / 2, ny, nw, nh, nh / 2);
    ctx.fill();
    miniMark(ctx, w * 0.13 + nh * 0.55, ny + nh / 2, nh * 0.34, C.peri, C.paper, e);
    const small = { size: nh * 0.38, font: f.body, weight: 500, color: C.paper };
    rise(ctx, 'SDMT', w * 0.13 + nh * 1.05, ny + nh * 0.69, s, { size: nh * 0.54, font: caps, color: C.paper });
    ['Ne yapıyoruz', 'Etkinlikler', 'Ekip', 'Tüzük'].forEach((t, i) => rise(ctx, t, w * [0.35, 0.475, 0.58, 0.635][i], ny + nh * 0.63, s, small));
    if (e > 0) {
      ctx.fillStyle = C.peri;
      ctx.beginPath();
      ctx.roundRect(w * 0.87 - w * 0.125 * e, ny + nh * 0.12, w * 0.117 * e, nh * 0.76, nh * 0.38);
      ctx.fill();
    }
    rise(ctx, 'Aramıza katıl', w * 0.8035, ny + nh * 0.63, s, { ...small, weight: 700, size: nh * 0.35, color: C.ink, align: 'center' });
    const big = { size: h * 0.225, font: caps, color: C.paper, align: 'center' as const };
    rise(ctx, 'FİLM', w / 2, h * 0.475, s, big, 0, 3);
    rise(ctx, 'ÇEKİYORUZ,', w / 2, h * 0.725, s, big, 1, 3);
    rise(ctx, 'senaryosundan kurgusuna, afişinden reels’ine!', w / 2, h * 0.87, s, { size: h * 0.046, font: f.body, weight: 700, color: C.paper, align: 'center' }, 2, 3);
  }, true);

  inside(ctx, L.app('post'), (w, h) => {
    rise(ctx, 'VİZYONDA', w * 0.06, h * 0.185, s, { size: w * 0.2, font: caps, color: C.peri, stroke: true });
    const o = { size: w * 0.215, font: caps, color: C.paper, align: 'center' as const };
    rise(ctx, 'KISA FİLM', w / 2, h * 0.565, s, o, 0, 2);
    rise(ctx, 'GECESİ', w / 2, h * 0.72, s, o, 1, 2);
    rise(ctx, '14', w * 0.18, h * 0.315, s, { size: w * 0.115, font: caps, color: C.ink, align: 'center' });
    rise(ctx, 'KAS', w * 0.18, h * 0.358, s, { size: w * 0.048, font: f.mono, weight: 700, color: C.ink, align: 'center' });
    rise(ctx, 'KAYIT', w * 0.82, h * 0.3 + w * 0.027, s, { size: w * 0.074, font: caps, color: C.ink, align: 'center' });
    rise(ctx, '19:30', w * 0.06, h * 0.88, s, { size: w * 0.075, font: caps, color: C.paper });
    rise(ctx, 'BAİBÜ Kampüsü', w * 0.94, h * 0.875, s, { size: w * 0.056, font: f.body, weight: 700, color: C.periLight, align: 'right' });
  });

  inside(ctx, L.app('story'), (w, h) => {
    miniMark(ctx, w / 2, h * 0.14, w * 0.13, C.ink, C.ink, e);
    rise(ctx, 'MOTOR!', w / 2, h * 0.41, s, { size: w * 0.32, font: caps, color: C.ink, align: 'center' });
    rise(ctx, 'Aramıza katılmak üç adım.', w / 2, h * 0.475, s, { size: w * 0.062, font: f.body, weight: 500, color: C.ink, align: 'center' });
    ['Formu doldur', 'Tanışalım', 'Sete gel'].forEach((t, i) => {
      const y = h * (0.54 + i * 0.125);
      ctx.fillStyle = C.ink;
      ctx.fillRect(w * 0.08, y, w * 0.84 * step(e, i, 3), h * 0.108);
      rise(ctx, t, w * 0.15, y + h * 0.068, s, { size: w * 0.082, font: f.body, weight: 700, color: C.paper }, i, 3);
    });
  });

  inside(ctx, L.app('ticket'), (w, h) => {
    rise(ctx, 'BAİBÜ SDMT sunar', w * 0.04, h * 0.24, s, { size: h * 0.1, font: f.mono, color: C.dusk });
    rise(ctx, 'KISA FİLM GECESİ', w * 0.04, h * 0.62, s, { size: h * 0.34, font: caps, color: C.ink, max: w * 0.69 });
    rise(ctx, '14 Kasım, 19:30', w * 0.04, h * 0.85, s, { size: h * 0.12, font: f.body, weight: 700, color: C.ink });
    // Perforation, punched one by one
    ctx.fillStyle = C.ink;
    for (let i = 0; i < 11; i++) {
      ctx.beginPath();
      ctx.arc(w * 0.78, h * (0.05 + i * 0.09), h * 0.018 * step(e, i, 11), 0, TAU);
      ctx.fill();
    }
    miniMark(ctx, w * 0.89, h * 0.5, Math.min(w * 0.08, h * 0.3), C.ink, C.ink, e);
  });

  inside(ctx, L.app('front'), (w, h) => {
    perforate(ctx, w, h, e, C.ink);
    miniMark(ctx, w * 0.18, h * 0.105, w * 0.065, C.peri, C.paper, e);
    rise(ctx, 'SDMT', w * 0.28, h * 0.135, s, { size: w * 0.12, font: caps, color: C.paper });
    rise(ctx, 'Kısa Film Günleri', w * 0.11, h * 0.225, s, { size: w * 0.075, font: f.body, weight: 700, color: C.periLight });
    const o = { size: w * 0.2, font: caps, color: C.ink };
    rise(ctx, 'ELİF', w * 0.11, h * 0.47, s, o, 0, 2);
    rise(ctx, 'YILMAZ', w * 0.11, h * 0.62, s, o, 1, 2);
    ctx.fillStyle = C.ink;
    ctx.fillRect(w * 0.055, h - h * 0.2 * e, w * 0.89, h * 0.2 * e);
    rise(ctx, 'YÖNETİM', w * 0.11, h * 0.94, s, { size: w * 0.145, font: caps, color: C.paper });
  }, true);
}

/* ─── Lockup ─────────────────────────────────────────────── */

export function printLockup(ctx: Ctx, L: Layout, s: Show) {
  const { lock, tall } = L;
  ctx.save();
  // The lockup board has the iris at (200, 200); a phone gets the stacked version
  if (tall) {
    ctx.translate(lock.x, lock.y + lock.r * 1.32);
    ctx.scale(lock.k, lock.k);
    ctx.translate(-680, -47);
  } else {
    ctx.translate(lock.x, lock.y);
    ctx.scale(lock.r / LOCKUP_IRIS, lock.r / LOCKUP_IRIS);
    ctx.translate(-200, -200);
  }
  ctx.fillStyle = C.ink;
  ctx.save();
  ctx.beginPath();
  ctx.rect(400, 38, 700, 232);
  ctx.clip();
  letters.forEach((d, i) => {
    const p = step(s.in, i, 6);
    ctx.save();
    ctx.translate(0, (1 - p) * 240);
    ctx.fill(path(d));
    ctx.restore();
  });
  ctx.restore();
  if (!tall) {
    const p = step(s.in, 4, 5);
    ctx.beginPath();
    ctx.rect(420, 280, 790 * p, 46);
    ctx.clip();
    ctx.fill(path(TAGLINE));
  }
  ctx.restore();
}
