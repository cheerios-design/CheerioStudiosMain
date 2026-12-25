'use client';

import { ChapterHeader, STRIP_PANEL, chapterDomId, type ChapterMeta } from './Chapter';
import type { Project } from '@/lib/site';

type Guide = NonNullable<Project['guide']>;

const CARD = 'w-[84vw] shrink-0 snap-center sm:w-[62vw] strip:w-auto';
const CARD_HEIGHT = 'strip:h-[min(62vh,44rem)]';

/** Brand guide sheets side by side: a swipeable row on vertical pages, part of the strip on large screens */
export default function GuideReel({ guide, meta }: { guide: Guide; meta: ChapterMeta }) {
  return (
    <section id={chapterDomId(meta.id)} aria-labelledby={`${chapterDomId(meta.id)}-h`} className={`py-20 sm:py-28 ${STRIP_PANEL}`}>
      <div className="px-5 sm:px-8 strip:contents">
        <div className="mx-auto max-w-[1440px] strip:contents">
          <ChapterHeader meta={meta} title="The brand guide">
            <p>The full identity, documented sheet by sheet: construction, colour, type, components and applications. These are {guide.sheets.length} of the 10 sheets.</p>
          </ChapterHeader>
        </div>
      </div>

      {/* The padding lines the row up with the page's 1440px column, however wide the screen is */}
      <ul className="flex snap-x snap-mandatory gap-4 overflow-x-auto px-[max(1.25rem,calc((100vw-1440px)/2))] pb-4 sm:px-[max(2rem,calc((100vw-1440px)/2))] strip:snap-none strip:items-center strip:gap-[2.5vw] strip:overflow-visible strip:p-0!">
        {guide.sheets.map((sheet) => (
          <li key={sheet.src} className={`${CARD} strip:odd:self-start strip:even:self-end`}>
            <figure>
              <a href={guide.href} target="_blank" rel="noopener" className="group block overflow-hidden rounded-tile border border-ink-3 transition-colors duration-300 hover:border-lime">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={sheet.src}
                  alt={sheet.alt}
                  width={sheet.width}
                  height={sheet.height}
                  loading="lazy"
                  draggable={false}
                  className={`block h-auto w-full transition-transform duration-700 ease-glyph group-hover:scale-[1.03] strip:w-auto strip:max-w-none ${CARD_HEIGHT}`}
                />
              </a>
              <figcaption className="label mt-3 text-mute">{sheet.caption}</figcaption>
            </figure>
          </li>
        ))}
        <li className={`${CARD} strip:self-end`}>
          <a
            href={guide.href}
            target="_blank"
            rel="noopener"
            className="group flex aspect-[14/11] w-full flex-col justify-between gap-10 rounded-tile bg-lime p-8 text-ink sm:p-10 strip:aspect-square strip:h-[min(48vh,34rem)] strip:w-auto"
          >
            <span className="flex h-full flex-col justify-between gap-10">
              <span className="block font-display text-[clamp(1.6rem,2.8vw,2.6rem)] font-bold leading-[1] tracking-tight strip:text-[clamp(1.5rem,4.6vh,2.6rem)]">
                Open the full guide, all 10 sheets
              </span>
              <span className="mt-4 block text-sm leading-relaxed text-ink/70">A large file. It reads best on a desktop screen.</span>
            </span>
          </a>
        </li>
      </ul>
    </section>
  );
}
