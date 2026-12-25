import Link from 'next/link';
import ProjectLogo from '../ProjectLogo';
import { PROJECTS } from '@/lib/site';

// Logo wall: one tile per project, each on its own brand colour, linking to the case study
export default function Clients() {
  return (
    <section id="clients" aria-labelledby="clients-h" className="bg-ink px-5 pb-8 sm:px-8 sm:pb-12">
      <div className="mx-auto max-w-[1440px]">
        <h2 id="clients-h" className="mb-10 font-display text-[clamp(2rem,4vw,3.6rem)] font-bold leading-none tracking-tight">
          Who we&rsquo;ve worked with
        </h2>

        <ul className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
          {PROJECTS.map((p) => (
            <li key={p.slug}>
              <Link href={`/pages/${p.slug}`} aria-label={`${p.title} case study`} className="group block">
                <span className="relative block aspect-[4/3] overflow-hidden rounded-chip transition-transform duration-500 ease-glyph group-hover:-translate-y-1.5 sm:rounded-tile">
                  <ProjectLogo project={p} className="transition-transform duration-700 ease-glyph group-hover:scale-[1.06]" />
                </span>
                <span className="label mt-3 block truncate text-mute transition-colors duration-300 group-hover:text-paper">{p.client}</span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
