'use client';

import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import BeforeAfter from '../BeforeAfter';
import BrowserChrome from './BrowserChrome';
import { EASE } from './Chapter';
import type { Project } from '@/lib/site';

/** One before/after slider at a time, switched with tabs, so the page is not a stack of screenshots */
export default function Compare({ items, host, note }: { items: NonNullable<Project['comparisons']>; host: string; note?: string }) {
  const [index, setIndex] = useState(0);
  const current = items[index];

  return (
    <div className="mx-auto max-w-6xl strip:mx-0 strip:w-[calc((100vh-24rem)*1.6)] strip:max-w-none strip:self-end">
      <div role="tablist" aria-label="Pages to compare" className="mb-6 flex flex-wrap gap-x-8 gap-y-2 strip:mb-4">
        {items.map((c, i) => {
          const on = i === index;
          return (
            <button
              key={c.after.src}
              type="button"
              role="tab"
              aria-selected={on}
              onClick={() => setIndex(i)}
              className={`label relative border-b-2 py-2 transition-colors duration-300 ${
                on ? 'border-lime text-lime' : 'border-transparent text-mute hover:text-paper'
              }`}
            >
              {c.caption}
            </button>
          );
        })}
      </div>

      <div
        role="tabpanel"
        aria-label={current.caption}
        className="overflow-hidden rounded-tile border border-ink-3 bg-ink-2"
      >
        <BrowserChrome host={host} path={current.path} />
        <div className="relative aspect-[1388/868]">
          <AnimatePresence initial={false}>
            <motion.div
              key={current.after.src}
              className="absolute inset-0"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.45, ease: EASE }}
            >
              <BeforeAfter before={current.before} after={current.after} label={current.caption} />
            </motion.div>
          </AnimatePresence>
        </div>
      </div>

      {note && <p className="mt-5 text-mute strip:mt-4">{note}</p>}
    </div>
  );
}
