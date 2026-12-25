import { mix, morph, toLab, trace, type Morph, type Shape } from '../brand-story/morph';
import { PIECES, keys, layout, type Box, type Key, type Layout, type Piece } from './scenes';
import {
  printEditor, printFlows, printFunnel, printHorn, printInstrument, printLockup, printMail, printNewStore, printOldStore,
  printPages, printPhone, printPhoneBack, printProduct, printShelf, printTotal, type Fonts, type Pen, type Photos, type Show,
} from './prints';

const clamp = (v: number) => Math.min(1, Math.max(0, v));
const glide = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);

/** How much of a move is spent letting the pieces set off one after another */
const STAGGER = 0.3;

/** Between off-white and a dark colour lies grey, which isn't in the palette. Those mixes pass through green instead. */
const VIA = toLab('#4E9A76');
const crosses = (a: number, b: number) => Math.max(a, b) > 0.93 && Math.min(a, b) < 0.55;

const bounds = (s: Shape): Box => {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const [x, y] of s[0]) {
    x0 = Math.min(x0, x);
    x1 = Math.max(x1, x);
    y0 = Math.min(y0, y);
    y1 = Math.max(y1, y);
  }
  return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
};

type Lab = ReturnType<typeof toLab>;
type Step = { morphs: Record<Piece, Morph>; labs: Record<Piece, [Lab, Lab]>; boxes: Record<Piece, [Box, Box]>; order: Piece[] };
type Beat = Key & { start: number; arrive: number; leave: number };

/** How far each scene's words have come in and gone out, 0 to 1 */
export type CopyState = { index: number; in: number; out: number };

/** Total scroll in the story's own units. Only the holds and moves in scenes.ts change it. */
export class Story {
  private L!: Layout;
  private beats: Beat[] = [];
  private steps: (Step | undefined)[] = [];
  private total = 1;
  private t = 0;

  constructor(private fonts: Fonts, private photos: Photos) {}

  /** Measure everything for a stage of this size */
  resize(W: number, H: number) {
    this.L = layout(W, H);
    let t = 0;
    this.beats = keys(this.L).map((k) => {
      const start = t;
      const arrive = start + k.move;
      t = arrive + k.hold;
      return { ...k, start, arrive, leave: t };
    });
    this.total = t;
    this.steps = [];
  }

  /** The way from beat `i` to the next, worked out the first time it is needed */
  private step(i: number): Step {
    const ready = this.steps[i];
    if (ready) return ready;
    const from = this.beats[i];
    const to = this.beats[i + 1];
    const step = { morphs: {}, labs: {}, boxes: {}, order: [...PIECES].sort((a, b) => to.state[a].z - to.state[b].z) } as Step;
    for (const p of PIECES) {
      const a = from.state[p];
      const b = to.state[p];
      step.morphs[p] = morph(a.shape, b.shape, b.spin);
      step.labs[p] = [toLab(a.fill), toLab(b.fill)];
      step.boxes[p] = [bounds(a.shape), bounds(b.shape)];
    }
    return (this.steps[i] = step);
  }

  /** Progress (0 to 1) at which each scene stands still, one per block of words plus the closing logo */
  rests() {
    const out: number[] = [];
    for (const b of this.beats) out[b.copy < 0 ? out.length : b.copy] = (b.arrive + (b.leave - b.arrive) * 0.85) / this.total;
    return out;
  }

  private show(first: Beat, last = first): Show {
    const { t } = this;
    return {
      in: clamp((t - (first.arrive - 0.16)) / 0.34),
      out: last === this.beats[this.beats.length - 1] ? 0 : clamp((t - last.leave) / 0.16),
    };
  }

  copy(progress: number): CopyState[] {
    this.t = clamp(progress) * this.total;
    const out: CopyState[] = [];
    this.beats.forEach((b) => {
      if (b.copy < 0) return;
      const seen = out[b.copy];
      const s = this.show(b);
      if (seen) seen.out = s.out;
      else out[b.copy] = { index: b.copy, in: b === this.beats[0] ? 1 : s.in, out: s.out };
    });
    return out;
  }

  draw(ctx: CanvasRenderingContext2D, progress: number) {
    const { L, beats } = this;
    const t = (this.t = clamp(progress) * this.total);
    let i = beats.findIndex((b, n) => n > 0 && t < b.leave) - 1;
    if (i < 0) i = beats.length - 2;
    const step = this.step(i);
    const to = beats[i + 1];
    const raw = clamp((t - to.start) / to.move);
    const k = (p: Piece) => glide(clamp((raw - (to.state[p].wait ?? 0) * STAGGER) / (1 - STAGGER)));

    const pen: Pen = {
      ctx, L, f: this.fonts, photos: this.photos,
      where: (p) => {
        const [a, b] = step.boxes[p];
        const q = k(p);
        const at = (m: 'x' | 'y' | 'w' | 'h') => a[m] + (b[m] - a[m]) * q;
        const w = at('w');
        const h = at('h');
        // Same curve as `trace`
        const dx = b.x + b.w / 2 - a.x - a.w / 2;
        const dy = b.y + b.h / 2 - a.y - a.h / 2;
        const arc = Math.sin(q * Math.PI) * (to.state[p].bend ?? 0);
        return { w, h, x: at('x') - dy * arc, y: at('y') + dx * arc };
      },
    };
    /** All beats with this id, or only the one named */
    const on = (id: string, copy?: number) => {
      const all = beats.filter((b) => b.id === id && (copy === undefined || b.copy === copy));
      const s = this.show(all[0], all[all.length - 1]);
      return s.in > 0 && s.out < 1 ? s : null;
    };
    /** Progress of a scene's second move */
    const second = (id: string) => {
      const b = beats.filter((x) => x.id === id)[1];
      return glide(clamp((t - b.start) / b.move));
    };

    const phone = on('phone');
    const editor = on('editor');
    const store = on('store');
    const late: Partial<Record<Piece, () => void>> = {};
    for (const p of step.order) {
      if (phone && p === 'L') printPhoneBack(pen, phone);
      const a = beats[i].state[p];
      const b = to.state[p];
      const q = k(p);
      const [la, lb] = step.labs[p];
      const fill = a.fill === b.fill ? b.fill : mix(la, lb, q, crosses(la[0], lb[0]) ? VIA : undefined);
      const paint = () => {
        ctx.fillStyle = fill;
        ctx.beginPath();
        trace(ctx, step.morphs[p], q, b.bend);
        ctx.fill();
      };
      // In the editor, the dragged pieces and the pointer go over the text on the rows
      if (editor && (p === 'leaf' || p === 'E2' || p === 'S')) late[p] = paint;
      else paint();
      if (store) printInstrument(pen, store, p);
    }

    let s;
    if ((s = on('horn'))) printHorn(pen, s);
    if ((s = on('store', 2))) printOldStore(pen, s);
    if ((s = on('store', 3))) printNewStore(pen, s);
    if ((s = on('shelf'))) printShelf(pen, s);
    if (phone) printPhone(pen, phone);
    if ((s = on('product'))) printProduct(pen, s, second('product'));
    if ((s = on('pages'))) printPages(pen, s);
    if (editor) printEditor(pen, editor, () => (late.E2?.(), late.S?.()));
    late.leaf?.();
    if ((s = on('mail'))) printMail(pen, s);
    if ((s = on('flows'))) printFlows(pen, s);
    if ((s = on('funnel'))) printFunnel(pen, s);
    if ((s = on('total'))) printTotal(pen, s, second('total'));
    if ((s = on('lockup'))) printLockup(pen, s);
  }
}
