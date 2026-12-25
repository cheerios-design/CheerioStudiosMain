'use client';

import { useEffect, useRef, useSyncExternalStore } from 'react';
import { motion, useMotionValueEvent, useTransform } from 'framer-motion';
import { Anton, Space_Mono } from 'next/font/google';
import { chapterDomId, type ChapterMeta } from '../case-study/Chapter';
import { SPEED, usePass, useStrip } from '../case-study/Strip';
import { useLenis } from '../SmoothScroll';
import { COPY, type SceneCopy } from './copy';
import { Stage, still } from './stage';
import './brand-story.css';

// The client's typefaces. Space Grotesk, their body face, is already the site's display font.
const anton = Anton({ weight: '400', subsets: ['latin', 'latin-ext'] });
const mono = Space_Mono({ weight: ['400', '700'], subsets: ['latin', 'latin-ext'] });

/** Screens of scrolling the whole story takes */
const SCREENS = 10;

/** The canvas needs real family names, and next/font only reveals Space Grotesk's through the CSS variable */
const fontsFor = (el: HTMLElement) => ({
  display: anton.style.fontFamily,
  mono: mono.style.fontFamily,
  body: getComputedStyle(el).getPropertyValue('--font-grotesk').trim() || 'sans-serif',
});

const FACES = { ['--bs-display' as string]: anton.style.fontFamily, ['--bs-body' as string]: 'var(--font-grotesk), sans-serif' };

function Words({ copy }: { copy: SceneCopy }) {
  return (
    <div className="bs-copy" data-copy data-on={copy.on}>
      <h3>
        {copy.heading.map((line, i) => (
          <span key={i} className="bs-slot">
            <span data-rise>
              {line.map((w) => (w.outline ? <span key={w.text} className="bs-outline">{w.text}</span> : w.text))}
            </span>{' '}
          </span>
        ))}
      </h3>
      <div className="bs-slot">
        <p data-rise>{copy.body}</p>
      </div>
    </div>
  );
}

/** Closes the story, under the lockup */
function GuideLink({ href, onFocus }: { href: string; onFocus?: React.FocusEventHandler }) {
  return (
    <div className="bs-end" data-end>
      <div className="bs-slot">
        <a data-rise href={href} target="_blank" rel="noopener" onFocus={onFocus}>
          Open the full brand guide
        </a>
      </div>
      <div className="bs-slot bs-note">
        <p data-rise>A large file. It reads best on a desktop screen.</p>
      </div>
    </div>
  );
}

/** Scroll-driven: the pieces of the client's badge reshape themselves into every part of the identity */
function Moving({ meta, guide }: { meta: ChapterMeta; guide: string }) {
  const section = useRef<HTMLElement>(null);
  const root = useRef<HTMLDivElement>(null);
  const stage = useRef<Stage | null>(null);
  const strip = useStrip()?.active;
  const lenis = useLenis();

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
    const s = new Stage(el, fontsFor(el));
    stage.current = s;
    s.set(progress.get(), true);
    return () => {
      s.destroy();
      stage.current = null;
    };
  }, [progress]);
  useMotionValueEvent(progress, 'change', (v) => stage.current?.set(v));

  // The link only shows in the last scene, so tabbing to it goes there. The strip moves first, then this measures.
  const showEnd = (e: React.FocusEvent) => {
    if (!e.target.matches(':focus-visible')) return;
    window.setTimeout(() => {
      const r = section.current?.getBoundingClientRect();
      if (!r) return;
      const left = strip ? (r.right - document.documentElement.clientWidth) / SPEED : r.bottom - window.innerHeight;
      if (Math.abs(left) < 4) return;
      if (lenis) lenis.scrollTo(window.scrollY + left, { immediate: true, force: true });
      else window.scrollBy({ top: left, behavior: 'instant' });
    }, 80);
  };

  return (
    <section
      ref={section}
      id={chapterDomId(meta.id)}
      aria-labelledby={`${chapterDomId(meta.id)}-h`}
      className="relative h-[calc(var(--screens)*100svh)] strip:h-full strip:w-[calc(var(--strip-vw,100vw)+var(--screens)*140vh)] strip:shrink-0"
      style={{ ['--screens' as string]: SCREENS, ...FACES }}
    >
      <h2 id={`${chapterDomId(meta.id)}-h`} className="sr-only">
        The brand story
      </h2>
      {/* In the strip it sits between the page's top bar and its chapter index, like a letterboxed film */}
      <motion.div ref={root} style={{ x }} className="bs-stage sticky! top-0 h-svh strip:absolute! strip:left-0 strip:top-24 strip:h-[calc(100%-13rem)] strip:w-(--strip-vw,100vw)">
        <canvas aria-hidden />
        <div className="bs-copies">
          {COPY.map((c) => (
            <Words key={c.id} copy={c} />
          ))}
          <GuideLink href={guide} onFocus={showEnd} />
        </div>
      </motion.div>
    </section>
  );
}

const STILLS = ['lamp', 'eye', 'iris', 'badge', 'colour', 'type', 'slate', 'teams', 'apps', 'lockup'];

function Still({ id, copy, guide }: { id: string; copy?: SceneCopy; guide: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => (ref.current ? still(ref.current, id, fontsFor(ref.current)) : undefined), [id]);
  return (
    <div className="bs-stage bs-still">
      <canvas ref={ref} aria-hidden />
      <div className="bs-copies">{copy ? <Words copy={copy} /> : <GuideLink href={guide} />}</div>
    </div>
  );
}

const LESS_MOTION = '(prefers-reduced-motion: reduce)';
const subscribe = (cb: () => void) => {
  const mq = window.matchMedia(LESS_MOTION);
  mq.addEventListener('change', cb);
  return () => mq.removeEventListener('change', cb);
};

export default function BrandStory({ meta, guide }: { meta: ChapterMeta; guide: string }) {
  // Not framer's hook: that one knows the answer on the first render and would no longer match the exported HTML
  const reduce = useSyncExternalStore(subscribe, () => window.matchMedia(LESS_MOTION).matches, () => false);
  if (!reduce) return <Moving meta={meta} guide={guide} />;
  return (
    <section id={chapterDomId(meta.id)} aria-labelledby={`${chapterDomId(meta.id)}-h`} style={FACES}>
      <h2 id={`${chapterDomId(meta.id)}-h`} className="sr-only">
        The brand story
      </h2>
      {STILLS.map((id, i) => (
        <Still key={id} id={id} copy={COPY[i]} guide={guide} />
      ))}
    </section>
  );
}
