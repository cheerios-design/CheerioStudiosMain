'use client';

import { useMemo, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { motion, useReducedMotion, useScroll, useSpring, useTransform } from 'framer-motion';
import GlyphText, { glyphAspect } from './glyph/GlyphText';
import ClientMark from './ClientMark';
import { StaticGlyph } from './glyph/Glyph';
import CheerioLogo from './CheerioLogo';
import Footer from './sections/Footer';
import PixelBand from './sections/PixelBand';
import TestimonialCard from './TestimonialCard';
import ProjectLogo from './ProjectLogo';
import Chapter, { type ChapterMeta } from './case-study/Chapter';
import ChapterRail from './case-study/ChapterRail';
import BrowserChrome, { hostOf } from './case-study/BrowserChrome';
import Compare from './case-study/Compare';
import GuideReel from './case-study/GuideReel';
import Story from './case-study/Story';
import Strip, { usePass, useStrip } from './case-study/Strip';
import { LIME, PROJECTS, SITE_URL, TESTIMONIALS, type Project } from '@/lib/site';

// Only the case study that has one downloads its story
const BRAND_STORIES = {
  sdmt: dynamic(() => import('./brand-story/BrandStory')),
  archovia: dynamic(() => import('./archovia-story/ArchoviaStory')),
};
const WorkStory = dynamic(() => import('./work-story/WorkStory'));

const CHAPTERS_ID = 'chapters';

/**
 * Every case study is built from the same chapters, always in this order.
 * A project only shows the ones it has material for.
 */
function chaptersFor(project: Project, hasReviews: boolean): ChapterMeta[] {
  return [
    { id: 'overview', label: 'Overview', show: true },
    { id: 'results', label: 'Results', show: !!project.stats },
    { id: 'website', label: 'Website', show: !!project.preview || !!project.screens },
    { id: 'brand-story', label: 'Brand story', show: !!project.brandStory },
    { id: 'work-story', label: 'What we did', show: !!project.workStory },
    { id: 'identity', label: 'Identity', show: !!project.gallery },
    { id: 'guide', label: 'Brand guide', show: !!project.guide },
    { id: 'compare', label: 'Before / After', show: !!project.comparisons },
    { id: 'panel', label: 'Panel', show: !!project.walkthrough },
    { id: 'story', label: project.brandStory || project.workStory ? 'Project' : 'Story', show: true },
    { id: 'review', label: 'Review', show: hasReviews },
  ]
    .filter((c) => c.show)
    .map(({ id, label }) => ({ id, label }));
}

/** The live site in a browser frame that grows into place as it is scrolled to */
function Website({ project }: { project: Project }) {
  const ref = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const pass = usePass(ref, { offset: ['start end', 'center center'], enter: 1, leave: 0.95 });
  const scale = useTransform(pass, [0, 1], [0.86, 1]);
  const zoom = useTransform(pass, [0, 1], [1.12, 1]);
  const host = hostOf(project.link);

  return (
    <>
      {project.preview && (
        <div ref={ref} className="mx-auto max-w-6xl strip:mx-0 strip:w-[calc((100vh-17rem)*1.6)] strip:max-w-none strip:shrink-0 strip:self-center">
          <motion.a
            href={project.link}
            data-umami-event="Visit project"
            data-umami-event-project={project.slug}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`Open the live ${project.title} site`}
            className="group block origin-top overflow-hidden rounded-tile border border-ink-3 bg-ink-2 transition-colors duration-300 hover:border-lime"
            style={reduce ? undefined : { scale }}
          >
            <BrowserChrome host={host}>
              <span className="label text-lime">Visit site</span>
            </BrowserChrome>
            <div className="overflow-hidden">
              <motion.img
                src={project.preview.src}
                alt={project.preview.alt}
                width={1440}
                height={900}
                loading="lazy"
                className="block h-auto w-full"
                style={reduce ? undefined : { scale: zoom }}
              />
            </div>
          </motion.a>
        </div>
      )}

      {project.screens && (
        <ul className="mx-auto mt-6 grid max-w-6xl grid-cols-1 gap-6 md:grid-cols-2 strip:mx-0 strip:mt-0 strip:w-[calc((100vh-17rem)*1.6)] strip:max-w-none strip:shrink-0 strip:content-center">
          {project.screens.map((sc) => (
            <li
              key={sc.src}
            >
              <figure>
                <div className="overflow-hidden rounded-tile border border-ink-3 bg-ink-2">
                  <BrowserChrome host={host} path={sc.path} />
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={sc.src} alt={sc.alt} width={1388} height={868} loading="lazy" className="block h-auto w-full" />
                </div>
                <figcaption className="label mt-3 text-mute">{sc.caption}</figcaption>
              </figure>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

/** Logo tiles that drift at slightly different speeds as the page scrolls */
function Identity({ gallery }: { gallery: NonNullable<Project['gallery']> }) {
  const ref = useRef<HTMLUListElement>(null);
  const reduce = useReducedMotion();
  const pass = usePass(ref, { offset: ['start end', 'end start'] });
  const up = useTransform(pass, [0, 1], [36, -36]);
  const down = useTransform(pass, [0, 1], [-28, 28]);

  return (
    <ul ref={ref} className="mx-auto grid max-w-6xl grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-6 strip:mx-0 strip:flex strip:max-w-none strip:items-center strip:gap-[3vw]">
      {gallery.map((g, i) => (
        <motion.li key={g.src} className={`${i === 0 ? 'col-span-2 sm:col-span-1' : ''} strip:w-[56vh] strip:shrink-0`} style={reduce ? undefined : { y: i % 2 ? down : up }}>
          <figure
          >
            <div
              className={`group relative overflow-hidden rounded-tile border border-ink-3 ${i === 0 ? 'aspect-[2/1] sm:aspect-square' : 'aspect-square'}`}
              style={{ background: g.bg }}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={g.src}
                alt={g.alt}
                loading="lazy"
                className={`absolute inset-0 h-full w-full transition-transform duration-700 ease-glyph group-hover:scale-[1.06] ${
                  g.fill ? 'object-cover' : 'object-contain p-[18%]'
                }`}
              />
            </div>
            <figcaption className="label mt-3 text-mute">{g.caption}</figcaption>
          </figure>
        </motion.li>
      ))}
    </ul>
  );
}

/** Entry card for the interactive walkthrough subpage */
function PanelCard({ walkthrough }: { walkthrough: NonNullable<Project['walkthrough']> }) {
  const ref = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const pass = usePass(ref, { offset: ['start end', 'end start'] });
  const y = useTransform(pass, [0, 1], ['0%', '-12%']);

  return (
    <div
      ref={ref}
      className="mx-auto max-w-6xl strip:mx-0 strip:w-[calc((100vh-14rem)*1.6)] strip:max-w-none strip:shrink-0 strip:self-center"
    >
      <Link
        href={walkthrough.href}
        aria-label={`${walkthrough.title}: take the tour`}
        className="group relative block overflow-hidden rounded-tile border border-ink-3 bg-ink-2 transition-colors duration-300 hover:border-lime"
      >
        <div className="relative aspect-[4/3] overflow-hidden sm:aspect-[16/9] strip:aspect-[1.6]">
          <motion.img
            src={walkthrough.image.src}
            alt={walkthrough.image.alt}
            loading="lazy"
            className="absolute inset-x-0 top-0 h-[115%] w-full object-cover object-left-top"
            style={reduce ? undefined : { y }}
          />
          <span className="absolute inset-0 bg-gradient-to-t from-ink/85 via-ink/10 to-transparent" aria-hidden />
        </div>
        <span className="label absolute bottom-5 left-5 rounded-full bg-lime px-7 py-4 font-bold text-ink transition-colors duration-300 group-hover:bg-paper sm:bottom-8 sm:left-8">
          Take the tour
        </span>
      </Link>
    </div>
  );
}

function HomeLink() {
  return (
    <Link href="/" className="group flex items-center gap-3">
      <CheerioLogo size={28} color={LIME} className="transition-transform duration-500 ease-glyph group-hover:rotate-180" />
      <span className="label text-paper">Cheerio Studios</span>
    </Link>
  );
}

function BackLink() {
  return (
    <Link href="/#work" className="label mr-20 hidden text-mute transition-colors hover:text-lime sm:block">
      All work
    </Link>
  );
}

/** The client's mark, the title and one line. In the strip the title is wider than the screen, so it reads by scrolling. */
function Hero({ project }: { project: Project }) {
  const ref = useRef<HTMLElement>(null);
  const reduce = useReducedMotion();
  const strip = useStrip()?.active;

  // On vertical pages the title drifts down as the hero scrolls away
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end start'] });
  const y = useTransform(scrollYProgress, [0, 1], [0, 140]);
  const still = reduce || strip;

  return (
    <header
      ref={ref}
      className="relative flex min-h-[100svh] flex-col px-5 pb-10 pt-6 sm:px-8 strip:h-full strip:min-h-0 strip:shrink-0 strip:px-10 strip:pb-28 strip:pr-[10vw] strip:[--title-w:min(235vw,calc(60vh*var(--aspect)))]"
      style={{ ['--aspect' as string]: glyphAspect(project.glyphTitle).toFixed(4) }}
    >
      <div className="mx-auto flex w-full max-w-[1440px] flex-1 flex-col strip:mx-0 strip:w-max strip:max-w-none">
        <motion.div className="mt-auto pt-20 strip:pt-0" style={still ? { y: 0 } : { y }}>
          <ClientMark slug={project.slug} tile className="mb-10 h-32 w-32 rounded-tile sm:h-44 sm:w-44 strip:hidden" />

          <div className="strip:flex strip:items-stretch strip:gap-[3vw]">
            <div className="strip:w-(--title-w)">
              <GlyphText as="h1" text={project.glyphTitle} fit="width" leading={2} delay={0.2} className="text-paper" />
            </div>
            {/* The client's mark closes the title like a full stop, at the same height */}
            <ClientMark slug={project.slug} tile className="hidden aspect-square rounded-[clamp(28px,4vh,56px)] strip:grid strip:h-[calc(var(--title-w)/var(--aspect))]" />
          </div>

          <div className="mt-10 flex items-end justify-between gap-6 strip:mt-[3.5vh] strip:items-center strip:justify-start strip:gap-12">
            <p className="font-display text-[clamp(1.1rem,1.6vw,1.5rem)] font-medium leading-snug text-paper/80">{project.subtitle}</p>
            <span className="label hidden shrink-0 items-center gap-3 text-mute sm:flex" aria-hidden>
              Scroll
              <motion.span
                className="text-lime"
                animate={reduce ? undefined : strip ? { x: [0, 8, 0], y: 0 } : { y: [0, 6, 0], x: 0 }}
                transition={{ duration: 1.6, repeat: Infinity, ease: 'easeInOut' }}
              >
                <StaticGlyph shape={strip ? 'arrowRight' : 'arrow'} size={14} radius={0.5} />
              </motion.span>
            </span>
          </div>
        </motion.div>
      </div>
    </header>
  );
}

/** Stepped lime cells leading into the next project: along the bottom of vertical pages, on their side in the strip */
function PixelEdge() {
  const ref = useRef<HTMLDivElement>(null);
  const strip = useStrip()?.active;
  const pass = usePass(ref, { offset: ['start end', 'end 60%'], enter: 1, leave: 0.8 });

  return (
    <div ref={ref} className="strip:h-full strip:w-[calc(100vh/6)] strip:shrink-0">
      <div className="strip:w-[100vh] strip:origin-top-left strip:[transform:translateY(100vh)_rotate(-90deg)]">
        <PixelBand progress={strip ? pass : undefined} />
      </div>
    </div>
  );
}

export default function CaseStudy({ slug }: { slug: string }) {
  const index = PROJECTS.findIndex((p) => p.slug === slug);
  const project = PROJECTS[index];
  const next = PROJECTS[(index + 1) % PROJECTS.length];
  const [nextHover, setNextHover] = useState(false);
  const reviews = TESTIMONIALS.filter((t) => t.projectSlug === slug);

  const chapters = useMemo(() => chaptersFor(project, reviews.length > 0), [project, reviews.length]);
  const meta = (id: string) => chapters.find((c) => c.id === id)!;
  const host = hostOf(project.link);
  const BrandStory = project.brandStory && BRAND_STORIES[project.brandStory.story];

  const { scrollYProgress } = useScroll();
  const progress = useSpring(scrollYProgress, { stiffness: 200, damping: 30 });

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'CreativeWork',
    name: project.title,
    headline: project.subtitle,
    description: project.summary,
    url: `${SITE_URL}/pages/${project.slug}/`,
    sameAs: project.link,
    keywords: project.deliverables.join(', '),
    creator: { '@id': `${SITE_URL}/#organization` },
    sourceOrganization: { '@type': 'Organization', name: project.client },
    // No `review` here: Google rejects reviews nested in CreativeWork, and reviews of
    // our own studio aren't eligible for review snippets. The quotes stay on the page.
  };

  return (
    <div className="strip-page">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }}
      />
      {/* Reading progress */}
      <motion.div className="fixed left-0 top-0 z-[80] h-1 w-full origin-left bg-lime strip:hidden" style={{ scaleX: progress }} />
      <ChapterRail chapters={chapters} wrapperId={CHAPTERS_ID} />

      <main className="bg-ink">
        <Strip title={project.title} chapters={chapters} bar={<HomeLink />} back={<BackLink />}>
          <Hero project={project} />

          <div id={CHAPTERS_ID} className="strip:flex strip:h-full strip:shrink-0">
            {/* Overview: what it was, who for, what was delivered */}
            <Chapter meta={meta('overview')} title="In short">
              <div className="grid gap-14 lg:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)] lg:gap-24 strip:flex strip:items-end strip:gap-[5vw]">
                <p className="font-display text-[clamp(1.6rem,3.1vw,2.9rem)] font-medium leading-[1.2] tracking-tight text-paper strip:w-[clamp(34rem,48vw,56rem)] strip:shrink-0 strip:self-start strip:pt-2 strip:text-[clamp(1.7rem,min(2.9vw,5.4vh),3.4rem)]">
                  {project.summary}
                </p>

                <aside
                  className="strip:flex strip:shrink-0 strip:items-end strip:gap-[3vw]"
                >
                  {!project.brandStory && !project.workStory && (
                    <div className="mb-8 aspect-[2/1] overflow-hidden rounded-tile border border-ink-3 strip:mb-0 strip:aspect-square strip:h-[min(44vh,26rem)]">
                      <ProjectLogo project={project} />
                    </div>
                  )}
                  <div className="strip:w-[31rem]">
                    <dl>
                      {[
                        ['Client', project.client],
                        ['Role', project.role],
                      ].map(([k, v]) => (
                        <div key={k} className="grid grid-cols-[6rem_1fr] gap-4 border-t border-ink-3 py-4 strip:py-3">
                          <dt className="label pt-0.5 text-mute">{k}</dt>
                          <dd className="font-display font-bold">{v}</dd>
                        </div>
                      ))}
                      <div className="grid grid-cols-[6rem_1fr] gap-4 border-y border-ink-3 py-4 strip:py-3">
                        <dt className="label pt-0.5 text-mute">Live</dt>
                        <dd>
                          <a
                            href={project.link}
                            data-umami-event="Visit project"
                            data-umami-event-project={project.slug}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="font-display font-bold text-lime underline decoration-lime/40 underline-offset-4 transition-colors hover:decoration-lime"
                          >
                            Visit project
                          </a>
                        </dd>
                      </div>
                    </dl>

                    <div className="grid grid-cols-[6rem_1fr] gap-4 py-4 strip:py-3">
                      <h3 className="label pt-0.5 text-mute">Delivered</h3>
                      <ul className="grid gap-x-6 gap-y-1.5 text-paper/85 strip:grid-cols-2">
                        {project.deliverables.map((d) => (
                          <li key={d}>{d}</li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </aside>
              </div>
            </Chapter>

            {project.stats && (
              <Chapter meta={meta('results')} title="Results at a glance">
                <dl className="grid gap-x-10 gap-y-14 sm:grid-cols-2 lg:grid-cols-4 strip:flex strip:gap-[4vw]">
                  {project.stats.map((st, i) => (
                    <div
                      key={st.label}
                      className="flex flex-col gap-3 [--stat:clamp(2.6rem,4.6vw,4.2rem)] strip:justify-end strip:gap-5 strip:pb-[calc(var(--step)*9vh)] strip:[--stat:clamp(6rem,20vh,14rem)]"
                      style={{ ['--step' as string]: i }}
                    >
                      <dt className="order-2 text-lg text-paper/80">{st.label}</dt>
                      <dd className="order-1">
                        <GlyphText text={st.value} size="var(--stat)" className="text-lime" hoverColor="var(--color-paper)" decorative interactive />
                        <span className="sr-only">{st.value}</span>
                      </dd>
                      {st.note && <dd className="order-3 text-mute">{st.note}</dd>}
                    </div>
                  ))}
                </dl>
                {project.footnote && <p className="mt-6 max-w-3xl text-sm leading-relaxed text-mute strip:mt-0 strip:w-80 strip:shrink-0 strip:self-end">{project.footnote}</p>}
              </Chapter>
            )}

            {(project.preview || project.screens) && (
              <Chapter meta={meta('website')} title="The live site">
                <Website project={project} />
              </Chapter>
            )}

            {project.brandStory && BrandStory && <BrandStory meta={meta('brand-story')} guide={project.brandStory.guide} />}

            {project.workStory && <WorkStory meta={meta('work-story')} />}

            {project.gallery && (
              <Chapter meta={meta('identity')} title="The identity">
                <Identity gallery={project.gallery} />
              </Chapter>
            )}

            {project.guide && <GuideReel guide={project.guide} meta={meta('guide')} />}

            {project.comparisons && (
              <Chapter meta={meta('compare')} title="Before and after" aside={<p>Drag across each page to compare the old store with the rebuild.</p>}>
                <Compare items={project.comparisons} host={host} note={project.comparisonNote} />
              </Chapter>
            )}

            {project.walkthrough && (
              <Chapter meta={meta('panel')} title={project.walkthrough.title} aside={<p>{project.walkthrough.blurb}</p>}>
                <PanelCard walkthrough={project.walkthrough} />
              </Chapter>
            )}

            <Chapter meta={meta('story')} title={project.brandStory || project.workStory ? 'The project' : 'The story'}>
              <Story sections={project.sections} />
            </Chapter>

            {reviews.length > 0 && (
              <Chapter meta={meta('review')} title="Kind words">
                <div className="mx-auto flex max-w-6xl flex-col gap-6 strip:mx-0 strip:w-[min(62vw,64rem)] strip:max-w-none strip:shrink-0">
                  {reviews.map((t) => (
                    <TestimonialCard key={t.author} testimonial={t} />
                  ))}
                </div>
              </Chapter>
            )}
          </div>

          <PixelEdge />

          {/* Next project */}
          <Link
            href={`/pages/${next.slug}`}
            onPointerEnter={() => setNextHover(true)}
            onPointerLeave={() => setNextHover(false)}
            className="block bg-lime px-5 py-20 text-ink sm:px-8 strip:relative strip:-ml-0.5 strip:flex strip:h-full strip:w-(--strip-vw,100vw) strip:shrink-0 strip:items-center strip:px-10"
          >
            <div className="mx-auto max-w-[1440px] strip:w-full strip:max-w-none">
              <GlyphText text={next.glyphTitle} fit="width" hovered={nextHover} hoverColor="currentColor" />
              <span className="mt-10 flex items-center gap-5 font-display text-[clamp(1.2rem,2vw,1.8rem)] font-bold">
                <ClientMark slug={next.slug} className="h-14 w-auto sm:h-20" />
                Next project
              </span>
            </div>
          </Link>
        </Strip>
      </main>
      <Footer />
    </div>
  );
}
