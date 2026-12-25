import { circle, rect, roundRect, transform, type Pt, type Shape } from '../brand-story/morph';
import { FACES, MEKAN, MEKAN_WIDTH, MODULE } from './archovia-vectors';

/** The nine colours from guide sheet A-201 */
export const C = {
  ink: '#0E0D0C',
  ink2: '#171513',
  ink3: '#282522',
  paper: '#EFEBE4',
  paper2: '#E2DDD3',
  concrete: '#928C83',
  concreteDark: '#5F5A53',
  brand: '#6E1A27',
  rose: '#D4878D',
} as const;

/**
 * The whole story is played by the eleven faces of the mark, a plate, a spare piece and the ground behind them.
 * They are never swapped out, only reshaped. Faces 0 to 3 are the arch, 4 and 5 the gable, 6 to 10 the return.
 */
export const PIECES = ['ground', 'plate', 'spare', 'f0', 'f1', 'f2', 'f3', 'f4', 'f5', 'f6', 'f7', 'f8', 'f9', 'f10'] as const;
export type Piece = (typeof PIECES)[number];
export type Face = Exclude<Piece, 'ground' | 'plate' | 'spare'>;

export type State = {
  shape: Shape;
  fill: string;
  /** Stacking order, taken on as soon as the piece starts moving here. Construction grids are drawn under everything from 1 up. */
  z: number;
  /** Turn on the way in, in radians */
  spin?: number;
  /** Curve of the path in */
  bend?: number;
  /** 0 to 1: how long this piece waits before it moves */
  wait?: number;
  /** Touches a neighbour of the same colour, so its edge is painted over to hide the seam */
  seal?: boolean;
};
export type Scene = Record<Piece, State>;

export type Key = {
  id: string;
  /** Index in COPY, or -1 when the scene speaks for itself */
  copy: number;
  /** Scroll spent getting here, then staying here */
  move: number;
  hold: number;
  state: Scene;
};

export type Box = { x: number; y: number; w: number; h: number };

/** Boxes of the applications scene, on a small board of their own */
const BOARD_WIDE = {
  w: 1040, h: 680,
  browser: [0, 0, 736, 372], back: [756, 0, 284, 176], front: [756, 196, 284, 176],
  post: [0, 392, 288, 288], letter: [308, 392, 204, 288], story: [532, 392, 162, 288], plaque: [714, 392, 326, 288],
} as const;
const BOARD_TALL = {
  w: 1000, h: 1174,
  browser: [0, 0, 1000, 500], back: [0, 522, 489, 300], front: [511, 522, 489, 300],
  post: [0, 844, 330, 330], letter: [352, 844, 233, 330], story: [607, 844, 186, 330], plaque: [815, 844, 185, 330],
} as const;
export type App = 'browser' | 'back' | 'front' | 'post' | 'letter' | 'story' | 'plaque';

/** Everything measured once per size, shared by the pieces and by what is printed on them */
export function layout(W: number, H: number) {
  // Keep in step with the container query in archovia-story.css
  const tall = W < H * 1.15;
  const cx = tall ? W / 2 : W * 0.69;
  const cy = tall ? H * 0.345 : H * 0.5;
  const aw = tall ? W * 0.88 : W * 0.54;
  const ah = tall ? H * 0.54 : H * 0.82;
  const unit = Math.min(1.35, Math.max(0.6, tall ? W / 620 : Math.min(W / 1700, H / 740)));

  // The opening line, and its ends when it has grown to full length
  const line = { x: cx - aw / 2, w: aw, y: cy, h: Math.max(3, 5 * unit) };

  // House: 10 units to the eaves are 6.40 m. Portrait screens get a taller, narrower one.
  const hs = tall ? { left: -15, right: 17.5, wing: 15.5, eave: 15 } : { left: -17.5, right: 26, wing: 23, eave: 10 };
  const ridge = hs.eave + 5.64;
  const hk = Math.min(aw / (hs.right - hs.left), (ah * 0.86) / (ridge + 1));
  const house = { ...hs, ridge, k: hk, x: cx - ((hs.right + hs.left) / 2) * hk, y: cy + (ridge / 2) * hk };

  // Isometric tower: M across and U down are one step along either floor axis, a unit of height is 2U
  const au = Math.min(ah / 27.5, aw / 25);
  const axon = { u: au, m: au * MODULE, x: cx - au * 1.5, y: cy + au * 2.7 };

  const mh = Math.min(ah * (tall ? 0.8 : 0.86), aw * 1.25);
  const mu = mh / 16;
  const mark = { u: mu, m: mu * MODULE, x: cx - (tall ? 2.45 : 2) * mu * MODULE, y: cy - mh / 2 + (tall ? mu * 0.6 : mu * 0.3), h: mh };

  // Palette: ink on the left, the main colours beside it, the greys below
  const swatch = {} as Record<'ink' | 'paper' | 'brand' | 'rose' | 'ink2' | 'ink3' | 'paper2' | 'concrete' | 'concreteDark', Box>;
  const tints = ['ink2', 'ink3', 'concreteDark', 'concrete', 'paper2'] as const;
  if (tall) {
    const t = H * 0.11;
    const rest = H * 0.63 - t;
    tints.forEach((n, i) => (swatch[n] = { x: (W / 5) * i, y: 0, w: W / 5, h: t }));
    swatch.rose = { x: 0, y: t, w: W, h: rest * 0.2 };
    swatch.brand = { x: 0, y: t + rest * 0.2, w: W, h: rest * 0.3 };
    swatch.paper = { x: 0, y: t + rest * 0.5, w: W, h: rest * 0.5 };
    swatch.ink = { x: 0, y: H * 0.63, w: W, h: H * 0.37 };
  } else {
    const left = W * 0.38;
    const top = H * 0.76;
    const r = W - left;
    swatch.ink = { x: 0, y: 0, w: left, h: H };
    swatch.paper = { x: left, y: 0, w: r * 0.5, h: top };
    swatch.brand = { x: left + r * 0.5, y: 0, w: r * 0.29, h: top };
    swatch.rose = { x: left + r * 0.79, y: 0, w: r * 0.21, h: top };
    tints.forEach((n, i) => (swatch[n] = { x: left + (r / 5) * i, y: top, w: r / 5, h: H - top }));
  }

  const cap = Math.min(aw / MEKAN_WIDTH, ah * 0.46);
  const word = { x: cx - (cap * MEKAN_WIDTH) / 2, y: cy - cap * (tall ? 0.34 : 0.32), w: cap * MEKAN_WIDTH, cap };
  const band = H * (tall ? 0.13 : 0.17);

  // Floor plan, in the units of the drawing on the client's website
  const pk = Math.min(aw / 850, ah / 590);
  const plan = { k: pk, x: cx - 390 * pk, y: cy - 240 * pk };

  // Ten sheets and a title block two wide
  const gx = Math.max(5, Math.min(12, W * 0.01));
  const sw = tall ? W * 0.9 : aw * 1.02;
  const sh = tall ? H * 0.56 : H * 0.84;
  const cw = (sw - gx * 2) / 3;
  const ch = (sh - gx * 3) / 4;
  const sheet = (n: number): Box => ({ x: cx - sw / 2 + (n % 3) * (cw + gx), y: cy - sh / 2 + Math.floor(n / 3) * (ch + gx), w: n === 10 ? cw * 2 + gx : cw, h: ch });

  const board = tall ? BOARD_TALL : BOARD_WIDE;
  const k = Math.min((tall ? W * 0.9 : aw * 1.04) / board.w, (tall ? H * 0.57 : H * 0.86) / board.h);
  const app = (n: App): Box => {
    const [x, y, w, h] = board[n];
    return { x: cx + (x - board.w / 2) * k, y: cy + (y - board.h / 2) * k, w: w * k, h: h * k };
  };

  // Closing lockup: horizontal on wide screens, stacked on tall ones. Proportions from the logo files.
  const lock = tall
    ? (() => {
        const s = Math.min((W * 0.62) / 627, (H * 0.4) / 585);
        return { s, x: W / 2 - 313.5 * s, y: H * 0.38 - 292 * s, mark: 215.4, text: [0, 581.67, 0.09739] };
      })()
    : (() => {
        const s = Math.min((W * 0.6) / 1686, (H * 0.44) / 443);
        return { s, x: W / 2 - 843 * s, y: H * 0.44 - 221 * s, mark: 0, text: [362.23, 308.49, 0.249] };
      })();

  return { W, H, tall, cx, cy, aw, ah, unit, line, house, axon, mark, swatch, word, band, plan, sheet, k, app, lock };
}
export type Layout = ReturnType<typeof layout>;

const none = (x: number, y: number) => circle(x, y, 0, 8);
export const FACE = PIECES.slice(3) as Face[];
const faces = (fn: (i: number) => State) => Object.fromEntries(FACE.map((f, i) => [f, fn(i)])) as Record<Face, State>;

/** Three storeys: floor area on the isometric grid, and how high each stands. */
export const FLOORS = [
  { x: [0, 4.2], y: [0, 4.2] },
  { x: [0, 3.5], y: [0.5, 4.5] },
  { x: [0.9, 4.4], y: [0.3, 3.5] },
] as { x: [number, number]; y: [number, number] }[];
export const STOREY = 1.4;
/** Space between storeys once they have come apart */
export const LIFT = 1.75;
export const iso = (L: Layout, x: number, y: number, z: number): Pt => [L.axon.x + (x - y) * L.axon.m, L.axon.y + (x + y) * L.axon.u - z * 2 * L.axon.u];

/** Wall lines of the ground floor, with their thickness. Gaps are windows and doors. */
const WALLS: { t: number; run: Pt[] }[] = [
  { t: 11, run: [[80, 200], [80, 80], [160, 80]] },
  { t: 11, run: [[320, 80], [520, 80]] },
  { t: 11, run: [[640, 80], [720, 80], [720, 140]] },
  { t: 7, run: [[440, 85], [440, 190]] },
  { t: 7, run: [[440, 240], [440, 260], [620, 260]] },
  { t: 7, run: [[670, 260], [715, 260]] },
  { t: 11, run: [[300, 440], [80, 440], [80, 320]] },
  { t: 7, run: [[440, 350], [440, 435]] },
  { t: 11, run: [[620, 440], [360, 440]] },
  { t: 7, run: [[580, 263], [580, 435]] },
  { t: 11, run: [[720, 220], [720, 440], [690, 440]] },
];

/** A right-angled wall as one outline */
function wall({ t, run }: { t: number; run: Pt[] }): Shape {
  const h = t / 2;
  const left: Pt[] = [];
  const right: Pt[] = [];
  const dir = (a: Pt, b: Pt): Pt => [Math.sign(b[0] - a[0]), Math.sign(b[1] - a[1])];
  run.forEach(([x, y], i) => {
    const a = dir(run[Math.max(0, i - 1)], run[Math.max(1, i)]);
    const b = dir(run[Math.min(run.length - 2, i)], run[Math.min(run.length - 1, i + 1)]);
    const corner = i > 0 && i < run.length - 1;
    // Normals of both legs add up to the mitre at a corner; at an end they are the same leg
    const nx = corner ? -a[1] - b[1] : -b[1];
    const ny = corner ? a[0] + b[0] : b[0];
    left.push([x + nx * h, y + ny * h]);
    right.push([x - nx * h, y - ny * h]);
  });
  return [[...left, ...right.reverse()]];
}

/** Sheets of the guide by colour: the shade moves on by one in each row */
export const sheetTone = (n: number) => (n === 10 ? C.ink : [C.ink, C.paper, C.brand][((n % 3) + Math.floor(n / 3)) % 3]);

export function keys(L: Layout): Key[] {
  const { W, H, cx, cy } = L;
  const full = (): Shape => rect(-40, -40, W + 80, H + 80);
  const box = (b: Box): Shape => rect(b.x, b.y, b.w, b.h);
  const ground = (fill: string): State => ({ shape: full(), fill, z: -1 });
  /** The oxblood page curtain, waiting past the edge of the screen */
  const above: Shape = rect(-40, -44, W + 80, 2);
  const below: Shape = rect(-40, H + 42, W + 80, 2);

  /* 1. A stroke on the drawing board, then its full length */
  const stroke = (from: number, to: number): Scene => {
    const { line } = L;
    const w = ((to - from) * line.w) / 11;
    return {
      ground: ground(C.ink),
      plate: { shape: none(cx, cy), fill: C.paper2, z: 1 },
      spare: { shape: none(cx, cy), fill: C.paper, z: 1 },
      ...faces((i) => ({ shape: rect(line.x + line.w * from + w * i, line.y - line.h / 2, w, line.h), fill: C.paper, z: 2, seal: true })),
    };
  };

  /* 2. The line breaks up into a house, seen from the front */
  const { house } = L;
  const hx = (x: number) => house.x + x * house.k;
  const hy = (y: number) => house.y - y * house.k;
  const hr = (x0: number, y0: number, x1: number, y1: number): Shape => rect(hx(x0), hy(y1), (x1 - x0) * house.k, (y1 - y0) * house.k);
  const poly = (...pts: Pt[]): Shape => [pts.map(([x, y]): Pt => [hx(x), hy(y)])];
  const { eave, ridge, wing } = house;
  const slope = 0.564;
  const over = 1.4;
  const thick = 1.5;
  const roof = (side: 1 | -1) =>
    poly([0, ridge], [side * (10 + over), eave - over * slope], [side * (10 + over), eave - over * slope + thick], [0, ridge + thick]);
  const glass = eave > 12 ? [eave - 7.4, eave - 2] : [eave - 4.6, eave - 1.4];
  const elevation: Scene = {
    ground: ground(C.paper),
    plate: { shape: poly([-10, 0], [-10, eave], [0, ridge], [10, eave], [10, 0]), fill: C.ink, z: 1 },
    spare: { shape: transform([[[0, -1], [0.87, -0.5], [0.87, 0.5], [0, 1], [-0.87, 0.5], [-0.87, -0.5]]], hx(0), hy(eave + 1.8), house.k * 1.35), fill: C.paper, z: 3, wait: 0.9 },
    f0: { shape: hr(house.left, -0.45, -4, 0), fill: C.ink, z: 4 },
    f1: { shape: roof(-1), fill: C.brand, z: 5, wait: 0.2, seal: true },
    f2: { shape: roof(1), fill: C.brand, z: 5, wait: 0.2, seal: true },
    f3: { shape: hr(-7.6, glass[0], -3.4, glass[1]), fill: C.paper, z: 3, wait: 0.7 },
    f4: { shape: hr(3.4, glass[0], 7.6, glass[1]), fill: C.paper, z: 3, wait: 0.8 },
    f5: { shape: hr(-1.9, 0, 1.9, 4.6), fill: C.paper, z: 3, wait: 0.6 },
    f6: { shape: hr(-1.9, 0, 0.6, 4.6), fill: C.brand, z: 3.5, wait: 0.9 },
    f7: { shape: hr(10, 0, wing, 4.6), fill: C.concrete, z: 1.5, wait: 0.3 },
    f8: { shape: hr(10, 4.6, wing + 1.2, 5.3), fill: C.ink, z: 2, wait: 0.5 },
    f9: { shape: hr(11.4, 0.9, wing - 1.4, 3.6), fill: C.paper, z: 3, wait: 0.8 },
    f10: { shape: hr(-4, -0.45, house.right, 0), fill: C.ink, z: 4 },
  };

  /* 3. The front swells into an oxblood ground, and the house stacks up in isometric. Then its storeys lift apart. */
  const tower = (gap: number): Scene => {
    const p = (x: number, y: number, z: number) => iso(L, x, y, z);
    const at = (n: number) => n * (STOREY + gap);
    const top = (n: number): Shape => {
      const { x, y } = FLOORS[n];
      const z = at(n) + STOREY;
      return [[p(x[0], y[0], z), p(x[1], y[0], z), p(x[1], y[1], z), p(x[0], y[1], z)]];
    };
    /** Part of a wall: `a` to `b` along it and `lo` to `hi` up it, all 0 to 1 */
    const left = (n: number, a = 0, b = 1, lo = 0, hi = 1): Shape => {
      const { x, y } = FLOORS[n];
      const q = (t: number, v: number) => p(x[0] + (x[1] - x[0]) * t, y[1], at(n) + STOREY * v);
      return [[q(a, hi), q(b, hi), q(b, lo), q(a, lo)]];
    };
    const right = (n: number, a = 0, b = 1, lo = 0, hi = 1): Shape => {
      const { x, y } = FLOORS[n];
      const q = (t: number, v: number) => p(x[1], y[1] + (y[0] - y[1]) * t, at(n) + STOREY * v);
      return [[q(a, hi), q(b, hi), q(b, lo), q(a, lo)]];
    };
    return {
      ground: ground(C.paper),
      plate: { shape: full(), fill: C.brand, z: 0 },
      spare: { shape: [[p(-0.8, -0.8, 0), p(5.2, -0.8, 0), p(5.2, 5.2, 0), p(-0.8, 5.2, 0)]], fill: C.ink, z: 1, wait: 0.2 },
      f6: { shape: left(0), fill: C.concrete, z: 2, wait: 0.2 },
      f8: { shape: right(0), fill: C.ink3, z: 2, wait: 0.2 },
      f7: { shape: top(0), fill: C.paper, z: 2, wait: 0.2 },
      f9: { shape: left(0, 0.56, 0.78, 0, 0.72), fill: C.ink, z: 2.5, wait: 0.7 },
      f10: { shape: right(0, 0.16, 0.84, 0.28, 0.74), fill: C.rose, z: 2.5, wait: 0.7 },
      f4: { shape: left(1), fill: C.concrete, z: 3, wait: 0.4 },
      f5: { shape: right(1), fill: C.ink3, z: 3, wait: 0.4 },
      f3: { shape: top(1), fill: C.paper, z: 3, wait: 0.4 },
      f0: { shape: left(2), fill: C.concrete, z: 4, wait: 0.6 },
      f2: { shape: right(2), fill: C.ink3, z: 4, wait: 0.6 },
      f1: { shape: top(2), fill: C.paper, z: 4, wait: 0.6 },
    };
  };
  const apart = tower(LIFT);
  for (const p of PIECES) apart[p].wait = 0;

  /* 4. Flattened, the storeys are the mark */
  const place = (i: number, x: number, y: number, m: number, u: number): Shape => [FACES[i].map(([a, b]): Pt => [x + a * m, y + b * u])];
  const { mark } = L;
  const logo: Scene = {
    ground: ground(C.paper),
    plate: { shape: above, fill: C.brand, z: 0 },
    spare: { shape: none(cx, cy), fill: C.ink, z: 1 },
    ...faces((i) => ({ shape: place(i, mark.x, mark.y, mark.m, mark.u), fill: C.ink, z: 2, wait: i / 14, seal: true })),
  };

  /* 5. The mark comes apart into the palette. Some colours take more than one face. */
  const s = L.swatch;
  /** Part `i` of `n` of a swatch, cut across its longer side */
  const cut = (b: Box, i: number, n: number): Shape =>
    L.tall ? rect(b.x + (b.w / n) * i, b.y, b.w / n, b.h) : rect(b.x, b.y + (b.h / n) * i, b.w, b.h / n);
  const palette: Scene = {
    ground: ground(C.ink),
    plate: { shape: above, fill: C.ink, z: 0 },
    spare: { shape: none(cx, cy), fill: C.ink, z: 1 },
    f0: { shape: cut(s.paper, 0, 3), fill: C.paper, z: 2, seal: true },
    f1: { shape: cut(s.brand, 0, 2), fill: C.brand, z: 3, seal: true, wait: 0.2 },
    f2: { shape: cut(s.rose, 0, 1), fill: C.rose, z: 4, wait: 0.4 },
    f3: { shape: cut(s.brand, 1, 2), fill: C.brand, z: 3, seal: true, wait: 0.3 },
    f4: { shape: cut(s.paper, 1, 3), fill: C.paper, z: 2, seal: true, wait: 0.1 },
    f5: { shape: box(s.concrete), fill: C.concrete, z: 5, wait: 0.8 },
    f6: { shape: cut(s.paper, 2, 3), fill: C.paper, z: 2, seal: true, wait: 0.2 },
    f7: { shape: box(s.ink3), fill: C.ink3, z: 5, wait: 0.6 },
    f8: { shape: box(s.paper2), fill: C.paper2, z: 5, wait: 0.9 },
    f9: { shape: box(s.ink2), fill: C.ink2, z: 5, wait: 0.5 },
    f10: { shape: box(s.concreteDark), fill: C.concreteDark, z: 5, wait: 0.7 },
  };

  /* 6. Six faces become a word, three an asterisk and two the dimension string under it */
  const { word, unit: u } = L;
  const letter = (i: number): Shape => transform(MEKAN[i], word.x, word.y, word.cap);
  const starX = word.x + word.w - 26 * u;
  const starY = word.y - Math.max(word.cap * 0.2, 36 * u);
  const arm = (a: number): Shape => transform(rect(-1, -0.11, 2, 0.22), starX, starY, 26 * u, a);
  const dimY = word.y + word.cap + 52 * u;
  const thin = Math.max(1.5, 2 * u);
  const label = 52 * u;
  const type: Scene = {
    ground: ground(C.paper),
    plate: { shape: rect(-40, -40, W + 80, L.band + 40), fill: C.ink, z: 1, wait: 0.2 },
    spare: { shape: none(cx, cy), fill: C.ink, z: 1 },
    f9: { shape: letter(0), fill: C.ink, z: 3 },
    f0: { shape: letter(1), fill: C.ink, z: 3, wait: 0.15 },
    f4: { shape: letter(2), fill: C.ink, z: 3, wait: 0.3 },
    f7: { shape: letter(3), fill: C.ink, z: 3, wait: 0.45 },
    f5: { shape: letter(4), fill: C.ink, z: 3, wait: 0.7 },
    f8: { shape: letter(5), fill: C.ink, z: 3, wait: 0.6 },
    f1: { shape: arm(Math.PI / 2), fill: C.brand, z: 4, wait: 0.7, spin: Math.PI },
    f2: { shape: arm(Math.PI / 6), fill: C.brand, z: 4, wait: 0.7, spin: Math.PI },
    f3: { shape: arm(-Math.PI / 6), fill: C.brand, z: 4, wait: 0.7, spin: Math.PI },
    f6: { shape: rect(word.x, dimY - thin / 2, word.w / 2 - label, thin), fill: C.ink, z: 2, wait: 0.8 },
    f10: { shape: rect(cx + label, dimY - thin / 2, word.w / 2 - label, thin), fill: C.ink, z: 2, wait: 0.8 },
  };

  /* 7. The eleven faces are also the eleven walls of the plan */
  const { plan } = L;
  const wallOf = [1, 2, 3, 0, 4, 5, 6, 7, 10, 8, 9];
  const floor: Scene = {
    // Late, so the dark letters have lightened before the dark ground reaches them
    ground: { ...ground(C.ink), wait: 0.8 },
    plate: { shape: above, fill: C.ink, z: 0 },
    spare: { shape: none(cx, cy), fill: C.paper, z: 1 },
    ...faces((i) => ({ shape: transform(wall(WALLS[wallOf[i]]), plan.x, plan.y, plan.k), fill: C.paper, z: 2, wait: wallOf[i] / 11 })),
  };

  /* 8. Walls widen into sheets: ten numbered ones and the title block */
  const set: Scene = {
    ground: { ...ground(C.paper2), wait: 0.8 },
    plate: { shape: below, fill: C.ink, z: 0 },
    spare: { shape: none(cx, cy), fill: C.ink, z: 1 },
    ...faces((i) => ({ shape: box(L.sheet(i)), fill: sheetTone(i), z: 2, wait: i / 12 })),
  };

  /* 9. Sheets become the things people touch */
  const part = (b: Box, x: number, y: number, w: number, h: number): Shape => rect(b.x + b.w * x, b.y + b.h * y, b.w * w, b.h * h);
  const inBox = (b: Box, ...pts: Pt[]): Shape => [pts.map(([x, y]): Pt => [b.x + b.w * x, b.y + b.h * y])];
  const a = Object.fromEntries((['browser', 'back', 'front', 'post', 'letter', 'story', 'plaque'] as const).map((n) => [n, L.app(n)])) as Record<App, Box>;
  const pill = { w: a.browser.w * 0.1, h: a.browser.h * 0.056 };
  const apps: Scene = {
    ground: ground(C.ink),
    plate: { shape: below, fill: C.brand, z: 0 },
    spare: { shape: roundRect(a.browser.x + a.browser.w * 0.985 - pill.w, a.browser.y + a.browser.h * 0.104, pill.w, pill.h, pill.h / 2), fill: C.paper, z: 6, wait: 0.7 },
    f0: { shape: box(a.browser), fill: C.ink3, z: 1 },
    f1: { shape: part(a.browser, 0.015, 0.185, 0.97, 0.41), fill: C.paper, z: 2, wait: 0.2 },
    f3: { shape: part(a.browser, 0.015, 0.62, 0.97, 0.355), fill: C.paper2, z: 2, wait: 0.3 },
    f4: { shape: inBox(a.browser, [0.42, 0.975], [0.68, 0.665], [0.94, 0.975]), fill: C.ink, z: 3, wait: 0.6 },
    f2: { shape: box(a.back), fill: C.ink3, z: 1, wait: 0.3 },
    f5: { shape: box(a.front), fill: C.paper, z: 1, wait: 0.4 },
    f6: { shape: box(a.post), fill: C.paper, z: 1, wait: 0.5 },
    f7: { shape: inBox(a.post, [0.07, 0.62], [0.07, 0.5], [0.5, 0.2], [0.93, 0.44], [0.93, 0.62]), fill: C.concrete, z: 2, wait: 0.7 },
    f9: { shape: box(a.letter), fill: C.paper2, z: 1, wait: 0.6 },
    f8: { shape: box(a.story), fill: C.rose, z: 1, wait: 0.7 },
    f10: { shape: box(a.plaque), fill: C.brand, z: 1, wait: 0.8 },
  };

  /* 10. The page curtain wipes up and the mark is back */
  const { lock } = L;
  const end: Scene = {
    ground: ground(C.ink),
    plate: { shape: full(), fill: C.brand, z: 0 },
    spare: { shape: none(cx, H * 0.45), fill: C.paper, z: 1 },
    ...faces((i) => ({ shape: place(i, lock.x + lock.mark * lock.s, lock.y, 49.056 * lock.s, 27.667 * lock.s), fill: C.paper, z: 2, wait: 0.2 + i / 14, seal: true })),
  };

  return [
    { id: 'line', copy: 0, move: 0, hold: 0.25, state: stroke(0, 0.14) },
    { id: 'line', copy: 0, move: 0.7, hold: 0.35, state: stroke(0, 1) },
    { id: 'house', copy: 1, move: 1.2, hold: 0.8, state: elevation },
    { id: 'axon', copy: 2, move: 1.2, hold: 0.25, state: tower(0) },
    { id: 'floors', copy: 2, move: 0.7, hold: 0.6, state: apart },
    { id: 'mark', copy: 3, move: 1.2, hold: 1, state: logo },
    { id: 'colour', copy: 4, move: 1.2, hold: 0.8, state: palette },
    { id: 'type', copy: 5, move: 1.2, hold: 0.8, state: type },
    { id: 'plan', copy: 6, move: 1.2, hold: 1.1, state: floor },
    { id: 'sheets', copy: 7, move: 1.2, hold: 0.9, state: set },
    { id: 'apps', copy: 8, move: 1.2, hold: 1, state: apps },
    { id: 'lockup', copy: -1, move: 1.3, hold: 0.7, state: end },
  ];
}
