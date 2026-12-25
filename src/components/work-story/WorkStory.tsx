'use client';

import { useEffect, useRef, useSyncExternalStore } from 'react';
import { motion, useMotionValueEvent, useTransform } from 'framer-motion';
import { Barlow_Condensed, Work_Sans } from 'next/font/google';
import { chapterDomId, type ChapterMeta } from '../case-study/Chapter';
import { usePass, useStrip } from '../case-study/Strip';
import { COPY, type SceneCopy } from './copy';
import { Stage, still } from './stage';
import './work-story.css';

// The client's typefaces: Barlow Condensed for titles, Work Sans inside the store. Inter, their body face, is already the site's.
const barlow = Barlow_Condensed({ weight: ['300', '800'], subsets: ['latin'] });
const work = Work_Sans({ weight: ['500', '600'], subsets: ['latin'] });

/** Screens of scrolling the whole story takes */
const SCREENS = 14;

const DIR = '/assets/projects/key-leaves/story';
const PHOTOS = {
  rest: `${DIR}/thumb-rest.webp`,
  banana: `${DIR}/barinana.webp`,
  prop: `${DIR}/key-props.webp`,
  old0: `${DIR}/old-home-1.webp`,
  old1: `${DIR}/old-home-2.webp`,
  old2: `${DIR}/old-home-3.webp`,
};

/** The canvas needs real family names, and next/font only reveals Inter's through the CSS variable */
const fontsFor = (el: HTMLElement) => ({
  display: barlow.style.fontFamily,
  store: work.style.fontFamily,
  body: getComputedStyle(el).getPropertyValue('--font-inter').trim() || 'sans-serif',
});

const FACES = { ['--ws-display' as string]: barlow.style.fontFamily, ['--ws-body' as string]: 'var(--font-inter), sans-serif' };

function Words({ copy }: { copy: SceneCopy }) {
  return (
    <div className="ws-copy" data-copy data-on={copy.on}>
      <h3>
        {copy.heading.map((line, i) => (
          <span key={i} className="ws-slot">
            <span data-rise className={line.bold ? 'ws-bold' : undefined}>
              {line.words.map((w) => (w.hot ? <span key={w.text} className="ws-hot">{w.text}</span> : w.text))}
            </span>{' '}
          </span>
        ))}
      </h3>
      <div className="ws-slot">
        <p data-rise>{copy.body}</p>
      </div>
      {copy.note && (
        <div className="ws-slot">
          <p data-rise className="ws-note">{copy.note}</p>
        </div>
      )}
    </div>
  );
}

/** Scroll-driven: the letters and leaves of the client's logo reshape themselves into everything we did */
function Moving({ meta }: { meta: ChapterMeta }) {
  const section = useRef<HTMLElement>(null);
  const root = useRef<HTMLDivElement>(null);
  const stage = useRef<Stage | null>(null);
  const strip = useStrip()?.active;

  // 0 when the stage fills the screen, 1 when it is about to leave. In between it stays put.
  const progress = usePass(section, { offset: ['start start', 'end end'], enter: 0, leave: 1 });
  // Sticky holds it on vertical pages. In the strip the track moves sideways, so push back by the same amount.
  const x = useTransform(progress, (p) => {
    const el = section.current;
    return strip && el && root.current ? p * (el.offsetWidth - root.current.offsetWidth) : 0;
  });

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const s = new Stage(el, fontsFor(el), PHOTOS);
    stage.current = s;
    s.set(progress.get(), true);
    return () => {
      s.destroy();
      stage.current = null;
    };
  }, [progress]);
  useMotionValueEvent(progress, 'change', (v) => stage.current?.set(v));

  return (
    <section
      ref={section}
      id={chapterDomId(meta.id)}
      aria-labelledby={`${chapterDomId(meta.id)}-h`}
      className="relative h-[calc(var(--screens)*100svh)] strip:h-full strip:w-[calc(var(--strip-vw,100vw)+var(--screens)*140vh)] strip:shrink-0"
      style={{ ['--screens' as string]: SCREENS, ...FACES }}
    >
      <h2 id={`${chapterDomId(meta.id)}-h`} className="sr-only">
        What we did
      </h2>
      {/* In the strip it sits between the page's top bar and its chapter index, like a letterboxed film */}
      <motion.div ref={root} style={{ x }} className="ws-stage sticky! top-0 h-svh strip:absolute! strip:left-0 strip:top-24 strip:h-[calc(100%-13rem)] strip:w-(--strip-vw,100vw)">
        <canvas aria-hidden />
        <div className="ws-copies">
          {COPY.map((c) => (
            <Words key={c.id} copy={c} />
          ))}
        </div>
      </motion.div>
    </section>
  );
}

function Still({ n }: { n: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => (ref.current ? still(ref.current, n, fontsFor(ref.current), PHOTOS) : undefined), [n]);
  return (
    <div className="ws-stage ws-still">
      <canvas ref={ref} aria-hidden />
      <div className="ws-copies">{COPY[n] && <Words copy={COPY[n]} />}</div>
    </div>
  );
}

const LESS_MOTION = '(prefers-reduced-motion: reduce)';
const subscribe = (cb: () => void) => {
  const mq = window.matchMedia(LESS_MOTION);
  mq.addEventListener('change', cb);
  return () => mq.removeEventListener('change', cb);
};

export default function WorkStory({ meta }: { meta: ChapterMeta }) {
  // Not framer's hook: that one knows the answer on the first render and would no longer match the exported HTML
  const reduce = useSyncExternalStore(subscribe, () => window.matchMedia(LESS_MOTION).matches, () => false);
  if (!reduce) return <Moving meta={meta} />;
  return (
    <section id={chapterDomId(meta.id)} aria-labelledby={`${chapterDomId(meta.id)}-h`} style={FACES}>
      <h2 id={`${chapterDomId(meta.id)}-h`} className="sr-only">
        What we did
      </h2>
      {/* One still per scene, and the logo to close */}
      {Array.from({ length: COPY.length + 1 }, (_, n) => (
        <Still key={n} n={n} />
      ))}
    </section>
  );
}
