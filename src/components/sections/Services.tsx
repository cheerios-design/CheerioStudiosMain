'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import Link from 'next/link';
import Glyph from '../glyph/Glyph';
import SectionHeader from './SectionHeader';
import { SERVICES } from '@/lib/site';
import { SPRINT } from '@/lib/sprint';
import type { IconName } from '@/lib/glyph/icons';

const EASE = [0.22, 1, 0.36, 1] as const;

/** Row with a lime sweep on hover. Also used on /sprint. */
export function ServiceRow({ service }: { service: { title: string; copy: string; icons: [IconName, IconName] } }) {
  const [hovered, setHovered] = useState(false);

  return (
    <li
      className="relative overflow-hidden border-t border-ink-3 last:border-b"
      onPointerEnter={(e) => e.pointerType === 'mouse' && setHovered(true)}
      onPointerLeave={() => setHovered(false)}
    >
      {/* Lime fill that sweeps up from the bottom */}
      <motion.div
        className="absolute inset-0 origin-bottom bg-lime"
        initial={false}
        animate={{ scaleY: hovered ? 1 : 0 }}
        transition={{ duration: 0.55, ease: [0.76, 0, 0.24, 1] }}
      />

      <div
        className={`relative grid items-center gap-x-6 gap-y-3 py-7 transition-colors duration-300 sm:grid-cols-[1fr_auto] sm:gap-x-10 sm:py-9 lg:grid-cols-[1.2fr_1fr_auto] ${
          hovered ? 'text-ink' : 'text-paper'
        }`}
      >
        <motion.h3
          className="font-display text-[clamp(1.4rem,3vw,2.6rem)] font-bold leading-none tracking-tight"
          animate={{ x: hovered ? 12 : 0 }}
          transition={{ duration: 0.5, ease: EASE }}
        >
          {service.title}
        </motion.h3>
        <p
          className={`max-w-md text-[1.05rem] leading-relaxed transition-colors duration-300 ${
            hovered ? 'text-ink/75' : 'text-mute'
          }`}
        >
          {service.copy}
        </p>
        <div className="hidden pr-4 sm:col-start-2 sm:row-span-2 sm:row-start-1 sm:block lg:col-start-3 lg:row-span-1">
          <Glyph shapes={service.icons} active={hovered ? 1 : 0} size={56} delay={0.2} />
        </div>
      </div>
    </li>
  );
}

export default function Services() {
  return (
    <section id="services" className="relative bg-ink px-5 py-28 sm:px-8 sm:py-36">
      <div className="mx-auto max-w-[1440px]">
        <SectionHeader title="SERVICES" size="min(8.5vw, 6rem)" />
        <p className="mb-16 max-w-2xl text-xl leading-relaxed text-paper/80 sm:text-2xl">
          Seven disciplines in one studio. Every piece is built to work with the others, which is what turns a brand into a system.
        </p>
        <ul>
          {SERVICES.map((s) => (
            <ServiceRow key={s.title} service={s} />
          ))}
        </ul>

        {/* Productized offer: its own page at /sprint */}
        <div className="mt-20 grid gap-8 md:grid-cols-[1.2fr_1fr] md:items-end">
          <h3 className="font-display text-[clamp(1.8rem,3.6vw,3.2rem)] font-bold leading-[1.02] tracking-tight text-balance">
            {SPRINT.name}: a landing page and brand kit in {SPRINT.days} days
          </h3>
          <div>
            <p className="mb-6 max-w-md text-lg leading-relaxed text-mute">For SaaS founders with a product ready to launch. The scope and the price are fixed before we start.</p>
            <Link
              href="/sprint"
              data-umami-event="Sprint click"
              data-umami-event-from="services"
              className="label inline-block rounded-full border border-lime/50 px-7 py-4 font-bold text-lime transition-colors duration-300 hover:bg-lime hover:text-ink"
            >
              See the sprint
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
