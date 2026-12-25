/**
 * The words of the Archovia brand story, one entry per scene. Headings follow the client's guide: tight capitals with one
 * accent word. On our site that word is set apart by colour alone, and their italic only appears in the type scene.
 */
export type Line = { text: string; accent?: boolean }[];
export type SceneCopy = { id: string; heading: Line[]; body: string; /** The scene's background */ on: 'dark' | 'light' };

export const COPY: SceneCopy[] = [
  {
    id: 'line',
    heading: [[{ text: 'Every building' }], [{ text: 'starts as a ' }, { text: 'line', accent: true }]],
    body: 'So does this identity. Archovia is an architecture, interior and product design studio, and its brand begins with one stroke on the drawing board.',
    on: 'dark',
  },
  {
    id: 'house',
    heading: [[{ text: 'The line grows' }], [{ text: 'into a ' }, { text: 'house', accent: true }]],
    body: 'It breaks into walls, a gable and a doorway. Level markers give the height of each floor, the way they do on an elevation.',
    on: 'light',
  },
  {
    id: 'axon',
    heading: [[{ text: 'Seen from' }], [{ text: 'thirty ' }, { text: 'degrees', accent: true }]],
    body: 'Architects show depth on an isometric grid, where every edge keeps its true length. Three storeys stack up on it, then lift apart.',
    on: 'dark',
  },
  {
    id: 'mark',
    heading: [[{ text: 'Three parts' }], [{ text: 'on one ' }, { text: 'grid', accent: true }]],
    body: 'The storeys flatten into the mark: an arch, a gable and a wall that turns back on itself. Bars are two units thick and the gaps between them are one.',
    on: 'light',
  },
  {
    id: 'colour',
    heading: [[{ text: 'Charcoal,' }], [{ text: 'travertine' }], [{ text: 'and ' }, { text: 'brick', accent: true }]],
    body: 'Taken apart, the mark is the palette: nine colours from the building site. Ink covers about 60% of a layout and oxblood only 4%.',
    on: 'dark',
  },
  {
    id: 'type',
    heading: [[{ text: 'Type set' }], [{ text: 'to ' }, { text: 'measure', accent: true }]],
    body: '“Mekân” is Turkish for a space or a place. Space Grotesk says it loudly, Inter explains it and JetBrains Mono gives the dimensions. Instrument Serif is saved for one word at a time.',
    on: 'light',
  },
  {
    id: 'plan',
    heading: [[{ text: 'Drawn, ' }, { text: 'not', accent: true }], [{ text: 'decorated' }]],
    body: 'The graphic layer is borrowed from construction drawings: grid axes, dimension strings, door swings. This floor plan draws itself on the studio’s website.',
    on: 'dark',
  },
  {
    id: 'sheets',
    heading: [[{ text: 'Ten sheets,' }], [{ text: 'one drawing ' }, { text: 'set', accent: true }]],
    body: 'The brand guide is numbered like a set of plans, from the cover at A-000 to the applications at A-701.',
    on: 'light',
  },
  {
    id: 'applications',
    heading: [[{ text: 'Handed over,' }], [{ text: 'ready to ' }, { text: 'use', accent: true }]],
    body: 'The same pieces make the website, the business card, the letterhead, the posts and the studio plaque.',
    on: 'dark',
  },
];
