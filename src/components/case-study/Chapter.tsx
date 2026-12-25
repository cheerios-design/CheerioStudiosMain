'use client';

import { motion, type Variants } from 'framer-motion';

export const EASE = [0.22, 1, 0.36, 1] as const;

/** A chapter's anchor and its short name in the chapter nav */
export type ChapterMeta = { id: string; label: string };

/** In the strip a chapter is a full-height panel: its header stands on the left, content runs off to the right */
export const STRIP_PANEL = 'strip:flex strip:h-full strip:shrink-0 strip:items-stretch strip:gap-[4.5vw] strip:border-l strip:border-ink-3 strip:px-[5vw] strip:pb-28 strip:pt-24';

export const chapterDomId = (id: string) => `ch-${id}`;

const rise: Variants = {
  hidden: { y: '110%' },
  shown: { y: 0, transition: { duration: 0.9, ease: EASE } },
};

/** The same opening for every chapter: a rule, a big title and an optional aside */
export function ChapterHeader({ meta, title, children }: { meta: ChapterMeta; title: string; /** Short intro or action, set beside the title */ children?: React.ReactNode }) {
  return (
    <motion.div
      className="mb-12 grid gap-6 border-t border-ink-3 pt-8 sm:mb-16 lg:grid-cols-[1.5fr_1fr] lg:items-end lg:gap-16 strip:mb-0 strip:flex strip:w-[clamp(17rem,21vw,25rem)] strip:shrink-0 strip:flex-col strip:items-start strip:justify-between strip:border-t-0 strip:pt-2"
      initial="hidden"
      whileInView="shown"
      viewport={{ once: true, margin: '-10% 0px' }}
    >
      <h2
        id={`${chapterDomId(meta.id)}-h`}
        className="overflow-hidden pb-1 font-display text-[clamp(2.2rem,5vw,4.5rem)] font-bold leading-[0.98] tracking-tight text-balance strip:text-[clamp(2.4rem,3.9vw,4.8rem)]"
      >
        <motion.span className="block" variants={rise}>
          {title}
        </motion.span>
      </h2>
      {children && <div className="max-w-md text-lg leading-relaxed text-paper/75 lg:justify-self-end strip:text-base">{children}</div>}
    </motion.div>
  );
}

/** A full chapter: consistent spacing, width and header */
export default function Chapter({
  meta,
  title,
  aside,
  children,
}: {
  meta: ChapterMeta;
  title: string;
  aside?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <section id={chapterDomId(meta.id)} aria-labelledby={`${chapterDomId(meta.id)}-h`} className={`px-5 py-20 sm:px-8 sm:py-28 ${STRIP_PANEL}`}>
      <div className="mx-auto max-w-[1440px] strip:contents">
        <ChapterHeader meta={meta} title={title}>
          {aside}
        </ChapterHeader>
        {children}
      </div>
    </section>
  );
}
