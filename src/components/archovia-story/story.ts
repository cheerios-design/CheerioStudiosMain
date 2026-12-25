import { mix, morph, toLab, trace, type Morph } from '../brand-story/morph';
import { C, PIECES, keys, layout, type Key, type Layout, type Piece } from './scenes';
import {
  printApps, printFloors, printHouse, printLine, printLockup, printMark, printPalette, printPlan, printSheets, printType,
  underMark, underTower, type Fonts, type Show,
} from './prints';

const clamp = (v: number) => Math.min(1, Math.max(0, v));
const glide = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);

/** How much of a move is spent letting the pieces set off one after another */
const STAGGER = 0.3;

type Step = { morphs: Record<Piece, Morph>; labs: Record<Piece, [ReturnType<typeof toLab>, ReturnType<typeof toLab>]>; order: Piece[] };
type Beat = Key & { start: number; arrive: number; leave: number };

/** How far each scene's words have come in and gone out, 0 to 1 */
export type CopyState = { index: number; in: number; out: number };

/** Total scroll in the story's own units. Only the holds and moves in scenes.ts change it. */
export class Story {
  private L!: Layout;
  private beats: Beat[] = [];
  private steps: Step[] = [];
  private total = 1;
  private t = 0;

  constructor(private fonts: Fonts) {}

  /** Measure everything for a stage of this size */
  resize(W: number, H: number) {
    this.L = layout(W, H);
    let t = 0;
    this.beats = keys(this.L).map((k) => {
      const start = t;
      const arrive = start + k.move;
      const leave = arrive + k.hold;
      t = leave;
      return { ...k, start, arrive, leave };
    });
    this.total = t;
    this.steps = this.beats.slice(1).map((to, i) => {
      const from = this.beats[i];
      const step = { morphs: {}, labs: {}, order: [...PIECES].sort((a, b) => to.state[a].z - to.state[b].z) } as Step;
      for (const p of PIECES) {
        const a = from.state[p];
        const b = to.state[p];
        step.morphs[p] = morph(a.shape, b.shape, b.spin);
        step.labs[p] = [toLab(a.fill), toLab(b.fill)];
      }
      return step;
    });
  }

  /** Progress (0 to 1) at which each scene stands still with everything printed */
  rests() {
    return new Map(this.beats.map((b) => [b.id, (b.arrive + (b.leave - b.arrive) * 0.9) / this.total]));
  }

  private show(first: Beat, last = first): Show {
    const t = this.t;
    return {
      in: clamp((t - (first.arrive - 0.16)) / 0.34),
      out: last === this.beats[this.beats.length - 1] ? 0 : clamp((t - last.leave) / 0.16),
      stay: clamp((t - first.arrive) / Math.max(0.001, last.leave - first.arrive)),
    };
  }

  copy(progress: number): CopyState[] {
    this.t = clamp(progress) * this.total;
    const out: CopyState[] = [];
    for (const b of this.beats) {
      if (b.copy < 0) continue;
      const s = this.show(this.beats.find((x) => x.copy === b.copy)!, b);
      out[b.copy] = { index: b.copy, in: b.copy === 0 ? 1 : s.in, out: s.out };
    }
    return out;
  }

  /** How far the closing scene has printed, for the link under it */
  end(progress: number) {
    this.t = clamp(progress) * this.total;
    return this.show(this.beats[this.beats.length - 1]).in;
  }

  draw(ctx: CanvasRenderingContext2D, progress: number) {
    const { L, fonts: f } = this;
    const t = (this.t = clamp(progress) * this.total);
    let i = this.steps.findIndex((_, n) => t < this.beats[n + 1].leave);
    if (i < 0) i = this.steps.length - 1;
    const step = this.steps[i];
    const from = this.beats[i];
    const to = this.beats[i + 1];
    const raw = clamp((t - to.start) / to.move);

    ctx.fillStyle = C.ink;
    ctx.fillRect(0, 0, L.W, L.H);
    /** Runs `fn` while any of these scenes is on */
    const on = (ids: string[], fn: (s: Show) => void) => {
      const all = this.beats.filter((b) => ids.includes(b.id));
      const s = this.show(all[0], all[all.length - 1]);
      if (s.in > 0 && s.out < 1) fn(s);
    };

    let under = false;
    for (const p of step.order) {
      const s = to.state[p];
      if (!under && s.z >= 1) {
        under = true;
        on(['axon', 'floors'], (v) => underTower(ctx, L, v));
        on(['mark'], (v) => underMark(ctx, L, v));
      }
      const k = glide(clamp((raw - (s.wait ?? 0) * STAGGER) / (1 - STAGGER)));
      if (p === 'ground') {
        // A new ground wipes up from the bottom, like the page curtain on the client's website. A fade would pass through grey.
        ctx.fillStyle = from.state[p].fill;
        ctx.fillRect(0, 0, L.W, L.H);
        ctx.fillStyle = s.fill;
        ctx.fillRect(0, L.H * (1 - k), L.W, L.H);
        continue;
      }
      const [a, b] = step.labs[p];
      ctx.fillStyle = s.fill === from.state[p].fill ? s.fill : mix(a, b, k);
      ctx.beginPath();
      trace(ctx, step.morphs[p], k, s.bend);
      ctx.fill();
      const seal = (from.state[p].seal ? 1 - k : 0) + (s.seal ? k : 0);
      if (seal > 0.01) {
        ctx.strokeStyle = ctx.fillStyle;
        ctx.lineWidth = seal * 1.4;
        ctx.lineJoin = 'round';
        ctx.stroke();
      }
    }

    on(['line'], (s) => printLine(ctx, L, s, f));
    on(['house'], (s) => printHouse(ctx, L, s, f));
    on(['floors'], (s) => printFloors(ctx, L, s, f));
    on(['mark'], (s) => printMark(ctx, L, s, f));
    on(['colour'], (s) => printPalette(ctx, L, s, f));
    on(['type'], (s) => printType(ctx, L, s, f));
    on(['plan'], (s) => printPlan(ctx, L, s, f));
    on(['sheets'], (s) => printSheets(ctx, L, s, f));
    on(['apps'], (s) => printApps(ctx, L, s, f));
    on(['lockup'], (s) => printLockup(ctx, L, s));
  }
}
