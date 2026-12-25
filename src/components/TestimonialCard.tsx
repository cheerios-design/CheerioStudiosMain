import { StaticGlyph } from './glyph/Glyph';
import type { Testimonial } from '@/lib/site';

export default function TestimonialCard({ testimonial: t }: { testimonial: Testimonial }) {
  return (
    <figure className="border-t border-ink-3 pt-8 strip:flex strip:h-full strip:flex-col strip:justify-between strip:border-t-0 strip:pt-2">
      <blockquote className="max-w-4xl font-display text-[clamp(1.4rem,2.3vw,2.1rem)] font-medium leading-[1.3] tracking-tight text-paper strip:text-[clamp(1.5rem,4.8vh,3rem)] strip:leading-[1.2]">
        &ldquo;{t.quote}&rdquo;
      </blockquote>
      <figcaption className="mt-8 flex flex-col gap-1">
        <span className="font-display text-lg font-bold">{t.author}</span>
        <span className="text-mute">{t.context}</span>
        <span className="mt-3 flex items-center gap-3 text-mute">
          <span className="flex gap-1 text-lime" role="img" aria-label={`Rated ${t.rating} out of 5`}>
            {Array.from({ length: t.rating }, (_, i) => (
              <StaticGlyph key={i} shape="star" size={18} />
            ))}
          </span>
          {t.source}
        </span>
      </figcaption>
    </figure>
  );
}
