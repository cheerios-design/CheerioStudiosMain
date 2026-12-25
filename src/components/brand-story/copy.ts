/** The words of the brand story, one entry per scene. Headings follow the SDMT guide: capitals, with one outlined word. */
export type Line = { text: string; outline?: boolean }[];
export type SceneCopy = { id: string; heading: Line[]; body: string; /** Colour of the text on this scene's background */ on: 'dark' | 'light' };

export const COPY: SceneCopy[] = [
  {
    id: 'lamp',
    heading: [[{ text: 'Every film starts' }], [{ text: 'in the ' }, { text: 'dark', outline: true }]],
    body: 'So does this identity. It belongs to the cinema and digital media club of Bolu Abant İzzet Baysal University, and it begins with one lamp.',
    on: 'dark',
  },
  {
    id: 'eye',
    heading: [[{ text: 'Someone is' }], [{ text: 'watching', outline: true }]],
    body: 'The lamp opens into an eye. A dusk pupil with two glints stands for the viewer, and for whoever is behind the camera.',
    on: 'dark',
  },
  {
    id: 'iris',
    heading: [[{ text: 'Seen through' }], [{ text: 'the ' }, { text: 'lens', outline: true }]],
    body: 'Seven blades close around the pupil like a camera aperture. The camera and the person behind it become one object.',
    on: 'light',
  },
  {
    id: 'badge',
    heading: [[{ text: 'One circle,' }], [{ text: 'seven', outline: true }, { text: ' blades' }]],
    body: 'Every part shares the same centre. The blades repeat every 51.43°, and the club’s full name fills the ring.',
    on: 'dark',
  },
  {
    id: 'colour',
    heading: [[{ text: 'Dark house,' }], [{ text: 'screen white,' }], [{ text: 'periwinkle', outline: true }]],
    body: 'Taken apart, the badge is the palette: nine colours sampled from the dark of a screening room and the light on its screen.',
    on: 'dark',
  },
  {
    id: 'type',
    heading: [[{ text: 'Type that' }], [{ text: 'calls ' }, { text: 'action', outline: true }]],
    body: '“Motor!” is the call to roll on a Turkish set. Anton shouts it, Space Grotesk explains it and Space Mono prints the timecode.',
    on: 'light',
  },
  {
    id: 'set',
    heading: [[{ text: 'Filmed, ' }, { text: 'not', outline: true }], [{ text: 'decorated' }]],
    body: 'The graphic layer is borrowed from a film set. Slates, frame numbers and timecodes all carry information.',
    on: 'dark',
  },
  {
    id: 'teams',
    heading: [[{ text: 'Nine teams,' }], [{ text: 'one ' }, { text: 'sheet', outline: true }]],
    body: 'The club’s teams share a contact sheet. Colour shifts by one in each row, so the grid reads as a diagonal.',
    on: 'light',
  },
  {
    id: 'applications',
    heading: [[{ text: 'Now playing' }], [{ text: 'everywhere', outline: true }]],
    body: 'The same pieces make the website, the posts, the tickets at the door and the badge on every lanyard.',
    on: 'dark',
  },
];
