import { mix, morph, toLab, trace, type Morph } from './morph';
import { C, PIECES, keys, layout, type Key, type Layout, type Piece } from './scenes';
import { printApps, printBackCard, printBadge, printFilm, printLockup, printPalette, printSheet, printSlate, printType, type Fonts, type Show } from './prints';

const clamp = (v: number) => Math.min(1, Math.max(0, v));
const glide = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
/** The clapper drops fast, bounces once and settles */
const snap = (t: number) => (t < 0.6 ? (t / 0.6) ** 2.4 : 1 - Math.sin(((t - 0.6) / 0.4) * Math.PI) * 0.09);

/** How much of a move is spent letting the pieces set off one after another */
const STAGGER = 0.3;

/** Between white and a dark colour lies grey, which isn't in the palette. Those mixes pass through periwinkle instead. */
const VIA = toLab(C.periDark);
const crosses = (a: number, b: number) => Math.max(a, b) > 0.93 && Math.min(a, b) < 0.5;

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
        step.morphs[p] = morph(a.shape, b.shape, b.spin, b.pivot);
        step.labs[p] = [toLab(a.fill), toLab(b.fill)];
      }
      return step;
    });
  }

  /** Progress (0 to 1) at which each scene stands still, for jumping to it or drawing it as a picture */
  rests() {
    const out = new Map<string, number>();
    // Late in the stay, when everything is printed. The first of two film beats is only the way in.
    for (const b of this.beats) out.set(b.id, (b.arrive + (b.leave - b.arrive) * 0.85) / this.total);
    const film = this.beats.filter((b) => b.id === 'film');
    if (film.length > 1) out.set('film', (film[1].start + film[1].move * 0.5) / this.total);
    return out;
  }

  private show(first: Beat, last = first): Show {
    const t = this.t;
    return {
      in: clamp((t - (first.arrive - 0.16)) / 0.34),
      out: last === this.beats[this.beats.length - 1] ? 0 : clamp((t - last.leave) / 0.16),
      stay: clamp((t - first.arrive) / Math.max(0.001, last.leave - first.arrive)),
    };
  }

  private t = 0;

  copy(progress: number): CopyState[] {
    this.t = clamp(progress) * this.total;
    const out: CopyState[] = [];
    this.beats.forEach((b) => {
      if (b.copy < 0) return;
      const seen = out[b.copy];
      const s = this.show(this.beats.find((x) => x.copy === b.copy)!, b);
      if (seen) seen.out = s.out;
      else out[b.copy] = { index: b.copy, in: b === this.beats[0] ? 1 : s.in, out: s.out };
    });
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
    let i = this.steps.findIndex((_, n) => t < this.beats[n + 1].start + this.beats[n + 1].move + this.beats[n + 1].hold);
    if (i < 0) i = this.steps.length - 1;
    const step = this.steps[i];
    const to = this.beats[i + 1];
    const raw = clamp((t - to.start) / to.move);

    ctx.fillStyle = C.ink;
    ctx.fillRect(0, 0, L.W, L.H);
    const on = (id: string) => {
      const all = this.beats.filter((b) => b.id === id);
      const s = this.show(all[0], all[all.length - 1]);
      return s.in > 0 && s.out < 1 ? s : null;
    };
    const apps = on('apps');

    for (const p of step.order) {
      const s = to.state[p];
      let k: number;
      if (to.ease === 'linear') k = raw;
      else if (to.ease === 'snap') k = snap(raw);
      else k = glide(clamp((raw - (s.wait ?? 0) * STAGGER) / (1 - STAGGER)));
      const [a, b] = step.labs[p];
      ctx.fillStyle = to.state[p].fill === this.beats[i].state[p].fill ? s.fill : mix(a, b, clamp(k), crosses(a[0], b[0]) ? VIA : undefined);
      ctx.beginPath();
      trace(ctx, step.morphs[p], k, s.bend);
      ctx.fill();
      if (apps && p === 'ring') printBackCard(ctx, L, apps, f);
    }

    let s;
    if ((s = on('badge'))) printBadge(ctx, L, s, f);
    if ((s = on('colour'))) printPalette(ctx, L, s, f);
    if ((s = on('type'))) printType(ctx, L, s, f);
    if ((s = on('slate'))) printSlate(ctx, L, s, f);
    if ((s = on('film'))) {
      const run = this.beats.filter((b) => b.id === 'film')[1];
      const q = clamp((t - run.start) / run.move);
      printFilm(ctx, L, s, L.film.from + (L.film.to - L.film.from) * q);
    }
    if ((s = on('teams'))) printSheet(ctx, L, s, f);
    if (apps) printApps(ctx, L, apps, f);
    if ((s = on('lockup'))) printLockup(ctx, L, s);
  }
}
