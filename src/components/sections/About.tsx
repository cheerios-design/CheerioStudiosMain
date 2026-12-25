'use client';

import { useRef } from 'react';
import { motion, useScroll, useTransform } from 'framer-motion';
import Glyph from '../glyph/Glyph';
import PixelBand from './PixelBand';
import SectionHeader from './SectionHeader';

const MANIFESTO =
  'We design the brand, build the website and set up the tools your team runs it with, so one studio answers for all of it.';

const VALUES = [
  { title: 'Intentional', copy: 'Every decision has a reason you can point to. Nothing is there just to fill space.' },
  { title: 'Systems first', copy: 'You get the guide, tokens and templates behind the work, so new pages match without us.' },
  { title: 'Built to measure', copy: 'We agree what success looks like up front and report against it: orders, sign-ups, enquiries.' },
  { title: 'After launch', copy: 'Maintenance and support stay with the team that built it, not a hand-off.' },
];

/** Plain rows: a statement on the left, what it means on the right. Also used on /sprint. */
export function PointRows({ points }: { points: { title: string; copy: string }[] }) {
  return (
    <dl>
      {points.map((v) => (
        <div key={v.title} className="grid gap-x-16 gap-y-3 border-t border-ink-3 py-8 last:border-b md:grid-cols-[1.2fr_1fr] md:items-baseline md:py-10">
          <dt className="font-display text-[clamp(1.5rem,2.8vw,2.5rem)] font-bold leading-[1.05] tracking-tight text-balance">{v.title}</dt>
          <dd className="max-w-xl text-lg leading-relaxed text-mute">{v.copy}</dd>
        </div>
      ))}
    </dl>
  );
}

export default function About() {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start end', 'end start'] });
  const glyphRotate = useTransform(scrollYProgress, [0, 1], [-30, 60]);

  return (
    <section id="about" className="relative bg-ink">
      <div ref={ref} className="relative overflow-hidden px-5 py-28 sm:px-8 sm:py-36">
        <motion.div className="pointer-events-none absolute -right-[10vw] top-1/2 -translate-y-1/2 text-ink-3" style={{ rotate: glyphRotate }}>
          <Glyph shapes={['flower', 'smiley', 'diamond']} size="min(70vw, 80svh)" interval={4000} />
        </motion.div>

        <div className="relative mx-auto w-full max-w-[1440px]">
          <SectionHeader title="ABOUT" />
          <p className="max-w-[24ch] font-display text-[clamp(1.9rem,5vw,5rem)] font-bold leading-[1.02] tracking-tight text-balance">{MANIFESTO}</p>
        </div>
      </div>

      <div className="mx-auto max-w-[1440px] px-5 pb-28 sm:px-8">
        <PointRows points={VALUES} />
      </div>

      <PixelBand />
    </section>
  );
}
