'use client';

import { createContext, useContext, useEffect, useMemo, useRef, useState, useSyncExternalStore, type RefObject } from 'react';
import { motion, useMotionValue, useMotionValueEvent, useScroll, useTransform, type MotionValue } from 'framer-motion';
import { useLenis } from '../SmoothScroll';
import { chapterDomId, type ChapterMeta } from './Chapter';

/** Must match the `strip` variant in globals.css, which does all of the layout */
const STRIP_QUERY = '(min-width: 1024px) and (min-height: 600px) and (hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)';

/** Pixels moved sideways per pixel scrolled. Above 1 so a long case study doesn't take forever. */
export const SPEED = 1.4;

const subscribe = (cb: () => void) => {
  const mq = window.matchMedia(STRIP_QUERY);
  mq.addEventListener('change', cb);
  return () => mq.removeEventListener('change', cb);
};

/** True when the case study is laid out sideways */
const useIsStrip = () => useSyncExternalStore(subscribe, () => window.matchMedia(STRIP_QUERY).matches, () => false);

type Span = { left: number; width: number };
type StripState = {
  active: boolean;
  /** Pixels travelled sideways, 0 to `travel` */
  pos: MotionValue<number>;
  /** Bumped on every re-measure */
  travel: number;
};

const StripContext = createContext<StripState | null>(null);
export const useStrip = () => useContext(StripContext);

const clamp = (v: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));

/**
 * 0 → 1 as an element passes through the screen, whichever way the page moves.
 * Vertical pages use `offset`; in the strip it runs from the element's left edge
 * reaching `enter` to its right edge reaching `leave` (fractions of the screen width).
 */
export function usePass(
  ref: RefObject<HTMLElement | null>,
  { offset, enter = 1, leave = 0 }: { offset: NonNullable<Parameters<typeof useScroll>[0]>['offset']; enter?: number; leave?: number },
) {
  const strip = useStrip();
  const active = !!strip?.active;
  const pos = strip?.pos;
  const travel = strip?.travel;
  const out = useMotionValue(0);
  const { scrollYProgress } = useScroll({ target: ref, offset });

  useMotionValueEvent(scrollYProgress, 'change', (v) => {
    if (!active) out.set(v);
  });

  useEffect(() => {
    const el = ref.current;
    if (!active || !pos || !el) return;
    const vw = document.documentElement.clientWidth;
    const rect = el.getBoundingClientRect();
    const base = rect.left + pos.get();
    const run = (enter - leave) * vw + rect.width;
    const update = (p: number) => out.set(clamp((enter * vw - (base - p)) / run));
    update(pos.get());
    return pos.on('change', update);
  }, [active, pos, travel, ref, enter, leave, out]);

  return out;
}

function Segment({ chapter, span, pos, vw, on, go }: { chapter: ChapterMeta; span: Span; pos: MotionValue<number>; vw: number; on: boolean; go: () => void }) {
  const fill = useTransform(pos, (p) => clamp((p + vw * 0.5 - span.left) / Math.max(1, span.width)));
  return (
    <li className="min-w-0 flex-1">
      <a
        href={`#${chapterDomId(chapter.id)}`}
        aria-current={on ? 'true' : undefined}
        onClick={(e) => {
          e.preventDefault();
          go();
        }}
        className={`group block pb-6 pt-3 transition-colors duration-300 ${on ? 'text-lime' : 'text-mute hover:text-paper'}`}
      >
        <span className="relative mb-3 block h-0.5 overflow-hidden rounded-full bg-ink-3" aria-hidden>
          <motion.span className="absolute inset-0 origin-left bg-lime" style={{ scaleX: fill }} />
        </span>
        <span className="label block truncate">
          {chapter.label}
        </span>
      </a>
    </li>
  );
}

/**
 * Lays a case study out sideways on desktops: the page still scrolls down, but the content
 * is pinned and slides left as it does. Everywhere else (touch, small
 * screens, reduced motion) this is an ordinary vertical page and does nothing.
 */
export default function Strip({
  title,
  chapters,
  bar,
  back,
  children,
}: {
  /** Pinned at the top left once the big title has gone past */
  title: string;
  chapters: ChapterMeta[];
  /** Logo and back link, on screen the whole way */
  bar: React.ReactNode;
  back: React.ReactNode;
  children: React.ReactNode;
}) {
  const active = useIsStrip();
  const lenis = useLenis();
  const sectionRef = useRef<HTMLElement>(null);
  const viewRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);

  const { scrollY } = useScroll();
  const pos = useMotionValue(0);
  const x = useTransform(pos, (p) => -p);
  const [layout, setLayout] = useState<{ travel: number; vw: number; spans: Span[] }>({ travel: 0, vw: 1, spans: [] });
  const { travel, vw, spans } = layout;
  const [current, setCurrent] = useState(-1);

  useEffect(() => {
    const track = trackRef.current;
    if (!active || !track) return;
    const measure = () => {
      const width = document.documentElement.clientWidth;
      const origin = track.getBoundingClientRect().left;
      setLayout({
        vw: width,
        travel: Math.max(0, Math.round(track.scrollWidth - width)),
        spans: chapters.map((c) => {
          const r = document.getElementById(chapterDomId(c.id))?.getBoundingClientRect();
          return { left: r ? r.left - origin : 0, width: r?.width ?? 0 };
        }),
      });
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(track);
    window.addEventListener('resize', measure);
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, [active, chapters]);

  // The page's own scroll position is the only source of truth
  const sync = (y: number) => {
    const p = active ? clamp((y - (sectionRef.current?.offsetTop ?? 0)) * SPEED, 0, travel) : 0;
    pos.set(p);
    let c = -1;
    spans.forEach((s, i) => {
      if (s.left <= p + vw * 0.5) c = i;
    });
    setCurrent(c);
  };
  useMotionValueEvent(scrollY, 'change', sync);
  useEffect(() => {
    sync(window.scrollY);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active, layout]);

  const scrollTo = (p: number, smooth = true) => {
    const y = (sectionRef.current?.offsetTop ?? 0) + clamp(p, 0, travel) / SPEED;
    if (lenis) lenis.scrollTo(y, smooth ? { duration: 1.4 } : { immediate: true, force: true });
    else window.scrollTo({ top: y });
  };
  const scrollToRef = useRef(scrollTo);
  useEffect(() => {
    scrollToRef.current = scrollTo;
  });

  // A link straight to a chapter (#ch-story) can only be followed once the strip has been measured
  const followedHash = useRef(false);
  useEffect(() => {
    if (!travel || followedHash.current) return;
    followedHash.current = true;
    const i = chapters.findIndex((c) => `#${chapterDomId(c.id)}` === window.location.hash);
    if (i >= 0) window.scrollTo({ top: (sectionRef.current?.offsetTop ?? 0) + spans[i].left / SPEED, behavior: 'instant' });
  }, [travel, chapters, spans]);

  useEffect(() => {
    const view = viewRef.current;
    const track = trackRef.current;
    if (!active || !view || !track) return;

    // Tabbing to something off screen, find-in-page and #links make the browser scroll the
    // clipped box itself. Hand that movement to the page so the two never drift apart.
    const onScroll = () => {
      const d = view.scrollLeft;
      view.scrollLeft = 0;
      view.scrollTop = 0;
      if (d) scrollToRef.current(pos.get() + d, false);
    };

    // The browser can't do that for things already gone past on the left, so tabbing backwards is on us
    const onFocus = (e: FocusEvent) => {
      const el = e.target as HTMLElement;
      if (!el.matches(':focus-visible')) return;
      requestAnimationFrame(() => {
        const { left } = el.getBoundingClientRect();
        if (left < 0) scrollToRef.current(pos.get() + left - window.innerWidth * 0.2, false);
      });
    };

    // Sideways trackpad swipes move the strip too (and never trigger the browser's back gesture)
    const onWheel = (e: WheelEvent) => {
      if (e.ctrlKey || Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
      e.preventDefault();
      e.stopPropagation();
      if (lenis?.isStopped) return;
      if (lenis) lenis.scrollTo(lenis.targetScroll + e.deltaX / SPEED, { programmatic: false, lerp: 0.12 });
      else window.scrollBy(0, e.deltaX / SPEED);
    };

    const onKey = (e: KeyboardEvent) => {
      if ((e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') || e.metaKey || e.ctrlKey || e.altKey || e.shiftKey) return;
      if ((e.target as HTMLElement).closest?.('input, textarea, select, [role="tab"], [role="dialog"]') || lenis?.isStopped) return;
      e.preventDefault();
      scrollToRef.current(pos.get() + (e.key === 'ArrowRight' ? 0.6 : -0.6) * window.innerWidth);
    };

    view.addEventListener('scroll', onScroll);
    track.addEventListener('focusin', onFocus);
    view.addEventListener('wheel', onWheel, { passive: false });
    window.addEventListener('keydown', onKey);
    onScroll();

    // Lazy images only look ahead vertically, so load the strip's once the page has settled
    const eager = () => view.querySelectorAll('img[loading="lazy"]').forEach((img) => img.setAttribute('loading', 'eager'));
    const timer = window.setTimeout(eager, 1200);
    return () => {
      view.removeEventListener('scroll', onScroll);
      track.removeEventListener('focusin', onFocus);
      view.removeEventListener('wheel', onWheel);
      window.removeEventListener('keydown', onKey);
      window.clearTimeout(timer);
    };
  }, [active, lenis, pos]);

  const state = useMemo(() => ({ active, pos, travel }), [active, pos, travel]);

  const first = spans[0]?.left ?? Infinity;
  const titleOpacity = useTransform(pos, (p) => clamp((p - (first - vw * 0.45)) / (vw * 0.2)));
  // The last screen is solid lime: clear the bar and the chapter index out of its way
  const chrome = useTransform(pos, (p) => (travel ? 1 - clamp((p - (travel - vw * 1.05)) / (vw * 0.18)) : 1));
  const chromeVisibility = useTransform(chrome, (o) => (o < 0.05 ? 'hidden' : 'visible'));

  return (
    <StripContext.Provider value={state}>
      <section
        ref={sectionRef}
        className="relative"
        style={active ? { height: `calc(100vh + ${travel / SPEED}px)`, ['--strip-vw' as string]: `${vw}px` } : undefined}
      >
        <div
          ref={viewRef}
          className={`relative strip:sticky strip:top-0 strip:h-screen strip:[scrollbar-width:none] ${active ? 'strip:overflow-hidden' : 'strip:overflow-x-auto strip:overflow-y-hidden'}`}
        >
          <motion.div className="absolute inset-x-0 top-0 z-20" style={{ opacity: chrome, visibility: chromeVisibility }}>
            <div className="mx-auto flex max-w-[1440px] items-center justify-between px-5 pt-6 sm:px-8 strip:max-w-none strip:px-10 strip:pt-9">
              <div className="flex items-center gap-5">
                {bar}
                <motion.span className="label hidden text-lime strip:block" style={{ opacity: titleOpacity }} aria-hidden>
                  {title}
                </motion.span>
              </div>
              {back}
            </div>
          </motion.div>

          <motion.div ref={trackRef} style={{ x }} className="strip:flex strip:h-full strip:w-max strip:will-change-transform">
            {children}
          </motion.div>

          <motion.nav
            aria-label="Chapters"
            className="absolute inset-x-0 bottom-0 z-20 hidden px-10 strip:block"
            style={{ opacity: chrome, visibility: chromeVisibility }}
          >
            <ol className="flex gap-4">
              {chapters.map((c, i) => (
                <Segment
                  key={c.id}
                  chapter={c}
                  span={spans[i] ?? { left: Infinity, width: 1 }}
                  pos={pos}
                  vw={vw}
                  on={i === current}
                  go={() => scrollTo(spans[i]?.left ?? 0)}
                />
              ))}
            </ol>
          </motion.nav>
        </div>
      </section>
    </StripContext.Provider>
  );
}
