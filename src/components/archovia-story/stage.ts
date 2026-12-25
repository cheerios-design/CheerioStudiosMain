import { Story } from './story';
import type { Fonts } from './prints';

const ease = (t: number) => 1 - (1 - t) ** 3;

/** Fonts used on the canvas have to be asked for by name; the sample covers the Turkish letters */
export const loadFonts = (f: Fonts) =>
  Promise.all([
    ['700 40px ' + f.display], ['500 40px ' + f.display], ['400 20px ' + f.mono], ['500 20px ' + f.mono], ['500 20px ' + f.body], ['italic 400 20px ' + f.serif],
  ].map(([font]) => document.fonts.load(font, 'AaİıĞğŞşÇçÜüÖö'))).catch(() => undefined);

function fit(canvas: HTMLCanvasElement) {
  const W = canvas.clientWidth;
  const H = canvas.clientHeight;
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = Math.round(W * dpr);
  canvas.height = Math.round(H * dpr);
  const ctx = canvas.getContext('2d');
  ctx?.setTransform(canvas.width / W, 0, 0, canvas.height / H, 0, 0);
  return { ctx, W, H };
}

/**
 * Runs the story inside `root`, which holds a canvas and one [data-copy] block per scene.
 * Call `set` with the scroll progress; it only draws when something has changed.
 */
export class Stage {
  private story: Story;
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D | null = null;
  private copies: HTMLElement[][];
  private end: HTMLElement[];
  private ro: ResizeObserver;
  private raf = 0;
  private last = 0;
  private target = 0;
  private now = 0;
  private alive = true;

  constructor(root: HTMLElement, fonts: Fonts, private smooth = 0.09) {
    this.story = new Story(fonts);
    this.canvas = root.querySelector('canvas')!;
    this.copies = [...root.querySelectorAll<HTMLElement>('[data-copy]')].map((c) => [...c.querySelectorAll<HTMLElement>('[data-rise]')]);
    this.end = [...root.querySelectorAll<HTMLElement>('[data-end] [data-rise]')];
    this.ro = new ResizeObserver(() => this.resize());
    this.ro.observe(this.canvas);
    loadFonts(fonts).then(() => this.alive && this.paint());
  }

  private resize() {
    const { ctx, W, H } = fit(this.canvas);
    if (!W || !H) return;
    this.ctx = ctx;
    this.story.resize(W, H);
    this.paint();
  }

  set(progress: number, jump = false) {
    this.target = Math.min(1, Math.max(0, progress));
    if (jump) this.now = this.target;
    if (!this.raf) {
      this.last = performance.now();
      this.raf = requestAnimationFrame(this.tick);
    }
  }

  private tick = (time: number) => {
    const dt = Math.min(0.1, Math.max(0, (time - this.last) / 1000));
    this.last = time;
    const gap = this.target - this.now;
    const done = Math.abs(gap) < 0.00004;
    this.now = done ? this.target : this.now + gap * (1 - Math.exp(-dt / this.smooth));
    this.paint();
    this.raf = done || !this.alive ? 0 : requestAnimationFrame(this.tick);
  };

  private paint() {
    if (!this.ctx) return;
    this.story.draw(this.ctx, this.now);
    for (const { index, in: a, out: b } of this.story.copy(this.now)) {
      const lines = this.copies[index];
      lines?.forEach((el, i) => {
        const wait = (i / Math.max(1, lines.length)) * 0.45;
        const rise = 1 - ease(Math.min(1, Math.max(0, (a - wait) / 0.55)));
        const leave = ease(Math.min(1, Math.max(0, (b - wait * 0.6) / 0.7)));
        el.style.transform = `translateY(${((rise - leave) * 104).toFixed(2)}%)`;
      });
    }
    const p = ease(Math.min(1, Math.max(0, (this.story.end(this.now) - 0.5) / 0.5)));
    this.end.forEach((el) => (el.style.transform = `translateY(${((1 - p) * 104).toFixed(2)}%)`));
  }

  destroy() {
    this.alive = false;
    cancelAnimationFrame(this.raf);
    this.ro.disconnect();
  }
}

/** One scene as a still picture, for people who prefer less motion */
export function still(canvas: HTMLCanvasElement, id: string, fonts: Fonts) {
  const story = new Story(fonts);
  const paint = () => {
    const { ctx, W, H } = fit(canvas);
    if (!ctx || !W || !H) return;
    story.resize(W, H);
    story.draw(ctx, story.rests().get(id) ?? 0);
  };
  const ro = new ResizeObserver(paint);
  ro.observe(canvas);
  loadFonts(fonts).then(paint);
  return () => ro.disconnect();
}
