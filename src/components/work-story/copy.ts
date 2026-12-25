/**
 * The words of the work story, one entry per scene, all taken from the case study in site.ts.
 * Headings follow the Key Leaves guide: capitals, a thin line that sets up and a bold one that lands, with one coloured phrase.
 */
export type Word = { text: string; hot?: boolean };
export type Line = { words: Word[]; bold?: boolean };
export type SceneCopy = { id: string; heading: Line[]; body: string; note?: string; /** Which colours read on this scene's ground */ on: 'dark' | 'light' | 'yellow' };

const thin = (text: string): Line => ({ words: [{ text }] });
const bold = (...words: (string | Word)[]): Line => ({ bold: true, words: words.map((w) => (typeof w === 'string' ? { text: w } : w)) });
const hot = (text: string): Word => ({ text, hot: true });

export const COPY: SceneCopy[] = [
  {
    id: 'drop',
    heading: [thin('After the last'), thin('note, the pads'), bold('stay ', hot('wet'))],
    body: 'Key Leaves makes the gear that fixes it: care products for saxophones and woodwinds, used by first-year students and touring professionals.',
    on: 'dark',
  },
  {
    id: 'horn',
    heading: [thin('One store for'), bold('every ', hot('player'))],
    body: 'On 28 July 2026 we took over the Shopify storefront and the email program, with one job: help each player find the right gear for their horn and their problem.',
    on: 'dark',
  },
  {
    id: 'before',
    heading: [thin('The old store'), bold('asked what'), bold('you ', hot('play'))],
    body: 'The home page was a plain row of instruments above a grid of product photos. A player with a sore thumb had to know what to look for.',
    on: 'dark',
  },
  {
    id: 'after',
    heading: [thin('The new one'), bold('also asks'), bold('what ', hot('hurts'))],
    body: 'Shoppers start from the instrument, or from the problem they want solved: clean and protect, comfort and fit, or learn and play.',
    on: 'dark',
  },
  {
    id: 'filters',
    heading: [thin('Filters that'), bold('fit the ', hot('horn'))],
    body: 'Alto, tenor, soprano or bari, then the solution. Every choice lives in a link you can share, and on phones the filters open as a drawer.',
    on: 'dark',
  },
  {
    id: 'product',
    heading: [thin('Pick a finish,'), bold('stay on'), bold('the ', hot('page'))],
    body: 'Product pages were rebuilt around tabbed content, with a sticky add-to-cart bar and a cart that fills without a reload.',
    on: 'light',
  },
  {
    id: 'pages',
    heading: [thin('Twelve pages,'), bold('one ', hot('system'))],
    body: 'More than 120 theme changes shipped between 31 August and 9 October, all on one shared stylesheet and type system.',
    on: 'dark',
  },
  {
    id: 'editor',
    heading: [thin('Then we'), bold('handed over'), bold('the ', hot('keys'))],
    body: 'The new sections are reusable blocks. The Key Leaves team edits them in Shopify without touching code.',
    on: 'dark',
  },
  {
    id: 'email',
    heading: [thin('Ten flows that'), bold('send'), bold(hot('themselves'))],
    body: 'We restyled the newsletter sign-up, fixed it on phones and put ten Klaviyo flows live. Measured 30 days on 30 days, revenue from the welcome series alone rose 330%.',
    on: 'light',
  },
  {
    id: 'funnel',
    heading: [thin('More carts,'), bold('more'), bold(hot('checkouts'))],
    body: 'More shoppers add to cart and more of them carry on, lifting the cart-to-checkout rate from 65% to 73%.',
    on: 'dark',
  },
  {
    id: 'total',
    heading: [thin('It paid off'), bold('in ', hot('92 days'))],
    body: 'In the 28 days after the redesigned pages went live, net sales rose 29% and average order value 49%.',
    note: 'Shopify Analytics and Klaviyo. 28 July to 27 October 2026, against the 92 days before. The period includes back-to-school, so part of the lift is seasonal.',
    on: 'yellow',
  },
];
