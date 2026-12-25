import { BLADES, DISC, GLINTS, LOCKUP_IRIS, MOTOR, MOTOR_WIDTH, PUPIL, RING } from './sdmt-vectors';
import { almond, circle, rect, rotate, roundRect, transform, type Pt, type Shape } from './morph';

/** The palette from guide sheet S-201 */
export const C = {
  ink: '#15162A',
  paper: '#FDFFFC',
  peri: '#92A2D3',
  dusk: '#424362',
  inkSoft: '#1F2038',
  duskDark: '#33344F',
  mist: '#E2EAF7',
  periLight: '#B9C4E6',
  periDark: '#7484BD',
} as const;

/**
 * The whole story is played by the twelve pieces of the badge: the ring, the white disc,
 * seven blades, the pupil and its two glints. They are never swapped out, only reshaped.
 */
export const PIECES = ['ring', 'paper', 'b0', 'b1', 'b2', 'b3', 'b4', 'b5', 'b6', 'pupil', 'g0', 'g1'] as const;
export type Piece = (typeof PIECES)[number];

export type State = {
  shape: Shape;
  fill: string;
  /** Stacking order, taken on as soon as the piece starts moving here */
  z: number;
  /** Turn on the way in, in radians */
  spin?: number;
  /** Circle this point on the way in */
  pivot?: Pt;
  /** Curve of the path in */
  bend?: number;
  /** 0 to 1: how long this piece waits before it moves */
  wait?: number;
};

export type Key = {
  id: string;
  /** Index in COPY, or -1 when the scene speaks for itself */
  copy: number;
  /** Scroll spent getting here, then staying here */
  move: number;
  hold: number;
  ease?: 'snap' | 'linear';
  state: Record<Piece, State>;
};

export type Box = { x: number; y: number; w: number; h: number; angle: number };
export type Layout = ReturnType<typeof layout>;

/** Boxes of the applications scene, on a small board of their own */
const BOARD_WIDE = {
  w: 1128, h: 660,
  browser: [0, 0, 620, 352, 0], post: [650, 0, 250, 312, 0], story: [930, 0, 198, 352, 0],
  ticket: [0, 410, 610, 176, 0], front: [650, 356, 210, 296, -4], back: [886, 366, 210, 296, 5],
} as const;
const BOARD_TALL = {
  w: 1000, h: 1190,
  browser: [0, 0, 1000, 480, 0], post: [0, 512, 352, 440, 0], story: [380, 512, 248, 440, 0],
  ticket: [0, 990, 1000, 190, 0], front: [672, 512, 200, 282, -5], back: [782, 662, 200, 282, 6],
} as const;

/** Everything measured once per size, shared by the pieces and by what is printed on them */
export function layout(W: number, H: number) {
  const tall = W < H * 1.15;
  const cx = tall ? W / 2 : W * 0.68;
  const cy = tall ? H * 0.355 : H * 0.5;
  const aw = tall ? W * 0.88 : W * 0.56;
  const ah = tall ? H * 0.54 : H * 0.82;
  const size = Math.min(aw, ah);
  const unit = Math.min(1.35, Math.max(0.6, tall ? W / 620 : Math.min(W / 1700, H / 740)));

  const irisR = size * 0.5;
  const badgeR = (size * (tall ? 0.46 : 0.5)) / RING;
  const eyeW = Math.min(aw * 0.96, ah * 1.75);
  const eyeH = eyeW * 0.5;

  // Palette: main colours by their share of a page, tints beside them
  const swatch: Record<string, Box> = {};
  const put = (k: string, x: number, y: number, w: number, h: number) => (swatch[k] = { x, y, w, h, angle: 0 });
  const tints = ['inkSoft', 'duskDark', 'periDark', 'periLight', 'mist'];
  if (tall) {
    const t = H * 0.1;
    const k = (H * 0.64 - t) / 65;
    tints.forEach((n, i) => put(n, (W / 5) * i, 0, W / 5, t));
    put('paper', 0, t, W, 15 * k);
    put('dusk', 0, t + 15 * k, W, 20 * k);
    put('peri', 0, t + 35 * k, W, 30 * k);
    put('ink', 0, H * 0.64, W, H * 0.36);
  } else {
    const left = W * 0.35;
    const k = (W - left) / 65;
    const top = H * 0.76;
    put('ink', 0, 0, left, H);
    put('peri', left, 0, 30 * k, top);
    put('dusk', left + 30 * k, 0, 20 * k, top);
    put('paper', left + 50 * k, 0, 15 * k, top);
    tints.forEach((n, i) => put(n, left + ((W - left) / 5) * i, top, (W - left) / 5, H - top));
  }

  const cap = Math.min(aw / MOTOR_WIDTH, ah * 0.52);
  const word = { x: cx - (cap * MOTOR_WIDTH) / 2, y: cy - cap * (tall ? 0.42 : 0.4), w: cap * MOTOR_WIDTH, cap };
  const band = H * (tall ? 0.115 : 0.17);

  const bh = Math.min(ah * 0.58, (aw * 0.9) / 1.7);
  const bw = bh * 1.7;
  const slate = { x: cx - bw / 2, y: cy - bh / 2 + ah * 0.11, w: bw, h: bh, bar: bh * 0.2, open: -0.32 };

  // Film runs across a phone and down a wide screen
  const across = tall ? H * 0.3 : Math.min(W * 0.36, H * 0.86);
  const inner = across * 0.74;
  const along = tall ? inner * 1.25 : inner * 0.72;
  const gap = along * 0.05;
  const length = 8 * (along + gap) + gap;
  const screen = tall ? W : H;
  const film = {
    across, inner, along, gap, length,
    angle: tall ? -0.05 : Math.PI / 2 + 0.1,
    from: length / 2 - screen / 2 - along * 0.35,
    to: -(length / 2 - screen / 2 - along * 0.35),
  };

  const gx = Math.min(12, W * 0.012);
  const sheetW = tall ? W * 0.9 : aw * 1.02;
  const sheetH = tall ? H * 0.52 : H * 0.84;
  const cell = { w: (sheetW - gx * 2) / 3, h: (sheetH - gx * 2) / 3, gap: gx, x: cx - sheetW / 2, y: cy - sheetH / 2 };

  const board = tall ? BOARD_TALL : BOARD_WIDE;
  const k = Math.min((tall ? W * 0.9 : aw * 1.04) / board.w, (tall ? H * 0.57 : H * 0.86) / board.h);
  const app = (n: 'browser' | 'post' | 'story' | 'ticket' | 'front' | 'back'): Box => {
    const [x, y, w, h, a] = board[n];
    return { x: cx + (x - board.w / 2) * k, y: cy + (y - board.h / 2) * k, w: w * k, h: h * k, angle: (a * Math.PI) / 180 };
  };

  const lock = tall
    ? { x: W / 2, y: H * 0.39, r: W * 0.27, k: (W * 0.54) / 510 }
    : (() => {
        const s = Math.min((W * 0.6) / 1167, (H * 0.5) / 340);
        return { x: W / 2 - 413.5 * s, y: H / 2, r: LOCKUP_IRIS * s, k: s };
      })();

  return { W, H, tall, cx, cy, aw, ah, unit, irisR, badgeR, eyeW, eyeH, swatch, word, band, slate, film, cell, k, app, lock };
}

const none = (x: number, y: number) => circle(x, y, 0, 8);

/** A torn paper edge along the bottom of a full-width band */
function torn(W: number, y: number, depth: number): Shape {
  const pts: Pt[] = [[-40, -40], [W + 40, -40]];
  const n = 26;
  for (let i = n; i >= 0; i--) {
    const wobble = Math.sin(i * 1.9) * 0.5 + Math.sin(i * 4.7 + 1) * 0.32 + Math.sin(i * 0.8 + 2) * 0.4;
    pts.push([-40 + ((W + 80) / n) * i, y + wobble * depth]);
  }
  return [pts];
}

/** Badge pieces at a given place and size */
function mark(x: number, y: number, r: number, colours: { blade: string; pupil: string; glint: string }) {
  const s = {} as Record<Piece, State>;
  BLADES.forEach((b, i) => (s[`b${i}` as Piece] = { shape: transform([b], x, y, r), fill: colours.blade, z: 3 }));
  s.pupil = { shape: circle(x, y, r * PUPIL), fill: colours.pupil, z: 4 };
  GLINTS.forEach(([gx, gy, gr], i) => (s[`g${i}` as Piece] = { shape: circle(x + gx * r, y + gy * r, r * gr), fill: colours.glint, z: 5 }));
  return s;
}

const blades = (fn: (i: number) => State) =>
  Object.fromEntries(BLADES.map((_, i) => [`b${i}`, fn(i)])) as Record<'b0' | 'b1' | 'b2' | 'b3' | 'b4' | 'b5' | 'b6', State>;

/** Left to right order of the blades once they have been swatches, so letters, stripes and frames never cross over */
const SLOT = [5, 6, 3, 2, 1, 0, 4];

export function keys(L: Layout): Key[] {
  const { W, H, cx, cy, irisR, badgeR } = L;
  const at: Pt = [cx, cy];
  const far = Math.hypot(W, H) * 1.3;
  const cover = Math.hypot(W, H) * 1.02;
  const full = () => rect(-40, -40, W + 80, H + 80);
  const box = (b: Box) => rotate(rect(b.x, b.y, b.w, b.h), b.x + b.w / 2, b.y + b.h / 2, b.angle);
  const waiting = blades((i) => ({ shape: transform([BLADES[i]], cx, cy, far, -1.5), fill: C.peri, z: 3 }));

  /* 1. A lamp in the dark */
  const lampR = Math.min(W, H) * 0.028;
  const lamp: Key = {
    id: 'lamp', copy: 0, move: 0, hold: 0.45,
    state: {
      ...waiting,
      ring: { shape: none(cx, cy), fill: C.peri, z: 1 },
      paper: { shape: circle(cx, cy, lampR), fill: C.paper, z: 2 },
      pupil: { shape: none(cx, cy), fill: C.dusk, z: 4 },
      g0: { shape: none(cx, cy), fill: C.paper, z: 5 },
      g1: { shape: none(cx, cy), fill: C.paper, z: 5 },
    },
  };

  /* 2. It opens into an eye, which looks around */
  const eye = (look: number): Record<Piece, State> => {
    const r = (L.eyeH * 0.43) / PUPIL;
    const x = cx + look * L.eyeW * 0.13;
    const m = mark(x, cy, r, { blade: C.peri, pupil: C.dusk, glint: C.paper });
    return {
      ...waiting,
      ring: lamp.state.ring,
      paper: { shape: almond(cx, cy, L.eyeW, L.eyeH), fill: C.paper, z: 2 },
      pupil: { ...m.pupil, wait: look < 0 ? 0.5 : 0 },
      g0: { ...m.g0, wait: look < 0 ? 0.8 : 0 },
      g1: { ...m.g1, wait: look < 0 ? 0.8 : 0 },
    };
  };

  /* 3. The aperture closes around it as the light fills the screen */
  const iris = mark(cx, cy, irisR, { blade: C.peri, pupil: C.dusk, glint: C.paper });
  BLADES.forEach((_, i) => Object.assign(iris[`b${i}` as Piece], { spin: 1.5, pivot: at }));
  iris.ring = { shape: circle(cx, cy, cover), fill: C.peri, z: 1 };
  iris.paper = { shape: circle(cx, cy, cover), fill: C.paper, z: 2 };

  /* 4. The light pulls back into the badge */
  const badge = mark(cx, cy, badgeR, { blade: C.peri, pupil: C.dusk, glint: C.paper });
  badge.ring = { shape: circle(cx, cy, badgeR * RING), fill: C.peri, z: 1 };
  badge.paper = { shape: circle(cx, cy, badgeR * DISC), fill: C.paper, z: 2 };
  BLADES.forEach((_, i) => Object.assign(badge[`b${i}` as Piece], { pivot: at }));

  /* 5. The badge comes apart into the palette */
  const names = ['periLight', 'mist', 'periDark', 'duskDark', 'inkSoft', 'ink', 'peri'] as const;
  const s = L.swatch;
  const palette: Record<Piece, State> = {
    ring: { shape: box(s.peri), fill: C.peri, z: 1, wait: 0.2 },
    paper: { shape: box(s.paper), fill: C.paper, z: 2, wait: 0.4 },
    pupil: { shape: box(s.dusk), fill: C.dusk, z: 4, wait: 0.6 },
    ...blades((i) => ({ shape: box(s[names[i]]), fill: C[names[i]], z: names[i] === 'peri' ? 1.5 : 3, wait: i / 7, spin: i === 5 || i === 6 ? 0 : 0.6 })),
    g0: { shape: none(s.dusk.x + s.dusk.w / 2, s.dusk.y + s.dusk.h / 2), fill: C.dusk, z: 5 },
    g1: { shape: none(s.dusk.x + s.dusk.w / 2, s.dusk.y + s.dusk.h / 2), fill: C.dusk, z: 5 },
  };

  /* 6. Blades become letters, dusk tears across the top, two stickers land */
  const { word } = L;
  const u = L.unit;
  const pill = (x: number, y: number, w: number, a: number) => rotate(roundRect(x - w / 2, y - 21 * u, w, 42 * u, 21 * u), x, y, a);
  const type: Record<Piece, State> = {
    ring: { shape: full(), fill: C.peri, z: 0 },
    pupil: { shape: torn(W, L.band, H * 0.016), fill: C.dusk, z: 1, wait: 0.3 },
    ...blades((i) => ({ shape: transform(MOTOR[SLOT[i]], word.x, word.y, word.cap), fill: C.ink, z: i === 6 ? 2 : 3, wait: SLOT[i] / 7, bend: i % 2 ? 0.08 : -0.08 })),
    paper: { shape: pill(word.x + word.w * 0.9, word.y - 48 * u, 96 * u, 0.12), fill: C.paper, z: 4, wait: 0.8 },
    g0: { shape: pill(word.x + word.w * 0.1, word.y - 46 * u, 112 * u, -0.14), fill: C.ink, z: 4, wait: 0.9 },
    g1: { shape: circle(cx, word.y + word.cap + 50 * u, 6 * u), fill: C.ink, z: 5, wait: 0.9 },
  };

  /* 7. Letters fold into the stripes of a clapperboard, which snaps shut */
  const { slate } = L;
  const hinge: Pt = [slate.x, slate.y];
  const stripes = (angle: number) =>
    blades((i) => {
      const w = slate.w / 14;
      const x = slate.x + (SLOT[i] + 0.3) * (slate.w / 7);
      const lean = slate.bar * 0.62;
      const y1 = slate.y;
      const y0 = slate.y - slate.bar;
      return {
        shape: rotate([[[x + lean / 2, y0], [x + lean / 2 + w, y0], [x - lean / 2 + w, y1], [x - lean / 2, y1]]], ...hinge, angle),
        fill: C.ink, z: 4, wait: SLOT[i] / 9,
      };
    });
  const clap = (angle: number): Record<Piece, State> => ({
    ring: { shape: full(), fill: C.peri, z: 0 },
    pupil: { shape: full(), fill: C.dusk, z: 1 },
    paper: { shape: rect(slate.x, slate.y, slate.w, slate.h), fill: C.paper, z: 2, wait: 0.2 },
    ...stripes(angle),
    g0: { shape: rotate(rect(slate.x, slate.y - slate.bar, slate.w, slate.bar), ...hinge, angle), fill: C.paper, z: 3, wait: 0.2 },
    g1: { shape: none(slate.x, slate.y), fill: C.ink, z: 5 },
  });
  const shut = clap(0);
  for (const k of ['g0', 'b0', 'b1', 'b2', 'b3', 'b4', 'b5', 'b6'] as const) Object.assign(shut[k], { spin: -slate.open, pivot: hinge, wait: 0 });
  shut.paper.wait = 0;

  /* 8. Stripes widen into frames of film, which runs through the gate */
  const { film } = L;
  const strip = (offset: number): Record<Piece, State> => {
    const place = (x: number, y: number, w: number, h: number) => transform(rect(x + offset, y, w, h), cx, cy, 1, film.angle);
    const frame = (i: number) => place(-film.length / 2 + film.gap + i * (film.along + film.gap), -film.inner / 2, film.along, film.inner);
    return {
      ring: { shape: full(), fill: C.peri, z: 0 },
      pupil: { shape: full(), fill: C.dusk, z: 1 },
      paper: { shape: place(-film.length / 2, -film.across / 2, film.length, film.across), fill: C.paper, z: 2 },
      ...blades((i) => ({ shape: frame(SLOT[i]), fill: SLOT[i] % 2 ? C.peri : C.dusk, z: 4, wait: SLOT[i] / 10 })),
      g0: { shape: frame(7), fill: C.peri, z: 3 },
      g1: { shape: none(cx, cy), fill: C.peri, z: 5 },
    };
  };

  /* 9. The film is cut into a contact sheet, the dusk background included */
  const { cell } = L;
  const at9 = (n: number): Box => ({ x: cell.x + (n % 3) * (cell.w + cell.gap), y: cell.y + Math.floor(n / 3) * (cell.h + cell.gap), w: cell.w, h: cell.h, angle: 0 });
  const shade = (n: number) => [C.ink, C.dusk, C.paper][((n % 3) + Math.floor(n / 3)) % 3];
  const seats = [0, 1, 3, 4, 5, 7, 6];
  const sheet: Record<Piece, State> = {
    ring: { shape: full(), fill: C.peri, z: 0 },
    pupil: { shape: box(at9(8)), fill: shade(8), z: 1 },
    paper: { shape: box(at9(2)), fill: shade(2), z: 2 },
    ...blades((i) => ({ shape: box(at9(seats[SLOT[i]])), fill: shade(seats[SLOT[i]]), z: 4, wait: SLOT[i] / 8 })),
    g0: { shape: rotate(rect(at9(2).x + cell.w * 0.36, cell.y - 13 * u, cell.w * 0.3, 26 * u), at9(2).x + cell.w / 2, cell.y, -0.08), fill: C.periLight, z: 5 },
    g1: { shape: none(cx, cy), fill: C.peri, z: 5 },
  };

  /* 10. Frames become the things people touch */
  const [browser, post, story, ticket, front, back] = (['browser', 'post', 'story', 'ticket', 'front', 'back'] as const).map(L.app);
  const part = (b: Box, x: number, y: number, w: number, h: number) =>
    rotate(rect(b.x + b.w * x, b.y + b.h * y, b.w * w, b.h * h), b.x + b.w / 2, b.y + b.h / 2, b.angle);
  const hex = (x: number, y: number, r: number): Shape => [[[x - r, y], [x - r * 0.62, y - r * 0.52], [x + r * 0.62, y - r * 0.52], [x + r, y], [x + r * 0.62, y + r * 0.52], [x - r * 0.62, y + r * 0.52]]];
  const apps: Record<Piece, State> = {
    ring: { shape: box(back), fill: C.peri, z: 0 },
    b0: { shape: box(browser), fill: C.dusk, z: 1, wait: 0 },
    b1: { shape: part(browser, 0, 0, 1, 0.09), fill: C.inkSoft, z: 2, wait: 0.2 },
    b2: { shape: part(ticket, 0.78, 0, 0.22, 1), fill: C.peri, z: 2, wait: 0.5 },
    b3: { shape: box(front), fill: C.paper, z: 2.2, wait: 0.3 },
    b4: { shape: box(story), fill: C.peri, z: 1, wait: 0.4 },
    b5: { shape: part(front, 0, 0, 1, 0.27), fill: C.dusk, z: 2.4, wait: 0.5 },
    b6: { shape: part(ticket, 0, 0, 0.78, 1), fill: C.paper, z: 1, wait: 0.6 },
    paper: { shape: box(post), fill: C.inkSoft, z: 1, wait: 0.3 },
    pupil: { shape: part(post, 0.06, 0.26, 0.88, 0.5), fill: C.dusk, z: 3, wait: 0.4 },
    g0: { shape: hex(post.x + post.w * 0.82, post.y + post.h * 0.3, post.w * 0.13), fill: C.peri, z: 5, wait: 0.7 },
    g1: { shape: part(post, 0.1, 0.23, 0.16, 0.15), fill: C.paper, z: 5, wait: 0.7 },
  };

  /* 11. And back into the mark */
  const end = mark(L.lock.x, L.lock.y, L.lock.r, { blade: C.ink, pupil: C.ink, glint: C.peri });
  BLADES.forEach((_, i) => Object.assign(end[`b${i}` as Piece], { wait: i / 7, spin: Math.PI * 0.6 }));
  end.ring = { shape: full(), fill: C.peri, z: 0 };
  end.paper = { shape: none(L.lock.x, L.lock.y), fill: C.peri, z: 1 };

  return [
    lamp,
    { id: 'eye', copy: 1, move: 1, hold: 0.15, state: eye(-1) },
    { id: 'eye', copy: 1, move: 0.35, hold: 0.2, state: eye(1) },
    { id: 'iris', copy: 2, move: 1.1, hold: 0.5, state: iris },
    { id: 'badge', copy: 3, move: 1, hold: 0.9, state: badge },
    { id: 'colour', copy: 4, move: 1.2, hold: 0.8, state: palette },
    { id: 'type', copy: 5, move: 1.2, hold: 0.8, state: type },
    { id: 'slate', copy: 6, move: 1.2, hold: 0.25, state: clap(slate.open) },
    { id: 'slate', copy: 6, move: 0.22, hold: 0.45, ease: 'snap', state: shut },
    { id: 'film', copy: 6, move: 1.1, hold: 0, state: strip(film.from) },
    { id: 'film', copy: 6, move: 1.3, hold: 0, ease: 'linear', state: strip(film.to) },
    { id: 'teams', copy: 7, move: 1.2, hold: 0.9, state: sheet },
    { id: 'apps', copy: 8, move: 1.2, hold: 1, state: apps },
    { id: 'lockup', copy: -1, move: 1.3, hold: 0.7, state: end },
  ];
}
