'use client';

import { useRef } from 'react';
import Link from 'next/link';
import { motion, useScroll, useTransform, useSpring } from 'framer-motion';
import GlyphText from '../glyph/GlyphText';
import Glyph from '../glyph/Glyph';
import Magnetic from '../chrome/Magnetic';
import { useScrollTo } from '../SmoothScroll';

const CAP = 'min(13svh, 9.4vw)';

export default function Hero() {
  const ref = useRef<HTMLElement>(null);
  const scrollTo = useScrollTo();

  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end start'] });
  const p = useSpring(scrollYProgress, { stiffness: 120, damping: 30 });
  const x1 = useTransform(p, [0, 1], ['0%', '-18%']);
  const x2 = useTransform(p, [0, 1], ['0%', '12%']);
  const x3 = useTransform(p, [0, 1], ['0%', '-8%']);
  const rotate = useTransform(p, [0, 1], [0, 90]);
  const scale = useTransform(p, [0, 1], [1, 0.6]);

  return (
    <section id="hero" ref={ref} className="relative flex min-h-svh flex-col overflow-hidden bg-ink px-5 pb-24 pt-24 sm:px-8">
      {/* Big morphing glyph */}
      <motion.div
        className="pointer-events-none absolute right-[3%] top-[12%] text-lime"
        style={{ rotate, scale }}
      >
        <Glyph
          shapes={['smiley', 'x', 'flower', 'heart']}
          size="min(23vw, 36svh)"
          interval={3000}
          delay={0.6}
          radius={0.42}
        />
      </motion.div>

      <h1 className="relative z-10 mt-auto flex flex-col gap-[calc(min(13svh,9.4vw)*0.3)] pt-16">
        <span className="sr-only">We build digital presence</span>
        <motion.span style={{ x: x1 }} className="text-paper">
          <GlyphText text="WE BUILD" size={CAP} decorative interactive />
        </motion.span>
        <motion.span style={{ x: x2 }} className="pl-[8vw] text-paper">
          <GlyphText text="DIGITAL" size={CAP} decorative interactive delay={0.15} />
        </motion.span>
        <motion.span style={{ x: x3 }} className="text-lime">
          <GlyphText text="PRESENCE" size={CAP} decorative interactive delay={0.3} hoverColor="var(--color-paper)" />
        </motion.span>
      </h1>

      <div className="relative z-10 mt-12 flex flex-col items-start gap-8 sm:flex-row sm:items-end sm:justify-between">
        <p
          className="max-w-md text-lg leading-relaxed text-mute"
        >
          Most businesses confuse having a website with having a presence.{' '}
          <span className="text-paper">The gap between the two is where we work.</span>
        </p>

        <Magnetic>
          <Link
            href="/#work"
            onClick={(e) => {
              e.preventDefault();
              scrollTo('/#work');
            }}
            className="label rounded-full bg-lime px-8 py-5 text-[1.05rem] font-bold text-ink transition-colors duration-300 hover:bg-paper"
          >
            See the work
          </Link>
        </Magnetic>
      </div>
    </section>
  );
}
