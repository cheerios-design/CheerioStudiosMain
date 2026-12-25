'use client';

import { useEffect, useRef, useState } from 'react';
import { useLenis } from '../SmoothScroll';
import type { Project } from '@/lib/site';

/**
 * The written story. On large screens a sticky index of headings marks the part being read;
 * in the strip the parts stand side by side as columns.
 */
export default function Story({ sections }: { sections: Project['sections'] }) {
  const [active, setActive] = useState(0);
  const refs = useRef<(HTMLLIElement | null)[]>([]);
  const lenis = useLenis();

  useEffect(() => {
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) setActive(Number((e.target as HTMLElement).dataset.part));
        }
      },
      { rootMargin: '-48% 0px -48% 0px' },
    );
    refs.current.forEach((el) => el && io.observe(el));
    return () => io.disconnect();
  }, []);

  const go = (i: number) => {
    const el = refs.current[i];
    if (!el) return;
    if (lenis) lenis.scrollTo(el, { offset: -window.innerHeight * 0.2, duration: 1.1 });
    else el.scrollIntoView({ block: 'center' });
  };

  return (
    <div className="grid gap-x-20 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)] strip:flex">
      <div className="hidden lg:block strip:hidden">
        <ol className="sticky top-28">
          {sections.map((s, i) => (
            <li key={s.heading}>
              <button
                type="button"
                onClick={() => go(i)}
                aria-current={i === active ? 'step' : undefined}
                className={`py-2 text-left font-display text-lg font-medium transition-colors duration-300 ${i === active ? 'text-lime' : 'text-mute hover:text-paper'}`}
              >
                {s.heading}
              </button>
            </li>
          ))}
        </ol>
      </div>

      <ol className="flex flex-col gap-16 lg:gap-24 strip:flex-row strip:items-stretch strip:gap-[5vw]">
        {sections.map((s, i) => (
          <li
            key={s.heading}
            ref={(el) => {
              refs.current[i] = el;
            }}
            data-part={i}
            className="strip:flex strip:w-[clamp(26rem,32vw,36rem)] strip:shrink-0 strip:flex-col strip:py-2 strip:even:justify-end"
          >
            <h3 className="mb-6 font-display text-[clamp(1.7rem,3.2vw,2.8rem)] font-bold leading-[1.02] tracking-tight text-balance strip:mb-5 strip:text-[clamp(1.7rem,2.5vw,3rem)]">
              {s.heading}
            </h3>
            <p className="max-w-2xl text-lg leading-[1.8] text-paper/80 strip:text-[clamp(1rem,2.1vh,1.25rem)] strip:leading-[1.65]">{s.body}</p>
          </li>
        ))}
      </ol>
    </div>
  );
}
