import TestimonialCard from '../TestimonialCard';
import { TESTIMONIALS } from '@/lib/site';

export default function Testimonials() {
  if (TESTIMONIALS.length === 0) return null;

  return (
    <section id="testimonials" aria-labelledby="testimonials-h" className="bg-ink px-5 py-24 sm:px-8 sm:py-32">
      <div className="mx-auto max-w-[1440px]">
        <h2 id="testimonials-h" className="mb-12 font-display text-[clamp(2rem,4vw,3.6rem)] font-bold leading-none tracking-tight">
          What clients say about working with us
        </h2>
        <div className="grid gap-14 lg:grid-cols-2 lg:gap-20 [&>*:only-child]:lg:col-span-2">
          {TESTIMONIALS.map((t) => (
            <TestimonialCard key={t.author} testimonial={t} />
          ))}
        </div>
      </div>
    </section>
  );
}
