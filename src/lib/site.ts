import type { IconName } from './glyph/icons';

/** Mirrors --color-lime, for places that can't read CSS variables (SVG fill attributes) */
export const LIME = '#D4FF1F';

export const SITE_URL = 'https://www.cheeriostudios.com';

export const SITE_NAME = 'Cheerio Studios';

export const SITE_DESCRIPTION =
  'Cheerio Studios is a digital creative studio specializing in brand identity, web design & development, strategy & consulting, and digital asset management.';

/** Link-preview card from brand-kit/web/og-image-1200x630.png */
export const OG_IMAGE = {
  url: '/brand/og-image.png',
  width: 1200,
  height: 630,
  alt: 'Cheerio Studios — Digital Creative Studio',
};

export const EMAIL = 'sam.d@cheeriostudios.com';

/** Calendly page for the free strategy session */
/**
 * Umami Cloud website ID (cookieless analytics, no consent banner needed).
 * Leave empty to switch analytics off; the script only loads when this is set.
 */
export const UMAMI_WEBSITE_ID = '58e97d9e-8e99-4673-ac0b-3c66863266f7';

/** Send a custom event to Umami. Never pass personal data (names, emails, messages). */
export function track(event: string, data?: Record<string, string | number>) {
  if (typeof window === 'undefined') return;
  (window as unknown as { umami?: { track: (e: string, d?: object) => void } }).umami?.track(event, data);
}

export const BOOKING_URL = 'https://calendly.com/sam-d-cheeriostudios';

export const CONTACT_LINKS = [
  { name: 'LinkedIn', url: 'https://www.linkedin.com/in/sam-daramroei/' },
  { name: 'Email', url: `mailto:${EMAIL}` },
  { name: 'Instagram', url: 'https://www.instagram.com/cheerio.studio/' },
];

export const SERVICES: { title: string; copy: string; icons: [IconName, IconName] }[] = [
  {
    title: 'Brand Identity',
    copy: 'Identity systems that stay consistent on every platform, from the logo down to the last social tile.',
    icons: ['eye', 'smiley'],
  },
  {
    title: 'Web Design & Development',
    copy: 'Fast, responsive websites built on modern tech, designed to convert and ready to grow.',
    icons: ['browser', 'arrowRight'],
  },
  {
    title: 'Strategy & Consulting',
    copy: 'Clear, defensible goals for your digital presence, and a plan that ties every decision back to them.',
    icons: ['target', 'plus'],
  },
  {
    title: 'Asset Management',
    copy: 'One organised home for your brand materials, so every file your team grabs is the right one.',
    icons: ['grid', 'flower'],
  },
  {
    title: 'Social & Content',
    copy: 'Campaigns, interviews and social storytelling that give your community a reason to show up, then keep coming back.',
    icons: ['heart', 'steps'],
  },
  {
    title: 'Maintenance & Support',
    copy: 'Ongoing care that keeps everything running long after launch day.',
    icons: ['bolt', 'heart'],
  },
  {
    title: 'Digital Design',
    copy: 'User-centred interfaces where the aesthetics and the usability pull in the same direction.',
    icons: ['pointer', 'smiley'],
  },
];

export type Testimonial = {
  quote: string;
  author: string;
  /** Who the author is, in English */
  context: string;
  rating: number;
  source: string;
  /** Case study this review belongs to, if any */
  projectSlug?: string;
};

/** Add a review here and it appears on the homepage (and on its case study, if projectSlug is set) */
export const TESTIMONIALS: Testimonial[] = [
  {
    quote:
      'Working with Sam and Cheerio Studios was truly both enjoyable and easy. Sam managed the brand design and website design process beautifully, checking and testing everything multiple times. We wish him and his team continued success!',
    author: 'Archovia',
    context: 'Architecture & interior design studio',
    rating: 5,
    source: 'Google review, translated from Turkish',
    projectSlug: 'archovia',
  },
  {
    quote:
      'Working with Cheerio Studios was such a refreshing journey! They map out everything that needs to be done and work closely with you to make sure that everything is working like a charm!',
    author: 'Sinema ve Dijital Medya Topluluğu',
    context: 'BAIBÜ Cinema & Digital Media Society',
    rating: 5,
    source: 'Google review',
    projectSlug: 'baibu-cinema',
  },
];

export type Project = {
  slug: string;
  title: string;
  /** Title for the glyph typeface — line breaks where the big type should wrap */
  glyphTitle: string;
  client: string;
  role: string;
  subtitle: string;
  summary: string;
  link: string;
  deliverables: string[];
  /** Client logo on its own brand background: homepage logo wall and case study overview. Without one, the client name is set in type. */
  logo?: { src: string; alt: string; bg: string; width: number; height: number };
  /** Screenshot of the live site, shown in a browser frame on the case study */
  preview?: { src: string; alt: string };
  /** Brand assets shown as square tiles under the preview; bg fills around transparent images */
  gallery?: { src: string; alt: string; bg: string; caption: string; fill?: boolean }[];
  /** Shows the scroll-driven brand story (components/brand-story, drawn for SDMT) before the identity tiles */
  brandStory?: boolean;
  /** Full brand guide (a standalone page in public/) and a few of its sheets as screenshots */
  guide?: { href: string; sheets: { src: string; alt: string; caption: string; width: number; height: number }[] };
  /** Interactive walkthrough subpage, featured as a card on the case study */
  walkthrough?: { href: string; title: string; blurb: string; image: { src: string; alt: string } };
  /** Headline results, shown in big glyph numbers under the meta strip */
  stats?: { value: string; label: string; note?: string }[];
  /** Screens from the live site, each in a browser frame */
  screens?: { src: string; alt: string; caption: string; path: string }[];
  /** Same page before and after, compared with a drag slider */
  comparisonNote?: string;
  comparisons?: { before: { src: string; alt: string }; after: { src: string; alt: string }; caption: string; path: string }[];
  /** Small print under the results (data sources, caveats) */
  footnote?: string;
  sections: { heading: string; body: string }[];
};

export const PROJECTS: Project[] = [
  {
    slug: 'archovia',
    title: 'Archovia',
    glyphTitle: 'ARCHOVIA',
    client: 'Archovia',
    role: 'Brand & Web Designer, Developer',
    subtitle: 'Brand Identity & Editorial Website for an Architecture Studio',
    summary:
      'A complete identity and a brutalist, editorial website for an architecture and interior design studio: an isometric mark, a drafting-inspired visual language and a fast, scroll-driven site.',
    link: 'https://cheerios-design.github.io/archovia-website/',
    logo: {
      src: '/assets/projects/archovia-lockup.webp',
      alt: 'Archovia logo',
      bg: '#6E1A27',
      width: 1200,
      height: 1119,
    },
    preview: {
      src: '/assets/projects/archovia-preview.webp',
      alt: 'Homepage of the Archovia website, with the studio name in giant black type above a lakeside house',
    },
    gallery: [
      {
        src: '/assets/projects/archovia-lockup.webp',
        alt: 'Archovia stacked logo lockup in off-white on near-black',
        bg: '#0E0D0C',
        caption: 'Stacked lockup',
      },
      {
        src: '/assets/projects/archovia-avatar.webp',
        alt: 'Archovia mark in off-white on an oxblood square',
        bg: '#6E1A27',
        caption: 'Oxblood avatar',
        fill: true,
      },
      {
        src: '/assets/projects/archovia-mark-outline.webp',
        alt: 'Outline version of the Archovia mark, stacked chevrons on an isometric grid, in black on off-white',
        bg: '#EFEBE4',
        caption: 'Outline mark',
      },
    ],
    guide: {
      href: '/work/archovia-brand-identity.html',
      sheets: [
        {
          src: '/assets/projects/archovia-sheet-construction.webp',
          width: 1400,
          height: 1000,
          alt: 'Brand guide sheet A-102: the Archovia mark drawn on an isometric 30° grid with its modules, bar and gap units, clear space and minimum sizes',
          caption: 'Construction, sheet A-102',
        },
        {
          src: '/assets/projects/archovia-sheet-colour.webp',
          width: 1400,
          height: 1100,
          alt: 'Brand guide sheet A-201: the nine-colour palette of ink, paper, concrete greys and oxblood, with area proportions and contrast ratings',
          caption: 'Colour, sheet A-201',
        },
        {
          src: '/assets/projects/archovia-sheet-applications.webp',
          width: 1400,
          height: 1100,
          alt: 'Brand guide sheet A-701: the identity applied to the website, a business card, letterhead, social post, story and an oxblood studio plaque',
          caption: 'Applications, sheet A-701',
        },
      ],
    },
    deliverables: [
      'Logo & Brand Identity',
      'Brand Guidelines & Tokens',
      'Web Design',
      'Front-End Development',
      'Motion Design',
      'Accessibility',
    ],
    sections: [
      {
        heading: 'A Studio That Looked Like Every Other',
        body: 'Archovia was a young architecture, interior and product design studio with no consistent identity. Architecture studios sell with images, yet most of their websites look the same: a grid of photos and a contact page. Archovia needed a brand and a site that felt like the studio itself, precise, confident and crafted, without burying the work under effects or slowing it down.',
      },
      {
        heading: 'Drawn on an Isometric Grid',
        body: 'I borrowed the language of the drawing board. The mark is built on an isometric 30° grid, stacked chevrons that read as both a roofline and an "A", with strict rules for clear space and minimum size. The palette is mostly ink and paper, with oxblood used sparingly as the accent, and four free typefaces cover display, body, a single italic accent word and measurements. On the website, each section is a poster-style "plate", and the details come straight from technical drawings: dimension strings, level markers, grid axes and a floor plan that draws itself as you scroll.',
      },
      {
        heading: 'What the Studio Took Home',
        body: 'The studio received a full brand kit: logo, lockup and wordmark variants in SVG and PNG, an app icon and social avatar, design tokens and a ten-sheet identity guide covering construction, colour, type, components and applications. The site is built on Astro with Tailwind CSS, GSAP and Lenis and ships as static pages. Curtain page transitions and magnetic buttons give it a tactile feel, while responsive WebP images, videos that only play when visible and self-hosted fonts keep it quick, and every animation switches off for visitors who prefer reduced motion.',
      },
    ],
  },
  {
    slug: 'rising-generation',
    title: 'Rising Generation',
    glyphTitle: 'RISING\nGENERATION',
    client: 'Rising Gen Europe',
    role: 'Community Coordinator & Cross-Cultural Writer',
    subtitle: 'Global Community Engagement & Cross-Cultural Storytelling',
    summary:
      'Member interviews, social campaigns and newsletters built around the people in the network, plus templates so regional leaders across Europe could post in the same voice.',
    link: 'https://www.instagram.com/risinggeneurope/',
    logo: {
      src: '/assets/projects/rising-gen-mark.svg',
      alt: 'RisingGen logo',
      bg: '#FFFFFF',
      width: 1000,
      height: 1000,
    },
    deliverables: [
      'Student & Mentor Interviews',
      'Social Media Campaigns',
      'Newsletter Updates',
      'Regional Template Packages',
    ],
    sections: [
      {
        heading: 'Dozens of Countries, One Feed',
        body: "Rising Gen Europe connects young adults across dozens of countries and languages. Its channels were mostly announcements, so members rarely saw themselves in them, and each regional chapter shared updates its own way. The goal was to get more members to the summits and events.",
      },
      {
        heading: 'Members Tell the Story',
        body: "I interviewed students, mentors and local leaders and built the social campaigns and newsletter updates around their own words instead of announcements. I also designed template packages so regional leaders could share updates in their own communities and still look like one organisation.",
      },
      {
        heading: 'What Changed',
        body: "Content shifted from broadcasts to member stories, and regional chapters posted from shared templates. Registrations and check-ins at the global summits went up after the story-led campaigns ran.",
      },
    ],
  },
  {
    slug: 'baibu-cinema',
    title: 'SDMT Cinema & Digital Media Society',
    glyphTitle: 'SDMT CINEMA\n& DIGITAL MEDIA',
    client: 'BAIBÜ Cinema & Digital Media Society',
    role: 'Brand Designer & Full-Stack Developer',
    subtitle: 'Brand Identity, Public Website & Club Management Panel',
    summary:
      'An identity, a public site and the management panel the club runs on: events and door check-in, a cash ledger, applications, films and the team behind one sign-in.',
    link: 'https://baibusdmt.vercel.app/',
    logo: {
      src: '/assets/projects/sdmt-lockup.webp',
      alt: 'SDMT logo',
      bg: '#FDFFFC',
      width: 1400,
      height: 452,
    },
    preview: {
      src: '/assets/projects/sdmt-preview.webp',
      alt: 'Homepage of the SDMT website, with the headline "Film çekiyoruz" over a purple backdrop',
    },
    brandStory: true,
    gallery: [
      {
        src: '/assets/projects/sdmt-badge.webp',
        alt: 'SDMT badge: a periwinkle camera aperture closing around an eye, ringed by the club name and "BAİBU . 2023"',
        bg: '#15162A',
        caption: 'Primary badge',
      },
      {
        src: '/assets/projects/sdmt-lockup.webp',
        alt: 'SDMT horizontal lockup: the aperture eye beside the SDMT wordmark, with the full club name beneath',
        bg: '#FDFFFC',
        caption: 'Horizontal lockup',
      },
      {
        src: '/assets/projects/sdmt-badge-mono.webp',
        alt: 'SDMT badge in single dark ink on a periwinkle background',
        bg: '#92A2D3',
        caption: 'Single ink on periwinkle',
      },
    ],
    guide: {
      href: '/work/sdmt-brand-identity.html',
      sheets: [
        {
          src: '/assets/projects/sdmt-sheet-mark.webp',
          width: 1400,
          height: 1000,
          alt: 'Brand guide sheet S-101: the SDMT badge explained as a ring of type, a seven-blade iris and an eye, with lockup, wordmark and app icon variants',
          caption: 'The mark and lockups, sheet S-101',
        },
        {
          src: '/assets/projects/sdmt-sheet-colour.webp',
          width: 1400,
          height: 1100,
          alt: 'Brand guide sheet S-201: the nine-colour palette of ink, screen white, periwinkle and dusk indigo, with proportions, contrast ratings and band order',
          caption: 'Colour, sheet S-201',
        },
        {
          src: '/assets/projects/sdmt-sheet-applications.webp',
          width: 1400,
          height: 1100,
          alt: 'Brand guide sheet S-701: the identity applied to the website, a lanyard badge, social post, story, reels cover and event ticket',
          caption: 'Applications, sheet S-701',
        },
      ],
    },
    walkthrough: {
      href: '/pages/baibu-cinema/panel/',
      title: 'Inside the panel',
      blurb: 'Follow one film night through the management panel, from the first draft to the QR scan at the door, on the club’s own interface with demo data.',
      image: {
        src: '/assets/projects/sdmt-panel/dashboard.webp',
        alt: 'The SDMT panel overview with cash balance, payments waiting, new applications and the next event',
      },
    },
    deliverables: [
      'Brand Identity Guidelines',
      'Public Website',
      'Management Panel',
      'Event Ticketing & QR Check-In',
      'Role-Based Access & 2FA',
      'Printable ID Badges',
    ],
    sections: [
      {
        heading: 'Chats Were the Whole System',
        body: 'The cinema and digital media club had a committed core team and no shared way of working. Events, bank-transfer payments, applications and team tasks were spread across group chats and spreadsheets, so every screening depended on a few people remembering everything. The club also had no identity of its own to put on a poster.',
      },
      {
        heading: 'An Aperture That Becomes an Eye',
        body: 'The mark reads from the outside in: a ring of type, a seven-blade iris and a pupil, so the camera and the person behind it are drawn as one object. Around it sits a nine-colour palette of ink, screen white, periwinkle and dusk indigo, and a ten-sheet guide covering lockups, type and applications, from reels covers to the lanyard badges the team wears at events.',
      },
      {
        heading: 'Registration on the Event Page',
        body: 'The public site carries that identity into motion and does the club\'s front-of-house work: event pages where students reserve a seat, a page for the club\'s short films with full credits, the charter and a join form. Every public form is checked on the server, rate-limited and trapped for bots, and the motion switches off for visitors who ask for reduced motion.',
      },
      {
        heading: 'One Panel Behind It',
        body: 'The club runs from a private panel with 11 sections behind one sign-in: events and tickets, a cash ledger, applications, tasks, announcements, films and members. Three roles see only what they need, and the database enforces that, not just the menu. The walkthrough follows one film night through it.',
      },
      {
        heading: 'What the Club Has Now',
        body: 'Members apply on the site and get a reply from the panel. Tickets are confirmed, emailed and scanned at the door from one screen, and every lira goes into a ledger that can\'t be edited after the fact. The next committee inherits the system and the brand together, with the guide to keep both consistent.',
      },
    ],
  },
  {
    slug: 'key-leaves',
    title: 'Key Leaves',
    glyphTitle: 'KEY LEAVES',
    client: 'Key Leaves',
    role: 'Shopify Developer, UX Designer & Email Marketer',
    subtitle: 'Shopify Storefront Rebuild & Klaviyo Email Program',
    summary:
      'A rebuilt Shopify storefront and email program for a saxophone and woodwind care brand: shop by instrument or by problem, clearer product pages and ten automated Klaviyo flows. In the first 92 days, sales rose 21% and orders 24%.',
    link: 'https://keyleaves.com/',
    logo: {
      src: '/assets/projects/key-leaves/logo.webp',
      alt: 'Key Leaves logo',
      bg: '#FFFFFF',
      width: 1200,
      height: 285,
    },
    preview: {
      src: '/assets/projects/key-leaves/home.webp',
      alt: 'Key Leaves homepage with green "Explore Solutions" and "All Instruments" cards beside illustrated saxophone tiles and a row of instrument icons',
    },
    stats: [
      { value: '+21%', label: 'Total sales', note: '92 days vs the 92 before' },
      { value: '+24%', label: 'Orders', note: '92 days vs the 92 before' },
      { value: '+47%', label: 'Shoppers reaching checkout', note: '92 days vs the 92 before' },
      { value: '+282%', label: 'Email-attributed revenue', note: 'Last 30 days vs the 30 before' },
    ],
    comparisons: [
      {
        before: { src: '/assets/projects/key-leaves/home-before.webp', alt: 'The old Key Leaves homepage: a plain "Shop by instrument" row of icons above a grid of product photos' },
        after: { src: '/assets/projects/key-leaves/home.webp', alt: 'The new Key Leaves homepage: green "Explore Solutions" and "All Instruments" cards beside illustrated tiles for Clean & Protect, Comfort & Fit and Learn & Play' },
        caption: 'Homepage',
        path: '',
      },
      {
        before: { src: '/assets/projects/key-leaves/collection-before.webp', alt: 'The old saxophone collection page with a plain filter list and outlined add-to-cart buttons' },
        after: { src: '/assets/projects/key-leaves/collection.webp', alt: 'The new saxophone collection page with grouped instrument and solution filters, an active-filter chip and solid green add-to-cart buttons' },
        caption: 'Saxophone collection',
        path: 'collections/saxophone',
      },
      {
        before: { src: '/assets/projects/key-leaves/product-before.webp', alt: 'The old RULON thumb rest product page with finishes in a dropdown and a black add-to-cart button' },
        after: { src: '/assets/projects/key-leaves/product.webp', alt: 'The new RULON thumb rest product page with finishes as pill buttons, a free-shipping note and a green add-to-cart button' },
        caption: 'Product page',
        path: 'products/rulon-ergonomic-saxophone-thumb-hook-rest',
      },
    ],
    comparisonNote: 'Before: the theme that was live until the redesign launched on 7 October 2026. After: the store today.',
    footnote:
      'Sources: Shopify Analytics and the Klaviyo dashboard, figures pulled 28 Oct 2026. Measured period 28 Jul – 27 Oct 2026, against 27 Apr – 27 Jul 2026. The measured period includes back-to-school, so part of the lift is seasonal.',
    deliverables: [
      'Shopify Theme Development',
      'UX & Conversion Design',
      'Collection Filtering',
      'Klaviyo Email Flows',
      'Analytics & UTM Tracking',
      'No-Code Editable Sections',
    ],
    sections: [
      {
        heading: 'The Brief',
        body: 'Key Leaves makes saxophone and woodwind care products, from key props and the RULON thumb rest to the Barinana bari sax cleaner, for players from first-year students to touring professionals. On 28 July 2026 Cheerio Studios took over the Shopify storefront and the email program, with one job: help each player find the right gear for their instrument and their problem and turn email into a sales channel.',
      },
      {
        heading: 'The Storefront',
        body: 'Between 31 August and 9 October we shipped more than 120 theme changes. Shoppers can now browse by instrument (alto, tenor, soprano, bari and more) or by the problem they want solved, with filters that live in shareable URLs and a drawer on phones. Product cards and product pages were rebuilt around tabbed, metafield-driven content, with a sticky add-to-cart bar and add to cart that never leaves the page. A new homepage, a reviews and awards page, a field-test proof page, an artist directory, a teachers page and a dealer locator give hesitant buyers reasons to trust the brand.',
      },
      {
        heading: 'A System the Client Can Run',
        body: 'Everything sits on one shared stylesheet and type system, and the new sections are reusable blocks the Key Leaves team can edit in Shopify without touching code. B2B application, contact, 404 and blog templates came out of the same system, so new pages look like the rest of the store from day one.',
      },
      {
        heading: 'Email That Earns',
        body: 'We restyled the newsletter sign-up to match the site and fixed its mobile layout, then put ten Klaviyo flows live: welcome, abandoned cart and checkout, browse abandonment, product cross-sells and sunset flows that clean out subscribers who never engage, which protects deliverability. UTM tagging on every campaign now makes email revenue visible in Google Analytics. In the latest 30 days, email-attributed revenue rose 282% and welcome-series revenue 330%.',
      },
      {
        heading: 'Results',
        body: 'Over the first 92 days, total sales rose 21% and orders 24% against the 92 days before. More shoppers add to cart (+32%) and more of them carry on to checkout (+47%), lifting the cart-to-checkout rate from 65% to 73%. The trend is still climbing: in the 28 days after the redesigned pages went live, net sales rose 29% and average order value 49%. Reported sessions also jumped, but part of that is bot traffic and a change in how Shopify counts visits, so we judge success by orders, revenue and the cart funnel.',
      },
    ],
  },
];
