'use client';

import { useState } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import ClientMark from '../ClientMark';
import SectionHeader from './SectionHeader';
import { PROJECTS } from '@/lib/site';

const EASE = [0.22, 1, 0.36, 1] as const;

export default function Work() {
  const [active, setActive] = useState<number | null>(null);

  return (
    <section id="work" className="relative bg-ink px-5 py-28 sm:px-8 sm:py-36">
      <div className="mx-auto max-w-[1440px]">
        <SectionHeader title="WORK" size="min(24vw, 15rem)" />

        <ul onPointerLeave={() => setActive(null)}>
          {PROJECTS.map((p, i) => {
            const isActive = active === i;
            const dimmed = active !== null && !isActive;
            return (
              <li key={p.slug} className="border-t border-ink-3 last:border-b">
                <Link
                  href={`/pages/${p.slug}`}
                  onPointerEnter={() => setActive(i)}
                  onFocus={() => setActive(i)}
                  onBlur={() => setActive(null)}
                  className="grid grid-cols-[auto_1fr] items-center gap-x-6 gap-y-5 py-10 transition-opacity duration-300 sm:gap-x-12 md:grid-cols-[auto_1fr_minmax(0,20rem)] md:py-12"
                  style={{ opacity: dimmed ? 0.35 : 1 }}
                >
                  <motion.span animate={{ scale: isActive ? 1.08 : 1 }} transition={{ duration: 0.5, ease: EASE }}>
                    <ClientMark slug={p.slug} tile className="h-[clamp(4.5rem,10vw,9rem)] w-[clamp(4.5rem,10vw,9rem)] rounded-[22%]" />
                  </motion.span>
                  <motion.div animate={{ x: isActive ? 16 : 0 }} transition={{ duration: 0.5, ease: EASE }}>
                    <h3 className="font-display text-[clamp(1.9rem,4.6vw,4.2rem)] font-bold leading-[0.95] tracking-tight">{p.title}</h3>
                    <p className={`mt-3 text-[clamp(1rem,1.3vw,1.2rem)] transition-colors duration-300 ${isActive ? 'text-lime' : 'text-paper/70'}`}>{p.subtitle}</p>
                  </motion.div>
                  <p className="col-span-2 leading-relaxed text-mute md:col-span-1">{p.summary}</p>
                </Link>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
