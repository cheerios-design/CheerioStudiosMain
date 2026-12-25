import { circle, rect, rotate, roundRect, transform, type Pt, type Shape } from '../brand-story/morph';
import {
  BANANA, END0, END1, FOUR, LOGO, LOGO_WIDTH, ONE, PC0, PC1, PLUS, REST, RIBBON, SLASH, TIP, TWO, WIDTHS,
} from './key-leaves-vectors';

/** Key Leaves' own palette, from their design system */
export const C = {
  green: '#007B4B',
  deep: '#00452B',
  night: '#003220',
  moss: '#0B5C3C',
  yellow: '#FFCD00',
  lime: '#78BE20',
  paper: '#F0F0EB',
  ink: '#1A1A1A',
  white: '#FFFFFF',
  /** Neutrals of the store's interface */
  line: '#DCDCD4',
  dull: '#E9E9E6',
};

/** The logo's nine letters and two leaves, two spare dots, and the ground behind them. They are never swapped, only reshaped. */
export const PIECES = ['ground', 'leaf', 'pad', 'K', 'E', 'Y', 'L', 'E2', 'A', 'V', 'E3', 'S', 'r0', 'r1'] as const;
export type Piece = (typeof PIECES)[number];

export type Look = {
  shape: Shape;
  fill: string;
  /** Stacking order while this scene is on */
  z: number;
  /** 0 to 1: how late this piece sets off */
  wait?: number;
  /** Turn on the way in, in radians */
  spin?: number;
  /** Curve of the way in */
  bend?: number;
};
export type State = Record<Piece, Look>;
export type Key = { id: string; copy: number; move: number; hold: number; ease?: 'snap'; state: State };

export type Box = { x: number; y: number; w: number; h: number };
/** A drawing area with its own units, placed on the stage */
export type Board = { x: number; y: number; k: number; w: number; h: number };

export type Layout = ReturnType<typeof layout>;

/** 1.272 is the step between the brand's tone holes, 1.618 the ratio of a ring's outside to its inside */
const STEP = 1.272;
const RING = 1.618;

/* ─── Interiors shared by the shapes and what is printed on them ─── */

/** Position of box `i` in rows of the given lengths */
const inRows = (i: number, rows: number[]) => {
  let r = 0;
  while (i >= rows[r]) i -= rows[r++];
  return { row: r, col: i };
};

const STORE_WIDE = {
  w: 1000,
  h: 650,
  old: {
    card: (i: number): Box => ({ x: 40 + i * 132, y: 164, w: 128 - 0, h: 132 }),
    photo: (i: number): Box => ({ x: 40 + i * 311, y: 344, w: 298, h: 306 }),
    title: 140,
  },
  now: {
    solutions: { x: 30, y: 112, w: 236, h: 264 } as Box,
    all: { x: 30, y: 390, w: 236, h: 230 } as Box,
    tile: (i: number): Box => ({ x: 280 + i * 236, y: 112, w: 222, h: 264 }),
    card: (i: number): Box => ({ x: 280 + i * 100.6, y: 390, w: 90.6, h: 230 }),
  },
};
const STORE_TALL: typeof STORE_WIDE = {
  w: 620,
  h: 760,
  old: {
    card: (i) => {
      const { row, col } = inRows(i, [4, 3]);
      return { x: 32 + col * 142, y: 150 + row * 134, w: 130, h: 122 };
    },
    photo: (i) => ({ x: 32 + i * 190, y: 450, w: 176, h: 310 }),
    title: 128,
  },
  now: {
    solutions: { x: 24, y: 96, w: 572, h: 66 },
    all: { x: 24, y: 408, w: 572, h: 66 },
    tile: (i) => ({ x: 24 + i * 194, y: 174, w: 184, h: 222 }),
    card: (i) => {
      const { row, col } = inRows(i, [4, 3]);
      return { x: 24 + col * 146, y: 486 + row * 128, w: 134, h: 118 };
    },
  },
};

/** The old store listed the same seven in another order */
export const OLD_ORDER = [0, 1, 6, 2, 3, 4, 5];

const PRODUCT_WIDE = {
  w: 1000,
  h: 650,
  image: { x: 30, y: 78, w: 440, h: 474 } as Box,
  title: [510, 124] as Pt,
  style: [510, 226] as Pt,
  pills: [
    { x: 510, y: 244, w: 132, h: 42 }, { x: 652, y: 244, w: 158, h: 42 }, { x: 820, y: 244, w: 144, h: 42 },
    { x: 510, y: 296, w: 122, h: 42 }, { x: 642, y: 296, w: 206, h: 42 }, { x: 858, y: 296, w: 96, h: 42 },
  ] as Box[],
  buy: { x: 510, y: 366, w: 454, h: 56 } as Box,
  tabs: { x: 510, y: 462, w: 454 },
  bag: [944, 38] as Pt,
};
const PRODUCT_TALL: typeof PRODUCT_WIDE = {
  w: 620,
  h: 790,
  image: { x: 26, y: 72, w: 568, h: 306 },
  title: [26, 428],
  style: [26, 520],
  pills: [
    { x: 26, y: 536, w: 144, h: 44 }, { x: 180, y: 536, w: 176, h: 44 }, { x: 366, y: 536, w: 158, h: 44 },
    { x: 26, y: 590, w: 134, h: 44 }, { x: 170, y: 590, w: 226, h: 44 }, { x: 406, y: 590, w: 104, h: 44 },
  ],
  buy: { x: 26, y: 650, w: 568, h: 58 },
  tabs: { x: 26, y: 742, w: 568 },
  bag: [578, 36],
};

export function layout(W: number, H: number) {
  // Keep in step with the container query in work-story.css
  const tall = W < H * 1.15;
  const cx = tall ? W / 2 : W * 0.68;
  const cy = tall ? H * 0.35 : H * 0.5;
  const aw = tall ? W * 0.9 : W * 0.57;
  const ah = tall ? H * 0.56 : H * 0.8;

  const fit = (w: number, h: number, sw = 1, sh = 1): Board => {
    const k = Math.min((aw * sw) / w, (ah * sh) / h);
    return { x: cx - (w * k) / 2, y: cy - (h * k) / 2, k, w, h };
  };

  const store = tall ? STORE_TALL : STORE_WIDE;
  const product = tall ? PRODUCT_TALL : PRODUCT_WIDE;
  const cols = tall ? 3 : 4;
  const rows = 12 / cols;
  const pages = fit(tall ? 900 : 1000, tall ? 1080 : 760);
  const gap = 14;

  const logoW = Math.min(W * (tall ? 0.84 : 0.56), H * 1.25);

  return {
    W, H, tall, cx, cy, aw, ah, cols, rows,
    /** Radius of the largest tone hole in the opening */
    hole: tall ? W * 0.21 : Math.min(H * 0.25, W * 0.16),
    sax: fit(700, 900, 1, 1.08),
    store, storeBoard: fit(store.w, store.h),
    shelf: fit(tall ? 620 : 1000, tall ? 790 : 650),
    phone: fit(360, 690, 1, 1.04),
    product, productBoard: fit(product.w, product.h),
    pages,
    page: (n: number): Box => {
      const w = (pages.w - gap * (cols - 1)) / cols;
      const h = (pages.h - gap * (rows - 1)) / rows;
      return { x: (n % cols) * (w + gap), y: Math.floor(n / cols) * (h + gap), w, h };
    },
    editor: fit(tall ? 640 : 1000, tall ? 520 : 700),
    letter: fit(660, 640),
    flows: fit(tall ? 620 : 1000, tall ? 700 : 640),
    bars: fit(1000, 700),
    sum: fit(1000, 620),
    lock: { x: W / 2 - logoW / 2, y: H * (tall ? 0.42 : 0.45) - logoW / LOGO_WIDTH / 2, cap: logoW / LOGO_WIDTH, w: logoW },
  };
}

/* ─── Shapes ─────────────────────────────────────────────── */

const none = (x: number, y: number): Shape => circle(x, y, 0, 8);
const ring = (x: number, y: number, r: number): Shape => [circle(x, y, r)[0], circle(x, y, r / RING)[0]];

/** The brand's drop, `h` tall with its centre at (x, y) */
function drop(x: number, y: number, h: number): Shape {
  const one = (top: number, r: number): Pt[] => {
    const out: Pt[] = [[0, top]];
    const from = -0.4636; // where the straight sides meet the round
    for (let i = 0; i <= 90; i++) {
      const a = from + (i / 90) * (Math.PI - from * 2);
      out.push([Math.cos(a) * r, 0.191 + Math.sin(a) * r]);
    }
    return out;
  };
  return transform([one(-0.5, 0.309), one(-0.236, 0.191)], x, y, h);
}

/** A smooth pipe through `pts`, with its width given at each point */
function pipe(pts: [number, number, number][], round = false): Pt[] {
  const line: [number, number, number][] = [];
  const n = pts.length;
  for (let i = 0; i < n - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(n - 1, i + 2)];
    for (let j = 0; j < 16; j++) {
      const t = j / 16;
      line.push([0, 1, 2].map((k) => 0.5 * (2 * p1[k] + (p2[k] - p0[k]) * t + (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * t * t + (3 * p1[k] - p0[k] - 3 * p2[k] + p3[k]) * t ** 3)) as [number, number, number]);
    }
  }
  line.push(pts[n - 1]);
  const left: Pt[] = [];
  const right: Pt[] = [];
  line.forEach(([x, y, w], i) => {
    const a = line[Math.max(0, i - 1)], b = line[Math.min(line.length - 1, i + 1)];
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const nx = -(b[1] - a[1]) / len, ny = (b[0] - a[0]) / len;
    left.push([x + (nx * w) / 2, y + (ny * w) / 2]);
    right.push([x - (nx * w) / 2, y - (ny * w) / 2]);
  });
  if (round) {
    const [x, y, w] = line[line.length - 1];
    const [px, py] = line[line.length - 2];
    const a = Math.atan2(y - py, x - px);
    for (let i = 1; i < 10; i++) {
      const t = a + Math.PI / 2 - (i / 10) * Math.PI;
      left.push([x + (Math.cos(t) * w) / 2, y + (Math.sin(t) * w) / 2]);
    }
  }
  return [...left, ...right.reverse()];
}

/** The horn, on a board of 700 by 900 */
export const SAX = {
  tilt: 0.12,
  body: pipe([[262, 168, 44], [262, 330, 58], [262, 520, 76], [264, 690, 96], [296, 790, 112], [378, 828, 122], [456, 782, 130], [484, 670, 138], [494, 540, 150], [522, 420, 182], [568, 330, 244]]),
  neck: pipe([[262, 176, 40], [262, 118, 36], [246, 62, 32], [200, 36, 28], [146, 52, 25], [102, 92, 22]]),
  mouth: pipe([[120, 74, 42], [96, 98, 42], [62, 132, 38], [26, 168, 14]], true),
  bell: { x: 568, y: 330, rx: 126, ry: 36, a: 0.47 },
  /** Key cups down the body, then the low one on the bell */
  cups: [[262, 246, 29], [262, 318, 31], [262, 394, 34], [262, 486, 38], [262, 576, 42], [264, 676, 47], [490, 640, 53]] as [number, number, number][],
  levers: [[306, 268, 74, 20, 0.42], [311, 312, 74, 20, 0.42]] as [number, number, number, number, number][],
};

const ellipse = (x: number, y: number, rx: number, ry: number, a: number): Shape =>
  rotate([circle(0, 0, 1)[0].map(([px, py]): Pt => [x + px * rx, y + py * ry])], x, y, a);

const ARROW: Pt[] = [[0, 0], [0, 58], [14, 45], [23, 66], [34, 61], [25, 41], [44, 41]];

/** Where each product sits in the collection, and how large. Prints use the same numbers. */
export const shelf = (tall: boolean) =>
  tall
    ? {
        url: { x: 24, y: 24, w: 572, h: 50 }, title: [26, 146] as Pt, chip: { x: 26, y: 176, w: 164, h: 42 },
        cards: [0, 1, 2].map((i): Box => ({ x: 26 + i * 194, y: 240, w: 180, h: 196 })),
        text: 466, button: 520, side: [26, 610] as Pt,
      }
    : {
        url: { x: 24, y: 22, w: 952, h: 46 }, title: [30, 140] as Pt, chip: { x: 290, y: 160, w: 154, h: 38 },
        cards: [0, 1, 2].map((i): Box => ({ x: 290 + i * 232, y: 216, w: 218, h: 252 })),
        text: 500, button: 566, side: [30, 214] as Pt,
      };

export const PHONE = {
  cards: [{ x: 28, y: 100, w: 146, h: 158 }, { x: 186, y: 100, w: 146, h: 158 }] as Box[],
  drawer: { x: 12, y: 300, w: 336, h: 378 } as Box,
  rows: 430,
  pitch: 46,
};

/** Names on the page templates, in piece order */
export const PAGES = ['Home', 'Collections', 'Products', 'Reviews', 'Field tests', 'Artists', 'Teachers', 'Dealers', 'Wholesale', 'Contact', 'Blog', '404'];
export const PAGE_PIECES: Piece[] = ['K', 'E', 'Y', 'leaf', 'pad', 'L', 'E2', 'A', 'V', 'E3', 'S', 'r0'];
export const pageFill = (n: number, cols: number) => (n === 0 ? C.yellow : [C.green, C.paper, C.moss][((n % cols) + Math.floor(n / cols)) % 3]);

/** The theme editor: section names, heights and pieces. The last one gets dragged up to second place. */
export const BLOCKS: { name: string; h: number; fill: string; row: Piece; part: Piece }[] = [
  { name: 'Solution cards', h: 196, fill: C.green, row: 'E', part: 'A' },
  { name: 'Instrument cards', h: 118, fill: C.deep, row: 'Y', part: 'V' },
  { name: 'Video grid', h: 158, fill: C.ink, row: 'L', part: 'E3' },
  { name: 'Testimonials', h: 132, fill: C.yellow, row: 'E2', part: 'S' },
];

/** Widths in the editor. On portrait stages the page preview is drawn smaller, so the text can be larger. */
export const editorGrid = (tall: boolean) => (tall ? { side: 224, page: 236, scale: 0.6, save: 146 } : { side: 312, page: 330, scale: 1, save: 206 });

export const FLOW_PIECES: Piece[] = ['pad', 'leaf', 'K', 'E3', 'L', 'E2', 'V', 'A', 'E', 'Y'];
export const flowGrid = (tall: boolean) =>
  tall
    ? { mail: (i: number): Box => ({ x: (i % 5) * 126, y: Math.floor(i / 5) * 104, w: 116, h: 84 }), revenue: { x: 0, y: 218, w: 620, h: 246 } as Box, names: [0, 520] as Pt, columns: 2, size: 27 }
    : { mail: (i: number): Box => ({ x: (i % 5) * 208, y: 6 + Math.floor(i / 5) * 172, w: 168, h: 116 }), revenue: { x: 0, y: 384, w: 376, h: 250 } as Box, names: [424, 421] as Pt, columns: 1, size: 31 };

/** Growth against the 92 days before, which count as 100 */
export const GROWTH = [
  { label: 'Added to cart', rise: 32, before: 'K', after: 'E', cups: ['V', 'E3'] },
  { label: 'Reached checkout', rise: 47, before: 'Y', after: 'L', cups: ['S', 'leaf'] },
  { label: 'Orders', rise: 24, before: 'E2', after: 'A', cups: ['r0', 'r1'] },
] as { label: string; rise: number; before: Piece; after: Piece; cups: [Piece, Piece] }[];
export const BAR = { w: 128, gap: 12, pitch: 356, base: 610, unit: 3.45 };

/* ─── The scenes ─────────────────────────────────────────── */

export function keys(L: Layout): Key[] {
  const { W, H, tall, cx } = L;
  const full = (): Shape => rect(-40, -40, W + 80, H + 80);
  const ground = (fill: string): Look => ({ shape: full(), fill, z: -1 });

  /** Shapes in a board's own units, moved onto the stage */
  const on = (b: Board) => ({
    put: (s: Shape): Shape => transform(s, b.x, b.y, b.k),
    box: (q: Box, r = 0): Shape => transform(r ? roundRect(q.x, q.y, q.w, q.h, r) : rect(q.x, q.y, q.w, q.h), b.x, b.y, b.k),
    dot: (x: number, y: number, r: number): Shape => circle(b.x + x * b.k, b.y + y * b.k, r * b.k),
    ring: (x: number, y: number, r: number): Shape => ring(b.x + x * b.k, b.y + y * b.k, r * b.k),
    none: (x: number, y: number): Shape => none(b.x + x * b.k, b.y + y * b.k),
  });

  /* 1. A row of tone holes, and one drop still hanging from them */
  const R = L.hole;
  const holes: Piece[] = ['V', 'A', 'E2', 'L', 'Y', 'E', 'K'];
  const rowY = tall ? H * 0.2 : H * 0.29;
  const at: { x: number; r: number }[] = [];
  holes.forEach((_, i) => {
    const r = R / STEP ** i;
    const last = at[i - 1];
    at.push({ r, x: last ? last.x - last.r - r - R * 0.06 : W * (tall ? 0.9 : 0.94) });
  });
  const tapX = at[1].x;
  const tapY = rowY + at[1].r;
  const wet = (y: number, h: number, waiting: boolean): State => {
    const s = { ground: ground(C.night), leaf: { shape: drop(tapX, y, h), fill: C.yellow, z: 5 } } as State;
    holes.forEach((p, i) => (s[p] = { shape: ring(at[i].x, rowY, at[i].r), fill: C.moss, z: 1 }));
    for (const p of ['pad', 'E3', 'S', 'r0', 'r1'] as Piece[]) s[p] = { shape: none(tapX, waiting ? tapY : y), fill: C.yellow, z: 4 };
    return s;
  };

  /* 2. The horn it came from */
  const sx = on(L.sax);
  const lean = (s: Shape): Shape => sx.put(rotate(s, 330, 450, SAX.tilt));
  const { bell } = SAX;
  const horn = {
    ground: ground(C.green),
    pad: { shape: lean([SAX.body]), fill: C.yellow, z: 2 },
    leaf: { shape: lean([SAX.neck]), fill: C.yellow, z: 1, wait: 0.2 },
    K: { shape: lean([SAX.mouth]), fill: C.ink, z: 2.5, wait: 0.5 },
    S: { shape: lean(ellipse(bell.x, bell.y, bell.rx - 12, bell.ry - 6, bell.a)), fill: C.deep, z: 3, wait: 0.5 },
    r0: { shape: lean(rotate(roundRect(SAX.levers[0][0] - 37, SAX.levers[0][1] - 10, 74, 20, 10), SAX.levers[0][0], SAX.levers[0][1], -0.42)), fill: C.deep, z: 1.5, wait: 0.7 },
    r1: { shape: lean(rotate(roundRect(SAX.levers[1][0] - 37, SAX.levers[1][1] - 10, 74, 20, 10), SAX.levers[1][0], SAX.levers[1][1], -0.42)), fill: C.deep, z: 1.5, wait: 0.8 },
  } as State;
  const INSTRUMENT: Piece[] = ['E', 'Y', 'L', 'E2', 'A', 'V', 'E3'];
  INSTRUMENT.forEach((p, i) => {
    const [x, y, r] = SAX.cups[i];
    horn[p] = { shape: lean(circle(x, y, r)), fill: C.deep, z: 4, wait: 0.3 + i / 12 };
  });

  /* 3 and 4. The store before and after, in the same window with the same pieces */
  const st = on(L.storeBoard);
  const { old, now } = L.store;
  const before = {
    ground: ground(C.ink),
    pad: { shape: st.box({ x: 0, y: 0, w: L.store.w, h: L.store.h }), fill: C.white, z: 0 },
    r0: { shape: st.box({ x: 0, y: 0, w: L.store.w, h: 26 }), fill: '#3A3A38', z: 1 },
    r1: { shape: st.box({ x: 0, y: 88, w: L.store.w, h: 2 }), fill: C.line, z: 1 },
  } as State;
  const after = {
    ground: ground(C.green),
    pad: { shape: st.box({ x: 0, y: 0, w: L.store.w, h: L.store.h }), fill: C.paper, z: 0 },
    r0: { shape: st.box(now.solutions, 14), fill: C.green, z: 1, wait: 0.1 },
    r1: { shape: st.box(now.all, 14), fill: C.green, z: 1, wait: 0.2 },
  } as State;
  INSTRUMENT.forEach((p, i) => {
    before[p] = { shape: st.box(old.card(OLD_ORDER[i]), 6), fill: C.dull, z: 2, wait: OLD_ORDER[i] / 8 };
    after[p] = { shape: st.box(now.card(i), 12), fill: C.white, z: 2, wait: 0.3 + i / 11 };
  });
  (['K', 'leaf', 'S'] as Piece[]).forEach((p, i) => {
    before[p] = { shape: st.box(old.photo(i)), fill: C.line, z: 1.5, wait: 0.3 + i / 6 };
    after[p] = { shape: st.box(now.tile(i), 14), fill: C.white, z: 1.5, wait: i / 6 };
  });

  /* 5. A filtered collection, then the same thing in a phone */
  const sh = on(L.shelf);
  const s5 = shelf(tall);
  const mid = (b: Box): Pt => [b.x + b.w / 2, b.y + b.h / 2];
  const product = (o: ReturnType<typeof on>, shape: Shape, b: Box, size: number) => {
    const [x, y] = mid(b);
    return o.put(transform(shape, x, y, size));
  };
  const cardSize = Math.min(s5.cards[0].w, s5.cards[0].h) * 0.86;
  const collection = {
    ground: ground(C.deep),
    pad: { shape: sh.box({ x: 0, y: 0, w: L.shelf.w, h: L.shelf.h }), fill: C.paper, z: 0 },
    E2: { shape: sh.box(s5.url, s5.url.h / 2), fill: C.white, z: 1 },
    r1: { shape: sh.box(s5.chip, s5.chip.h / 2), fill: C.green, z: 1, wait: 0.7 },
    r0: { shape: sh.box({ x: s5.side[0], y: s5.side[1] + 28, w: 22, h: 22 }, 4), fill: C.green, z: 1, wait: 0.8 },
    E: { shape: sh.box(s5.cards[0], 14), fill: C.white, z: 1, wait: 0.1 },
    Y: { shape: sh.box(s5.cards[1], 14), fill: C.white, z: 1, wait: 0.2 },
    L: { shape: sh.box(s5.cards[2], 14), fill: C.white, z: 1, wait: 0.3 },
    K: { shape: product(sh, RIBBON, s5.cards[0], cardSize), fill: C.lime, z: 4, wait: 0.5 },
    E3: { shape: product(sh, END0, s5.cards[0], cardSize), fill: C.green, z: 3, wait: 0.6 },
    V: { shape: product(sh, END1, s5.cards[0], cardSize), fill: C.green, z: 3, wait: 0.7 },
    leaf: { shape: product(sh, REST, s5.cards[1], cardSize), fill: C.ink, z: 3, wait: 0.4, spin: 0.8 },
    S: { shape: product(sh, BANANA, s5.cards[2], cardSize), fill: C.yellow, z: 3, wait: 0.5, spin: -0.8 },
    A: { shape: product(sh, TIP, s5.cards[2], cardSize), fill: C.ink, z: 4, wait: 0.8 },
  } as State;
  const ph = on(L.phone);
  const pcards = PHONE.cards;
  const tick = (i: number): Box => ({ x: 34, y: PHONE.rows + i * PHONE.pitch, w: 24, h: 24 });
  const phone = {
    ground: ground(C.deep),
    pad: { shape: ph.box({ x: 0, y: 0, w: 360, h: 690 }, 52), fill: C.ink, z: 0 },
    E2: { shape: ph.box({ x: 12, y: 12, w: 336, h: 666 }, 42), fill: C.paper, z: 1 },
    E: { shape: ph.box(pcards[0], 14), fill: C.white, z: 2 },
    Y: { shape: ph.box(pcards[1], 14), fill: C.white, z: 2 },
    K: { shape: product(ph, RIBBON, pcards[0], 126), fill: C.lime, z: 4 },
    E3: { shape: product(ph, END0, pcards[0], 126), fill: C.green, z: 3 },
    V: { shape: product(ph, END1, pcards[0], 126), fill: C.green, z: 3 },
    leaf: { shape: product(ph, REST, pcards[1], 122), fill: C.ink, z: 3 },
    L: { shape: ph.box(PHONE.drawer, 42), fill: C.white, z: 5, wait: 0.4 },
    S: { shape: ph.box({ x: 150, y: 314, w: 60, h: 6 }, 3), fill: C.line, z: 6, wait: 0.6 },
    r0: { shape: ph.box(tick(0), 5), fill: C.green, z: 6, wait: 0.7 },
    A: { shape: ph.box(tick(1), 5), fill: C.green, z: 6, wait: 0.9 },
    r1: { shape: ph.box({ x: 34, y: 374, w: 128, h: 34 }, 17), fill: C.green, z: 6, wait: 0.8 },
  } as State;

  /* 6. The product page, then a tap on the button */
  const pr = on(L.productBoard);
  const q = L.product;
  const pillPieces: Piece[] = ['E', 'Y', 'L', 'K', 'E3', 'V'];
  const buyX = q.buy.x + q.buy.w / 2;
  const buyY = q.buy.y + q.buy.h / 2;
  const page = (tapped: boolean): State => {
    const s = {
      ground: ground(C.paper),
      pad: { shape: pr.box({ x: 0, y: 0, w: q.w, h: q.h }), fill: C.white, z: 0 },
      E2: { shape: pr.box(q.image, 16), fill: C.paper, z: 1, wait: 0.1 },
      leaf: { shape: product(pr, REST, q.image, Math.min(q.image.w, q.image.h) * 0.88), fill: C.ink, z: 3, wait: 0.1 },
      S: { shape: pr.box(q.buy, 8), fill: C.green, z: 1, wait: 0.6 },
      r1: { shape: pr.box({ x: q.tabs.x, y: q.tabs.y + 20, w: q.tabs.w * 0.28, h: 4 }), fill: C.green, z: tall && tapped ? 0.4 : 2, wait: 0.7 },
      // White on white until the tap. The green rises over it in prints.ts, then this piece takes over.
      A: { shape: pr.box({ x: 0, y: q.h - 68, w: q.w, h: 68 }), fill: tapped ? C.deep : C.white, z: tall ? 0.5 : 4, wait: 1 },
      r0: tapped
        ? { shape: pr.dot(q.bag[0] + 11, q.bag[1] - 9, 13), fill: C.yellow, z: 6, bend: 0.22 }
        : { shape: pr.none(buyX, buyY), fill: C.yellow, z: 6 },
    } as State;
    pillPieces.forEach((p, i) => (s[p] = { shape: pr.box(q.pills[i], q.pills[i].h / 2), fill: i === (tapped ? 1 : 0) ? C.green : C.dull, z: 1, wait: tapped ? 0 : 0.2 + i / 10 }));
    return s;
  };

  /* 7. Every template on one sheet */
  const pg = on(L.pages);
  const sheet = { ground: ground(C.deep), r1: { shape: pg.none(L.pages.w / 2, L.pages.h / 2), fill: C.green, z: 0 } } as State;
  PAGE_PIECES.forEach((p, i) => (sheet[p] = { shape: pg.box(L.page(i), 16), fill: pageFill(i, L.cols), z: 2, wait: i / 13 }));

  /* 8. The theme editor, before and after one section is dragged up */
  const ed = on(L.editor);
  const editor = (moved: boolean): State => {
    const g = editorGrid(tall);
    const order = moved ? [0, 3, 1, 2] : [0, 1, 2, 3];
    const s = {
      ground: ground(C.green),
      K: { shape: ed.box({ x: 0, y: 0, w: g.side, h: L.editor.h }), fill: C.white, z: 0 },
      pad: { shape: ed.box({ x: g.page, y: 0, w: L.editor.w - g.page, h: L.editor.h }), fill: C.paper, z: 0, wait: 0.1 },
      r1: { shape: ed.box({ x: g.save, y: 22, w: tall ? 62 : 86, h: 38 }, 8), fill: C.deep, z: 1, wait: 0.3 },
      r0: { shape: ed.none(249, 41), fill: C.yellow, z: 0 },
    } as State;
    let y = 20 * g.scale;
    order.forEach((n, slot) => {
      const b = BLOCKS[n];
      const held = n === 3;
      s[b.row] = { shape: ed.box({ x: tall ? 12 : 18, y: 118 + slot * 84, w: g.side - (tall ? 24 : 36), h: 70 }, 10), fill: held ? C.yellow : C.paper, z: held ? 4 : 2, wait: moved ? (held ? 0 : 0.4) : 0.2 + slot / 8, bend: moved && held ? 0.3 : 0 };
      s[b.part] = { shape: ed.box({ x: g.page + 20 * g.scale, y, w: 630 * g.scale, h: b.h * g.scale }, 14 * g.scale), fill: b.fill, z: held ? 4 : 2, wait: moved ? (held ? 0 : 0.4) : 0.4 + slot / 8 };
      y += (b.h + 18.6) * g.scale;
    });
    const row = 118 + (moved ? 1 : 3) * 84;
    s.leaf = { shape: ed.put(transform([ARROW], g.side - (tall ? 48 : 76), row + 34, 1)), fill: C.ink, z: 6, wait: moved ? 0 : 0.8, bend: moved ? 0.3 : 0 };
    return s;
  };

  /* 9. One email, then the ten flows that send them */
  const lt = on(L.letter);
  const tri = (...pts: Pt[]): Shape => lt.put([pts]);
  const mail = {
    ground: ground(C.paper),
    E3: { shape: lt.box({ x: 30, y: 250, w: 600, h: 380 }), fill: C.night, z: 0 },
    leaf: { shape: tri([30, 251], [330, 20], [630, 251]), fill: C.deep, z: 0.5 },
    K: { shape: lt.box({ x: 78, y: 70, w: 504, h: 470 }, 10), fill: C.white, z: 1, wait: 0.4 },
    V: { shape: lt.box({ x: 98, y: 90, w: 464, h: 138 }, 6), fill: C.green, z: 2, wait: 0.5 },
    E: { shape: lt.box({ x: 180, y: 256, w: 300, h: 16 }, 8), fill: C.line, z: 2, wait: 0.6 },
    Y: { shape: lt.box({ x: 220, y: 286, w: 220, h: 16 }, 8), fill: C.line, z: 2, wait: 0.7 },
    A: { shape: lt.box({ x: 240, y: 324, w: 180, h: 46 }, 23), fill: C.lime, z: 2, wait: 0.8 },
    L: { shape: tri([30, 250], [310, 446], [30, 630]), fill: C.moss, z: 3 },
    E2: { shape: tri([630, 250], [350, 446], [630, 630]), fill: C.moss, z: 3 },
    pad: { shape: tri([30, 630], [308, 424], [330, 414], [352, 424], [630, 630]), fill: C.green, z: 4 },
    S: { shape: lt.dot(622, 250, 50), fill: C.yellow, z: 6, wait: 0.9 },
    r0: { shape: lt.none(330, 430), fill: C.green, z: 1 },
    r1: { shape: lt.none(330, 430), fill: C.green, z: 1 },
  } as State;
  const fl = on(L.flows);
  const flows = {
    ground: ground(C.paper),
    S: { shape: fl.box(flowGrid(tall).revenue, 20), fill: C.yellow, z: 3, wait: 0.7 },
    r0: { shape: fl.none(500, 200), fill: C.green, z: 1 },
    r1: { shape: fl.none(500, 200), fill: C.green, z: 1 },
  } as State;
  FLOW_PIECES.forEach((p, i) => (flows[p] = { shape: fl.box(flowGrid(tall).mail(i), 10), fill: i % 2 ? C.deep : C.green, z: 2, wait: i / 12 }));

  /* 10. The cart funnel against the 92 days before */
  const br = on(L.bars);
  const funnel = { ground: ground(C.deep), pad: { shape: br.box({ x: 0, y: BAR.base + 14, w: 1000, h: 5 }), fill: C.moss, z: 0 } } as State;
  GROWTH.forEach((g, i) => {
    const x = i * BAR.pitch;
    [100, 100 + g.rise].forEach((v, j) => {
      const h = v * BAR.unit;
      const bx = x + j * (BAR.w + BAR.gap);
      funnel[j ? g.after : g.before] = { shape: br.box({ x: bx, y: BAR.base - h, w: BAR.w, h }, BAR.w / 2), fill: j ? (g.rise === 47 ? C.yellow : C.lime) : C.green, z: 1, wait: i / 4 + j / 5 };
      funnel[g.cups[j]] = { shape: br.ring(bx + BAR.w / 2, BAR.base - h + BAR.w / 2, BAR.w * 0.33), fill: C.deep, z: 2, wait: i / 4 + j / 5 };
    });
  });

  /* 11. The two totals */
  const sm = on(L.sum);
  const holeRow: Piece[] = ['V', 'E3', 'S', 'pad', 'leaf', 'r0', 'r1'];
  const total = (digit: '1' | '4'): State => {
    const s = { ground: ground(C.yellow) } as State;
    const cap = 320;
    const w = WIDTHS;
    let x = 500 - ((w['+'] + w['2'] + w[digit] + w['%']) * cap) / 2;
    const glyph = (p: Piece, shape: Shape, wait: number) => (s[p] = { shape: sm.put(transform(shape, x, 70, cap)), fill: C.deep, z: 2, wait: digit === '4' ? 0 : wait });
    glyph('K', PLUS, 0);
    x += w['+'] * cap;
    glyph('E', TWO, 0.15);
    x += w['2'] * cap;
    glyph('Y', digit === '4' ? FOUR : ONE, 0.3);
    x += w[digit] * cap;
    glyph('L', SLASH, 0.45);
    glyph('E2', PC0, 0.55);
    glyph('A', PC1, 0.65);
    // Tone holes step up along the bottom, the way the line went
    const big = 92;
    let hx = x + 1.037 * cap;
    holeRow.slice().reverse().forEach((p, i) => {
      const r = big / STEP ** i;
      s[p] = { shape: sm.ring(hx - r, 612 - r, r), fill: C.green, z: 1, wait: digit === '4' ? 0 : (6 - i) / 8 };
      hx -= r * 2 + (r + r / STEP) * (digit === '4' ? 0.4 : 0.3);
    });
    return s;
  };

  /* 12. Back to the logo every piece came from */
  const lockup = {
    ground: ground(C.green),
    r0: { shape: none(cx, H * 0.45), fill: C.paper, z: 1 },
    r1: { shape: none(cx, H * 0.45), fill: C.paper, z: 1 },
  } as State;
  (['K', 'E', 'Y', 'leaf', 'pad', 'L', 'E2', 'A', 'V', 'E3', 'S'] as Piece[]).forEach(
    (p, i) => (lockup[p] = { shape: transform(LOGO[p], L.lock.x, L.lock.y, L.lock.cap), fill: C.paper, z: 2, wait: i / 12 }),
  );

  const small = R * 0.24;
  return [
    { id: 'drop', copy: 0, move: 0, hold: 0.3, state: wet(tapY + small * 0.62, small, true) },
    { id: 'drop', copy: 0, move: 0.8, hold: 0.15, state: wet(tall ? H * 0.47 : H * 0.72, R * (tall ? 1.05 : 0.9), false) },
    { id: 'horn', copy: 1, move: 1.2, hold: 0.9, state: horn },
    { id: 'store', copy: 2, move: 1.2, hold: 0.8, state: before },
    { id: 'store', copy: 3, move: 1.3, hold: 0.9, state: after },
    { id: 'shelf', copy: 4, move: 1.2, hold: 0.7, state: collection },
    { id: 'phone', copy: 4, move: 1, hold: 0.6, state: phone },
    { id: 'product', copy: 5, move: 1.1, hold: 0.45, state: page(false) },
    { id: 'product', copy: 5, move: 0.6, hold: 0.5, state: page(true) },
    { id: 'pages', copy: 6, move: 1.2, hold: 0.9, state: sheet },
    { id: 'editor', copy: 7, move: 1.2, hold: 0.35, state: editor(false) },
    { id: 'editor', copy: 7, move: 0.8, hold: 0.45, state: editor(true) },
    { id: 'mail', copy: 8, move: 1.2, hold: 0.45, state: mail },
    { id: 'flows', copy: 8, move: 1.1, hold: 0.8, state: flows },
    { id: 'funnel', copy: 9, move: 1.2, hold: 0.9, state: funnel },
    { id: 'total', copy: 10, move: 1.2, hold: 0.45, state: total('1') },
    { id: 'total', copy: 10, move: 0.6, hold: 0.7, state: total('4') },
    { id: 'lockup', copy: -1, move: 1.3, hold: 0.7, state: lockup },
  ];
}
