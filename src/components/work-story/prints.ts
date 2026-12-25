import { BLOCKS, C, FLOW_PIECES, GROWTH, BAR, PAGES, PAGE_PIECES, PHONE, SAX, editorGrid, flowGrid, pageFill, shelf, type Board, type Box, type Layout, type Piece } from './scenes';
import { ICONS, INSTRUMENTS, LOGO, SOLUTIONS } from './key-leaves-vectors';

export type Fonts = { display: string; body: string; store: string };
export type Photos = Partial<Record<'rest' | 'banana' | 'prop' | 'old0' | 'old1' | 'old2', HTMLImageElement>>;
/** `in` and `out` run 0 to 1 as a scene's details arrive and leave */
export type Show = { in: number; out: number };
export type Pen = {
  ctx: CanvasRenderingContext2D;
  L: Layout;
  f: Fonts;
  photos: Photos;
  /** Where a piece is right now, in stage pixels */
  where: (p: Piece) => Box;
};

const TAU = Math.PI * 2;
const clamp = (v: number) => Math.min(1, Math.max(0, v));
/** Item `i` of `n`, setting off one after another */
const step = (v: number, i: number, n: number, overlap = 0.6) => {
  const each = 1 / (1 + (n - 1) * (1 - overlap));
  const p = clamp((v - i * each * (1 - overlap)) / each);
  return 1 - (1 - p) ** 3;
};

const paths = new Map<string, Path2D>();
const path = (d: string) => {
  let p = paths.get(d);
  if (!p) paths.set(d, (p = new Path2D(d)));
  return p;
};
let logo: Path2D | undefined;
const logoPath = () => {
  if (!logo) {
    logo = new Path2D();
    for (const shape of Object.values(LOGO)) for (const o of shape) {
      o.forEach(([x, y], i) => (i ? logo!.lineTo(x, y) : logo!.moveTo(x, y)));
      logo.closePath();
    }
  }
  return logo;
};

type Text = { size: number; font: string; color: string; weight?: number; align?: CanvasTextAlign; spacing?: number; max?: number };

/** A line of text that rises into place and leaves upwards, clipped to its own line */
function rise({ ctx }: Pen, text: string, x: number, y: number, s: Show, o: Text, i = 0, n = 1) {
  const a = step(s.in, i, n);
  const b = step(s.out, i, n);
  if (a <= 0 || b >= 1) return;
  const set = (size: number) => {
    ctx.font = `${o.weight ?? 400} ${size}px ${o.font}`;
    if ('letterSpacing' in ctx) ctx.letterSpacing = `${(o.spacing ?? 0) * size}px`;
  };
  let size = o.size;
  set(size);
  if (o.max) {
    const w = ctx.measureText(text).width;
    if (w > o.max) set((size = (size * o.max) / w));
  }
  ctx.textAlign = o.align ?? 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = o.color;
  if (a >= 1 && b <= 0) return void ctx.fillText(text, x, y);
  ctx.save();
  ctx.beginPath();
  ctx.rect(x - 4000, y - size * 1.05, 8000, size * 1.35);
  ctx.clip();
  ctx.fillText(text, x, y + (1 - a - b) * size * 1.4);
  ctx.restore();
}

/** Draw in a board's own units */
function within({ ctx }: Pen, b: Board, fn: () => void, clip = false) {
  ctx.save();
  ctx.translate(b.x, b.y);
  ctx.scale(b.k, b.k);
  if (clip) {
    ctx.beginPath();
    ctx.rect(0, 0, b.w, b.h);
    ctx.clip();
  }
  fn();
  ctx.restore();
}

function pill(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number, fill: string) {
  if (w <= 0 || h <= 0) return;
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, Math.min(r, w / 2, h / 2));
  ctx.fill();
}

function stamp(ctx: CanvasRenderingContext2D, x: number, y: number, h: number, color: string, p = 1) {
  if (p <= 0) return;
  ctx.save();
  ctx.beginPath();
  ctx.rect(x - 2, y - h * 0.5, (h * 6.9 + 4) * p, h * 2);
  ctx.clip();
  ctx.translate(x, y);
  ctx.scale(h, h);
  ctx.fillStyle = color;
  ctx.fill(logoPath(), 'evenodd');
  ctx.restore();
}

/** A client photo opening from its centre over the flat shape beneath it */
function photo(ctx: CanvasRenderingContext2D, img: HTMLImageElement | undefined, x: number, y: number, size: number, p: number) {
  if (!img?.naturalWidth || p <= 0) return;
  const m = Math.max(img.naturalWidth, img.naturalHeight);
  const w = (img.naturalWidth / m) * size;
  const h = (img.naturalHeight / m) * size;
  ctx.save();
  if (p < 1) {
    ctx.beginPath();
    ctx.arc(x, y, size * 0.72 * p, 0, TAU);
    ctx.clip();
  }
  ctx.drawImage(img, x - w / 2, y - h / 2, w, h);
  ctx.restore();
}

const life = (s: Show, i = 0, n = 1, overlap = 0.6) => step(s.in, i, n, overlap) * (1 - step(s.out, i, n, overlap));

/* ─── The horn ───────────────────────────────────────────── */

export function printHorn(pen: Pen, s: Show) {
  const { ctx, L } = pen;
  within(pen, L.sax, () => {
    ctx.translate(330, 450);
    ctx.rotate(SAX.tilt);
    ctx.translate(-330, -450);
    ctx.lineCap = 'round';
    const e = life(s, 0, 2);
    const stroke = (color: string, w: number, fn: () => void) => {
      ctx.strokeStyle = color;
      ctx.lineWidth = w;
      ctx.beginPath();
      fn();
      ctx.stroke();
    };
    if (e > 0) {
      // Collar, the joints of the bow, and the rod the keys turn on
      stroke(C.deep, 9, () => (ctx.moveTo(262 - 26 * e, 178), ctx.lineTo(262 + 26 * e, 178)));
      stroke(C.deep, 7, () => (ctx.moveTo(264 - 50 * e, 716), ctx.lineTo(268 + 50 * e, 708)));
      stroke(C.deep, 7, () => (ctx.moveTo(485 - 70 * e, 696), ctx.lineTo(485 + 68 * e, 706)));
      stroke(C.deep, 6, () => (ctx.moveTo(231, 214), ctx.lineTo(231 - 21 * e, 214 + 480 * e)));
      for (const y of [236, 356, 532, 640]) stroke(C.deep, 6, () => (ctx.moveTo(230 - (y - 214) * 0.044, y), ctx.lineTo(230 - (y - 214) * 0.044 + 26 * e, y)));
      // Brace between the body and the bell
      stroke(C.yellow, 9, () => ctx.arc(362, 560, 25, 0, TAU * e));
      stroke(C.yellow, 9, () => {
        ctx.moveTo(337, 560);
        ctx.lineTo(337 - 38 * e, 560);
        ctx.moveTo(387, 560);
        ctx.lineTo(387 + 34 * e, 560);
      });
    }
    // The pads: a ring in each cup, stepped by the brand's ratio
    SAX.cups.forEach(([x, y, r], i) => {
      const k = life(s, i, 7, 0.75);
      if (k <= 0) return;
      stroke(C.paper, r * 0.13, () => ctx.arc(x, y, r * 0.72, -Math.PI / 2, -Math.PI / 2 + TAU * k));
      ctx.fillStyle = C.paper;
      ctx.beginPath();
      ctx.arc(x, y, r * 0.24 * k, 0, TAU);
      ctx.fill();
    });
  });
}

/* ─── The store, before and after ────────────────────────── */

const INSTRUMENT_PIECES: Piece[] = ['E', 'Y', 'L', 'E2', 'A', 'V', 'E3'];

/** The silhouettes ride on their cards from the old page to the new one. Drawn card by card, so they overlap properly on the way. */
export function printInstrument(pen: Pen, s: Show, p: Piece) {
  const { ctx, L, f, where } = pen;
  const i = INSTRUMENT_PIECES.indexOf(p);
  if (i < 0) return;
  const [name, d] = Object.entries(INSTRUMENTS)[i];
  const b = where(p);
  const k = life(s, i, 7, 0.75);
  if (k <= 0) return;
  const size = Math.min(b.w * 0.8, b.h * 0.56) * k;
  ctx.save();
  ctx.translate(b.x + b.w / 2, b.y + b.h * 0.42);
  ctx.scale(size / 100, size / 100);
  ctx.translate(-50, -50);
  ctx.fillStyle = C.ink;
  ctx.fill(path(d), 'evenodd');
  ctx.restore();
  rise(pen, name, b.x + b.w / 2, b.y + b.h * 0.89, s, { size: (L.tall ? 17 : 13.5) * L.storeBoard.k, font: f.body, weight: 600, color: C.ink, align: 'center', max: b.w * 0.9 }, i, 7);
}

export function printOldStore(pen: Pen, s: Show) {
  const { ctx, L, f, photos } = pen;
  const { store, tall } = L;
  within(pen, L.storeBoard, () => {
    const e = life(s);
    stamp(ctx, tall ? 32 : 40, 46, 19, C.green, e);
    const nav = { size: 13.5, font: f.body, color: '#555' };
    if (!tall) ['Shop', 'Artists', 'Reviews + Awards', 'Learn', 'More'].forEach((t, i) => rise(pen, t, [220, 290, 366, 510, 582][i], 62, s, nav, i, 5));
    ctx.strokeStyle = C.ink;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(store.w - 110, 55, 7 * e, 0, TAU);
    ctx.moveTo(store.w - 105, 60);
    ctx.lineTo(store.w - 105 + 6 * e, 60 + 6 * e);
    ctx.rect(store.w - 52, 50, 15 * e, 14 * e);
    ctx.stroke();
    rise(pen, 'SHOP BY INSTRUMENT', store.w / 2, store.old.title, s, { size: 16, font: f.body, weight: 600, color: C.ink, align: 'center', spacing: 0.1 });
    [0, 1, 2].forEach((i) => {
      const b = store.old.photo(i);
      const img = photos[`old${i}` as 'old0'];
      const p = life(s, i, 3);
      if (!img?.naturalWidth || p <= 0) return;
      ctx.save();
      ctx.beginPath();
      ctx.rect(b.x, b.y, b.w, b.h * p);
      ctx.clip();
      const k = Math.max(b.w / img.naturalWidth, b.h / img.naturalHeight);
      ctx.drawImage(img, b.x + (b.w - img.naturalWidth * k) / 2, b.y + (b.h - img.naturalHeight * k) / 2, img.naturalWidth * k, img.naturalHeight * k);
      ctx.restore();
    });
  }, true);
}

export function printNewStore(pen: Pen, s: Show) {
  const { ctx, L, f } = pen;
  const { store, tall } = L;
  within(pen, L.storeBoard, () => {
    const e = life(s);
    ctx.fillStyle = C.green;
    ctx.fillRect(0, 0, store.w * e, 18);
    const x = tall ? 24 : 30;
    const bag = tall ? 116 : 150;
    pill(ctx, x, 34, (store.w - x * 2 - bag - 12) * e, 48, 24, C.white);
    pill(ctx, store.w - x - bag, 34, bag * e, 48, 24, C.white);
    stamp(ctx, x + 24, 48, 20, C.green, e);
    if (!tall) ['SHOP', 'ARTISTS', 'AWARDS & REVIEWS', 'LEARN', 'MORE'].forEach((t, i) => rise(pen, t, [222, 286, 366, 520, 588][i], 63, s, { size: 13.5, font: f.body, color: C.ink }, i, 5));
    ctx.strokeStyle = C.ink;
    ctx.lineWidth = 1.6;
    const bx = store.w - x - bag / 2;
    ctx.beginPath();
    ctx.arc(bx - 24, 56, 6.5 * e, 0, TAU);
    ctx.moveTo(bx - 19.5, 61);
    ctx.lineTo(bx - 19.5 + 5 * e, 61 + 5 * e);
    ctx.rect(bx + 16, 52, 14 * e, 13 * e);
    ctx.stroke();

    const green = { size: 24, font: f.store, weight: 500, color: C.white, align: 'center' as const };
    const mid = (b: Box) => [b.x + b.w / 2, b.y + b.h / 2 + 8] as const;
    rise(pen, 'Explore Solutions', ...mid(store.now.solutions), s, green, 0, 2);
    rise(pen, 'All Instruments', ...mid(store.now.all), s, green, 1, 2);

    Object.entries(SOLUTIONS).forEach(([name, d], i) => {
      const b = store.now.tile(i);
      const p = life(s, i, 3);
      if (p <= 0) return;
      ctx.save();
      ctx.beginPath();
      ctx.roundRect(b.x, b.y, b.w, b.h, 14);
      ctx.clip();
      ctx.beginPath();
      ctx.rect(b.x, b.y + b.h * (1 - p), b.w, b.h * p);
      ctx.clip();
      const k = Math.min(b.w / 275, (b.h - 46) / 252);
      const h = 252 * k;
      ctx.fillStyle = C.ink;
      ctx.fillRect(b.x, b.y + h, b.w, b.h - h);
      ctx.translate(b.x + (b.w - 268 * k) / 2, b.y + 1);
      ctx.scale(k, k);
      ctx.fill(path(d), 'evenodd');
      ctx.restore();
      rise(pen, name, b.x + 16, b.y + h + (b.h - h) / 2 + 7, s, { size: 18, font: f.store, weight: 600, color: C.white, max: b.w - 28 }, i, 3);
    });
  }, true);
}

/* ─── Collection, phone, product ─────────────────────────── */

const box = (ctx: CanvasRenderingContext2D, x: number, y: number, size: number, p: number) => {
  if (p <= 0) return;
  ctx.strokeStyle = '#8B8F86';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.roundRect(x + size / 2 - (size / 2) * p, y + size / 2 - (size / 2) * p, size * p, size * p, 4);
  ctx.stroke();
};
const tickMark = (ctx: CanvasRenderingContext2D, x: number, y: number, size: number, p: number) => {
  if (p <= 0) return;
  ctx.strokeStyle = C.white;
  ctx.lineWidth = size * 0.13;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.setLineDash([size * p, size * 2]);
  ctx.beginPath();
  ctx.moveTo(x + size * 0.24, y + size * 0.52);
  ctx.lineTo(x + size * 0.43, y + size * 0.71);
  ctx.lineTo(x + size * 0.77, y + size * 0.31);
  ctx.stroke();
  ctx.setLineDash([]);
};

const ITEMS = [
  ['Clean & Protect', 'Sax Key Props', 'Add to cart'],
  ['Comfort & Fit', 'RULON Thumb Rest', 'Choose options'],
  ['Clean & Protect', 'Barinana Bari Sax Cleaner', 'Add to cart'],
];

export function printShelf(pen: Pen, s: Show) {
  const { ctx, L, f, photos } = pen;
  const { tall } = L;
  const g = shelf(tall);
  within(pen, L.shelf, () => {
    rise(pen, 'keyleaves.com/collections/saxophone', g.url.x + 24, g.url.y + g.url.h / 2 + 6, s, { size: 16.5, font: f.body, color: C.ink });
    rise(pen, 'Saxophone', g.title[0], g.title[1], s, { size: 50, font: f.store, weight: 500, color: C.ink });
    rise(pen, 'Saxophone  ×', g.chip.x + g.chip.w / 2, g.chip.y + g.chip.h / 2 + 5.5, s, { size: 15, font: f.body, weight: 600, color: C.white, align: 'center' }, 2, 3);
    const size = Math.min(g.cards[0].w, g.cards[0].h) * 0.86;
    (['prop', 'rest', 'banana'] as const).forEach((n, i) => {
      const b = g.cards[i];
      photo(ctx, photos[n], b.x + b.w / 2, b.y + b.h / 2, size, life(s, i, 3, 0.7));
      const [kind, name, button] = ITEMS[i];
      rise(pen, kind, b.x, g.text, s, { size: 13.5, font: f.body, color: '#6B7068' }, i, 3);
      rise(pen, name, b.x, g.text + 24, s, { size: 16, font: f.body, weight: 600, color: C.ink, max: b.w }, i, 3);
      pill(ctx, b.x, g.button, b.w * life(s, i, 3), 44, 6, C.green);
      rise(pen, button, b.x + b.w / 2, g.button + 28, s, { size: 14.5, font: f.body, weight: 600, color: C.white, align: 'center' }, i, 3);
    });

    const [x, y] = g.side;
    const head = { size: 15.5, font: f.body, weight: 600, color: C.ink };
    const item = { size: 15.5, font: f.body, color: C.ink };
    rise(pen, 'By instrument', x, y + 14, s, head);
    tickMark(ctx, x, y + 28, 22, life(s, 1, 2));
    if (tall) {
      rise(pen, 'Saxophone', x + 32, y + 45, s, { ...item, weight: 600, color: C.green });
      ['Alto', 'Tenor', 'Soprano', 'Bari'].forEach((t, i) => {
        const cx = x + 156 + i * 104;
        box(ctx, cx, y + 28, 22, life(s, i, 7));
        rise(pen, t, cx + 32, y + 45, s, item, i, 7);
      });
      rise(pen, 'By solution', x, y + 98, s, head);
      ['Clean & Protect', 'Comfort & Fit', 'Learn & Play'].forEach((t, i) => {
        box(ctx, x + i * 192, y + 112, 22, life(s, i + 4, 7));
        rise(pen, t, x + i * 192 + 32, y + 129, s, item, i + 4, 7);
      });
    } else {
      rise(pen, 'Saxophone', x + 34, y + 45, s, { ...item, weight: 600, color: C.green });
      ['Alto', 'Tenor', 'Soprano', 'Bari'].forEach((t, i) => {
        box(ctx, x + 34, y + 64 + i * 36, 22, life(s, i, 7));
        rise(pen, t, x + 68, y + 81 + i * 36, s, item, i, 7);
      });
      rise(pen, 'By solution', x, y + 246, s, head);
      ['Clean & Protect', 'Comfort & Fit', 'Learn & Play'].forEach((t, i) => {
        box(ctx, x, y + 262 + i * 36, 22, life(s, i + 4, 7));
        rise(pen, t, x + 34, y + 279 + i * 36, s, item, i + 4, 7);
      });
    }
  }, true);
}

/** What sits behind the phone's drawer, drawn before the drawer itself */
export function printPhoneBack(pen: Pen, s: Show) {
  const { ctx, L, photos } = pen;
  within(pen, L.phone, () => {
    const e = life(s);
    pill(ctx, 180 - 46 * e, 24, 92 * e, 24, 12, C.ink);
    stamp(ctx, 30, 65, 17, C.green, e);
    PHONE.cards.forEach((b, i) => photo(ctx, photos[i ? 'rest' : 'prop'], b.x + b.w / 2, b.y + b.h / 2, i ? 122 : 126, life(s, i, 2)));
  });
}

export function printPhone(pen: Pen, s: Show) {
  const { ctx, L, f } = pen;
  within(pen, L.phone, () => {
    rise(pen, 'Filter options', 34, 356, s, { size: 22, font: f.store, weight: 600, color: C.ink });
    ['Saxophone', 'Alto', 'Tenor', 'Soprano', 'Bari'].forEach((t, i) => {
      const y = PHONE.rows + i * PHONE.pitch;
      if (i < 2) tickMark(ctx, 34, y, 24, life(s, i, 5));
      else box(ctx, 34, y, 24, life(s, i, 5));
      rise(pen, t, 72, y + 18, s, { size: 17, font: f.body, weight: i < 2 ? 600 : 400, color: i < 2 ? C.green : C.ink }, i, 5);
    });
    rise(pen, 'Saxophone  ×', 98, 396.5, s, { size: 15, font: f.body, weight: 600, color: C.white, align: 'center' });
  });
}

const FINISHES = ['Gold Plate', 'Rhodium Plate', 'Carbon Fiber', 'Raw Brass', 'Raw Brass, Tumbled', 'Plastic'];

/** `q` runs 0 to 1 as the shopper picks another finish and adds it to the cart */
export function printProduct(pen: Pen, s: Show, q: number) {
  const { ctx, L, f, photos } = pen;
  const { product: g, tall } = L;
  within(pen, L.productBoard, () => {
    const e = life(s);
    stamp(ctx, tall ? 26 : 30, 28, 20, C.green, e);
    // The bag that catches the dot
    ctx.strokeStyle = C.ink;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.roundRect(g.bag[0] - 10, g.bag[1] - 7, 20 * e, 19 * e, 3);
    ctx.moveTo(g.bag[0] - 5, g.bag[1] - 7);
    ctx.arc(g.bag[0], g.bag[1] - 7, 5, Math.PI, Math.PI + Math.PI * e);
    ctx.stroke();
    // The dot goes over the bag
    const dot = pen.where('r0');
    ctx.fillStyle = C.yellow;
    ctx.beginPath();
    if (q > 0) ctx.arc((dot.x + dot.w / 2 - L.productBoard.x) / L.productBoard.k, (dot.y + dot.h / 2 - L.productBoard.y) / L.productBoard.k, dot.w / 2 / L.productBoard.k, 0, TAU);
    ctx.fill();
    const { image: m } = g;
    photo(ctx, photos.rest, m.x + m.w / 2, m.y + m.h / 2, Math.min(m.w, m.h) * 0.88, life(s, 0, 1));
    const title = { size: tall ? 42 : 44, font: f.store, weight: 500, color: C.ink };
    rise(pen, 'RULON Saxophone', g.title[0], g.title[1], s, title, 0, 3);
    rise(pen, 'Thumb Rest', g.title[0], g.title[1] + 48, s, title, 1, 3);
    rise(pen, 'Style', g.style[0], g.style[1], s, { size: 15, font: f.body, weight: 600, color: C.ink }, 2, 3);
    FINISHES.forEach((t, i) => {
      const b = g.pills[i];
      const lit = i === 0 ? q < 0.5 : i === 1 ? q >= 0.5 : false;
      rise(pen, t, b.x + b.w / 2, b.y + b.h / 2 + 5.5, s, { size: 15.5, font: f.body, weight: 600, color: lit ? C.white : C.ink, align: 'center', max: b.w - 24 }, i, 6);
    });
    rise(pen, 'Add to cart', g.buy.x + g.buy.w / 2, g.buy.y + g.buy.h / 2 + 6, s, { size: 18, font: f.body, weight: 600, color: C.white, align: 'center' });
    // Tabs, with the copy as plain bars
    ctx.fillStyle = C.line;
    // On portrait stages the sticky bar comes up over them
    for (let i = 0; i < 3; i++) ctx.fillRect(g.tabs.x + i * g.tabs.w * 0.34, g.tabs.y, g.tabs.w * 0.2 * life(s, i, 3) * (tall ? 1 - clamp(q * 3) : 1), 9);
    if (!tall) for (let i = 0; i < 3; i++) ctx.fillRect(g.tabs.x, g.tabs.y + 46 + i * 22, g.tabs.w * [1, 0.94, 0.6][i] * life(s, i, 3), 9);
    const bar: Show = { in: clamp((q - 0.55) / 0.45), out: s.out };
    const y = g.h - 34;
    if (q > 0 && q < 1) {
      const h = 68 * clamp(q * 2);
      ctx.fillStyle = C.deep;
      ctx.fillRect(0, g.h - h, g.w, h);
    }
    rise(pen, 'RULON Saxophone Thumb Rest', tall ? 26 : 30, y + 6, bar, { size: 17, font: f.body, weight: 600, color: C.paper });
    pill(ctx, g.w - 26 - 170 * life(bar), y - 21, 170 * life(bar), 42, 8, C.paper);
    rise(pen, 'Add to cart', g.w - 111, y + 6, bar, { size: 16, font: f.body, weight: 600, color: C.deep, align: 'center' });
    rise(pen, '1', g.bag[0] + 11, g.bag[1] - 3.5, { in: clamp((q - 0.86) / 0.14), out: s.out }, { size: 16, font: f.body, weight: 600, color: C.ink, align: 'center' });
  }, true);
}

/* ─── The page templates ─────────────────────────────────── */

export function printPages(pen: Pen, s: Show) {
  const { ctx, L, f } = pen;
  within(pen, L.pages, () => {
    PAGE_PIECES.forEach((_, i) => {
      const b = L.page(i);
      const fill = pageFill(i, L.cols);
      const color = fill === C.paper ? C.green : fill === C.yellow ? C.ink : C.paper;
      const o: Show = { in: step(s.in, i, 12, 0.8), out: s.out };
      const draw = o.in * (1 - o.out);
      if (draw > 0) {
        const k = (b.h * 0.34) / 24;
        ctx.save();
        ctx.translate(b.x + 20, b.y + 20);
        ctx.scale(k, k);
        ctx.strokeStyle = color;
        ctx.lineWidth = 1.7;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        if (draw < 1) {
          ctx.setLineDash([80, 80]);
          ctx.lineDashOffset = 80 * (1 - draw);
        }
        ctx.stroke(path(ICONS[PAGES[i]]));
        ctx.restore();
      }
      rise(pen, PAGES[i].toUpperCase(), b.x + 20, b.y + b.h - 22, o, { size: 45, font: f.display, weight: 800, color, max: b.w - 40 });
    });
  });
}

/* ─── The theme editor ───────────────────────────────────── */

/** `held` paints the dragged row and section, which pass over the others and everything on them */
export function printEditor(pen: Pen, s: Show, held: () => void) {
  const { ctx, L, f, where } = pen;
  const { k } = L.editor;
  const g = editorGrid(L.tall);
  within(pen, L.editor, () => {
    rise(pen, 'Home page', L.tall ? 14 : 20, 48, s, { size: 21, font: f.store, weight: 600, color: C.ink });
    rise(pen, 'Save', g.save + (L.tall ? 31 : 43), 47, s, { size: 15.5, font: f.body, weight: 600, color: C.white, align: 'center' });
    rise(pen, 'Sections', L.tall ? 14 : 20, 100, s, { size: 15, font: f.body, color: '#6B7068' });
  });
  // The rows and sections carry their contents with them when they move
  BLOCKS.forEach((b, i) => {
    if (i === 3) held();
    const row = where(b.row);
    const part = where(b.part);
    const e = life(s, i, 4);
    ctx.save();
    ctx.translate(row.x, row.y);
    ctx.scale(k, k);
    ctx.fillStyle = '#8B8F86';
    for (let n = 0; n < 6; n++) {
      ctx.beginPath();
      ctx.arc(20 + (n % 2) * 8, 26 + Math.floor(n / 2) * 9, 2.2 * e, 0, TAU);
      ctx.fill();
    }
    rise(pen, b.name, 46, 41, s, { size: 17, font: f.body, weight: 600, color: C.ink }, i, 4);
    ctx.restore();

    ctx.save();
    ctx.translate(part.x, part.y);
    ctx.scale(k * g.scale, k * g.scale);
    if (i === 0) for (let n = 0; n < 3; n++) {
      pill(ctx, 176 + n * 146, 22, 134, 152 * life(s, n, 3), 10, C.paper);
      if (n === 0) rise(pen, 'Solutions', 26, 105, s, { size: 27, font: f.store, weight: 500, color: C.white });
    }
    if (i === 1) Object.values(INSTRUMENTS).forEach((d, n) => {
      const p = life(s, n, 7, 0.8);
      pill(ctx, 22 + n * 85, 20, 76, 78 * p, 8, C.paper);
      if (p <= 0) return;
      ctx.save();
      ctx.translate(60 + n * 85, 59);
      ctx.scale(0.56 * p, 0.56 * p);
      ctx.translate(-50, -50);
      ctx.fillStyle = C.ink;
      ctx.fill(path(d), 'evenodd');
      ctx.restore();
    });
    if (i === 2) for (let n = 0; n < 3; n++) {
      const p = life(s, n, 3);
      pill(ctx, 22 + n * 200, 22, 186, 114 * p, 8, '#3A3A38');
      ctx.fillStyle = C.paper;
      ctx.beginPath();
      ctx.moveTo(115 + n * 200 - 13 * p, 79 - 17 * p);
      ctx.lineTo(115 + n * 200 + 19 * p, 79);
      ctx.lineTo(115 + n * 200 - 13 * p, 79 + 17 * p);
      ctx.fill();
    }
    if (i === 3) {
      ctx.fillStyle = C.ink;
      for (const x of [30, 66]) {
        ctx.beginPath();
        ctx.arc(x + 14, 72, 14 * e, 0, TAU);
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(x, 72);
        ctx.quadraticCurveTo(x, 72 - 36 * e, x + 24, 72 - 36 * e);
        ctx.lineTo(x + 24, 72 - 26 * e);
        ctx.quadraticCurveTo(x + 11, 72 - 24 * e, x + 11, 72);
        ctx.fill();
      }
      for (const [y, w] of [[38, 440], [62, 400], [86, 220]]) pill(ctx, 130, y, w * e, 12, 6, C.ink);
    }
    ctx.restore();
  });
}

/* ─── Email ──────────────────────────────────────────────── */

export function printMail(pen: Pen, s: Show) {
  const { ctx, L, f } = pen;
  within(pen, L.letter, () => {
    stamp(ctx, 330 - 6.88 * 23, 143, 46, C.white, life(s));
    rise(pen, '10', 622, 272, s, { size: 62, font: f.display, weight: 800, color: C.ink, align: 'center' });
  });
}

export function printFlows(pen: Pen, s: Show) {
  const { ctx, L, f } = pen;
  const { revenue: r, names, columns, size } = flowGrid(L.tall);
  FLOW_PIECES.forEach((p, i) => {
    const b = pen.where(p);
    const e = life(s, i, 10, 0.8);
    if (e <= 0) return;
    ctx.strokeStyle = C.paper;
    ctx.lineWidth = 3.4 * L.flows.k;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(b.x, b.y + b.h * 0.06);
    ctx.lineTo(b.x + (b.w / 2) * e, b.y + b.h * 0.6 * e);
    ctx.moveTo(b.x + b.w, b.y + b.h * 0.06);
    ctx.lineTo(b.x + b.w - (b.w / 2) * e, b.y + b.h * 0.6 * e);
    ctx.stroke();
  });
  within(pen, L.flows, () => {
    rise(pen, '+282%', r.x + 28, r.y + 150, s, { size: L.tall ? 176 : 152, font: f.display, weight: 800, color: C.ink, max: r.w - 56 }, 0, 2);
    rise(pen, 'email-attributed revenue', r.x + 30, r.y + 202, s, { size: 27, font: f.body, weight: 600, color: C.ink, max: r.w - 60 }, 1, 2);
    ['Welcome', 'Abandoned cart', 'Abandoned checkout', 'Browse abandonment', 'Product cross-sells', 'Sunset'].forEach((t, i) => {
      const per = 6 / columns;
      rise(pen, t, names[0] + Math.floor(i / per) * 320, names[1] + (i % per) * size * 1.36, s, { size, font: f.body, weight: 600, color: C.deep }, i, 6);
    });
  });
}

/* ─── Results ────────────────────────────────────────────── */

export function printFunnel(pen: Pen, s: Show) {
  const { L, f } = pen;
  within(pen, L.bars, () => {
    GROWTH.forEach((g, i) => {
      const x = i * BAR.pitch;
      const top = BAR.base - (100 + g.rise) * BAR.unit;
      const count = Math.round(g.rise * life(s, i, 3));
      if (count) rise(pen, `+${count}%`, x + BAR.w * 1.5 + BAR.gap, top - 24, s, { size: 92, font: f.display, weight: 800, color: g.rise === 47 ? C.yellow : C.paper, align: 'center' });
      rise(pen, g.label, x, BAR.base + 58, s, { size: 29, font: f.body, weight: 600, color: C.paper, max: BAR.w * 2 + BAR.gap }, i, 3);
      const small = { size: 26, font: f.body, align: 'center' as const };
      rise(pen, 'Before', x + BAR.w / 2, BAR.base - 34, s, { ...small, color: C.paper }, i, 3);
      rise(pen, 'After', x + BAR.w * 1.5 + BAR.gap, BAR.base - 34, s, { ...small, weight: 600, color: C.night }, i, 3);
    });
  });
}

/** `q` swaps the label as the numeral changes */
export function printTotal(pen: Pen, s: Show, q: number) {
  const { L, f } = pen;
  within(pen, L.sum, () => {
    const o = { size: 62, font: f.display, weight: 300, color: C.deep };
    const x = 500 - 484 + 50 * (1 - q);
    rise(pen, 'TOTAL SALES', x, 40, { in: s.in, out: clamp(q * 2) }, o);
    rise(pen, 'ORDERS', x, 40, { in: clamp(q * 2 - 1), out: s.out }, o);
  });
}

export function printLockup(pen: Pen, s: Show) {
  const { ctx, L, f } = pen;
  const { lock, H, W, tall } = L;
  const { cap } = lock;
  const e = step(s.in, 1, 2);
  // The two registered marks, too fine to be pieces
  ctx.strokeStyle = ctx.fillStyle = C.paper;
  for (const [x, y] of [[1.952, 1.177], [6.915, 0.045]]) {
    ctx.lineWidth = cap * 0.008;
    ctx.beginPath();
    ctx.arc(lock.x + x * cap, lock.y + y * cap, cap * 0.045 * e, 0, TAU);
    ctx.stroke();
    ctx.textAlign = 'center';
    ctx.font = `600 ${cap * 0.062 * e}px ${f.body}`;
    if ('letterSpacing' in ctx) ctx.letterSpacing = '0px';
    if (e > 0.5) ctx.fillText('R', lock.x + x * cap, lock.y + (y + 0.022) * cap);
  }
  const size = tall ? Math.min(W * 0.1, H * 0.05) : Math.min(W * 0.032, H * 0.06);
  const y = lock.y + cap * 1.3 + size * (tall ? 2.6 : 2.4);
  rise(pen, 'KEYLEAVES.COM', W / 2, y, s, { size, font: f.display, weight: 300, color: C.paper, align: 'center', spacing: 0.02 }, 1, 2);
}
