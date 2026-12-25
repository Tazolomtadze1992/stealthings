// Placeholder book covers rendered as SVG data URIs.
// They're real <img> sources, so later phases (stacked-image crossfade,
// hover preloading) behave like they would with real cover art.

export type Book = {
  id: string
  title: string
  author: string
  coverSrc: string
}

export type Genre = {
  label: string
  books: Book[]
}

type Palette = { bg: string; fg: string; accent: string }

const W = 400
const H = 600

const esc = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')

// Break a title into lines of at most `max` characters.
function wrap(title: string, max: number) {
  const lines: string[] = []
  let line = ''
  for (const word of title.split(' ')) {
    if (line && (line + ' ' + word).length > max) {
      lines.push(line)
      line = word
    } else {
      line = line ? line + ' ' + word : word
    }
  }
  if (line) lines.push(line)
  return lines
}

// Shrink the font until the longest line fits in `width` (rough glyph width
// of ~0.62em for bold caps/serif — good enough for placeholders).
function fit(lines: string[], size: number, width: number, em = 0.62) {
  const longest = Math.max(...lines.map((l) => l.length))
  return Math.min(size, Math.floor(width / (longest * em)))
}

function textLines(
  lines: string[],
  x: number,
  y: number,
  size: number,
  fill: string,
  opts: { anchor?: string; weight?: number; family?: string; spacing?: number } = {},
) {
  const { anchor = 'middle', weight = 700, family = 'Georgia, serif', spacing = 0 } = opts
  return lines
    .map(
      (l, i) =>
        `<text x="${x}" y="${y + i * size * 1.05}" font-family="${family}" font-size="${size}" font-weight="${weight}" fill="${fill}" text-anchor="${anchor}" letter-spacing="${spacing}">${esc(l)}</text>`,
    )
    .join('')
}

// Four cover layouts, picked per book so a row never looks uniform.
const layouts = [
  // Big centred serif title with a rule
  (t: string, a: string, p: Palette) => {
    const lines = wrap(t.toUpperCase(), 10)
    const size = fit(lines, lines.length > 2 ? 52 : 62, 330, 0.72)
    return `
      <rect width="${W}" height="${H}" fill="${p.bg}"/>
      ${textLines(lines, W / 2, 190, size, p.fg)}
      <rect x="150" y="${210 + lines.length * size}" width="100" height="3" fill="${p.accent}"/>
      ${textLines([a.toUpperCase()], W / 2, 540, 20, p.fg, { weight: 400, family: 'Helvetica, Arial, sans-serif', spacing: 4 })}`
  },
  // Large circle motif, sans title at the bottom
  (t: string, a: string, p: Palette) => {
    const lines = wrap(t, 14)
    const size = fit(lines, 42, 340)
    return `
      <rect width="${W}" height="${H}" fill="${p.bg}"/>
      <circle cx="${W / 2}" cy="230" r="140" fill="${p.accent}"/>
      <circle cx="${W / 2 + 40}" cy="200" r="60" fill="${p.bg}" opacity="0.35"/>
      ${textLines(lines, W / 2, 450, size, p.fg, { family: 'Helvetica, Arial, sans-serif', weight: 800 })}
      ${textLines([a], W / 2, 560, 20, p.fg, { weight: 400, family: 'Helvetica, Arial, sans-serif' })}`
  },
  // Horizontal colour band, left-aligned title
  (t: string, a: string, p: Palette) => {
    const lines = wrap(t, 11)
    const size = fit(lines, 54, 330, 0.56)
    return `
      <rect width="${W}" height="${H}" fill="${p.bg}"/>
      <rect y="300" width="${W}" height="190" fill="${p.accent}"/>
      ${textLines(lines, 36, 120, size, p.fg, { anchor: 'start' })}
      ${textLines([a], 36, 550, 22, p.fg, { anchor: 'start', weight: 400, family: 'Helvetica, Arial, sans-serif' })}`
  },
  // Diagonal stripes behind a framed title
  (t: string, a: string, p: Palette) => {
    const lines = wrap(t.toUpperCase(), 9)
    const size = fit(lines, 48, 280, 0.7)
    const stripes = Array.from(
      { length: 12 },
      (_, i) => `<rect x="${i * 70 - 300}" y="-100" width="28" height="900" fill="${p.accent}" transform="rotate(25 200 300)"/>`,
    ).join('')
    return `
      <rect width="${W}" height="${H}" fill="${p.bg}"/>
      ${stripes}
      <rect x="40" y="150" width="320" height="${90 + lines.length * size}" fill="${p.bg}"/>
      ${textLines(lines, W / 2, 225, size, p.fg, { family: 'Helvetica, Arial, sans-serif', weight: 800 })}
      ${textLines([a], W / 2, 555, 20, p.fg, { weight: 400, family: 'Helvetica, Arial, sans-serif' })}`
  },
]

function cover(title: string, author: string, palette: Palette, layout: number) {
  const body = layouts[layout % layouts.length](title, author, palette)
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">${body}</svg>`
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`
}

// Each genre: label, palettes, and seven invented [title, author] pairs.
const raw: { label: string; palettes: Palette[]; books: [string, string][] }[] = [
  {
    label: 'Fantasy',
    palettes: [
      { bg: '#2b1d4a', fg: '#f5e6c4', accent: '#c79a3b' },
      { bg: '#0f3b3a', fg: '#e8f1e4', accent: '#4fb39a' },
      { bg: '#6b1f2a', fg: '#fbe9d0', accent: '#e0a84a' },
      { bg: '#f3e3c3', fg: '#3a2414', accent: '#a5502a' },
      { bg: '#1c2a5c', fg: '#f0e9ff', accent: '#8a7cf0' },
      { bg: '#33402a', fg: '#f1ead2', accent: '#b5c26a' },
      { bg: '#4a1438', fg: '#ffe3f1', accent: '#e46aa8' },
    ],
    books: [
      ['The Salt Crown', 'Ilse Marrow'],
      ['Ember of the Deep Wood', 'Tomas Vey'],
      ['A Throne of Moths', 'Rhea Calder'],
      ['The Glass Cartographer', 'Odile Fenn'],
      ['Nine Rivers Burning', 'Kasimir Holt'],
      ['The Last Lantern Keeper', 'Wren Abernathy'],
      ['Song of the Hollow King', 'Mira Solenne'],
    ],
  },
  {
    label: 'Mystery & Thriller',
    palettes: [
      { bg: '#111111', fg: '#f2f2f2', accent: '#d7263d' },
      { bg: '#e9e4d8', fg: '#141414', accent: '#a11d21' },
      { bg: '#1f2d3a', fg: '#e6edf3', accent: '#f2b134' },
      { bg: '#c9312c', fg: '#fff4e8', accent: '#1a1a1a' },
      { bg: '#2c3e2f', fg: '#eef3ea', accent: '#9bbf84' },
      { bg: '#f4d03f', fg: '#151515', accent: '#151515' },
      { bg: '#3b2f4a', fg: '#f3ecff', accent: '#c94f7c' },
    ],
    books: [
      ['The Quiet Room', 'Dana Locke'],
      ['Nobody Saw Margot', 'Elias Brandt'],
      ['Cold Harbor Lane', 'June Okafor'],
      ['Red Signal', 'Pieter Vos'],
      ['The Gardener Lies', 'Hollis Grey'],
      ['Second Witness', 'Ana Ruiz'],
      ['Under the Floorboards', 'Cass Merritt'],
    ],
  },
  {
    label: 'Business',
    palettes: [
      { bg: '#f6f3ec', fg: '#111111', accent: '#ff5a1f' },
      { bg: '#0b3d91', fg: '#ffffff', accent: '#5ec2ff' },
      { bg: '#111111', fg: '#ffffff', accent: '#ffd400' },
      { bg: '#e8f4ee', fg: '#0d3b2e', accent: '#1fa36b' },
      { bg: '#ffffff', fg: '#1b1b1b', accent: '#e63946' },
      { bg: '#ffcf56', fg: '#1a1a1a', accent: '#1a1a1a' },
      { bg: '#2a2a72', fg: '#f4f4ff', accent: '#ff7a59' },
    ],
    books: [
      ['Small Bets, Big Wins', 'Nora Patel'],
      ['The Slow Founder', 'Marcus Lind'],
      ['Compound', 'Jules Hartmann'],
      ['Teams That Ship', 'Priya Raman'],
      ['Say Less', 'Owen Achterberg'],
      ['The Pricing Room', 'Lena Duvall'],
      ['Leverage Without Noise', 'Samir Haddad'],
    ],
  },
  {
    label: 'Romance',
    palettes: [
      { bg: '#ffd6e0', fg: '#5a1030', accent: '#ff7aa2' },
      { bg: '#fff1e6', fg: '#6b2737', accent: '#f4a259' },
      { bg: '#b8e0d2', fg: '#22333b', accent: '#f28482' },
      { bg: '#cdb4db', fg: '#2b2d42', accent: '#ffafcc' },
      { bg: '#ffb4a2', fg: '#3d1f2b', accent: '#e5989b' },
      { bg: '#f9dcc4', fg: '#7a2e3a', accent: '#d1495b' },
      { bg: '#a2d2ff', fg: '#1d3557', accent: '#ffafcc' },
    ],
    books: [
      ['Summer at Marlow Bay', 'Clara Winslow'],
      ['The Wedding Planner', 'Bea Thornton'],
      ['Love, Unscheduled', 'Hana Mori'],
      ['Two Tickets to Lisbon', 'Gemma Rhodes'],
      ['The Rival Next Door', 'Amelie Grant'],
      ['Letters to Nobody', 'Theo Ashby'],
      ['Meet Me in May', 'Isla Carrow'],
    ],
  },
  {
    label: 'True Crime',
    palettes: [
      { bg: '#1a1a1a', fg: '#eeeeee', accent: '#8b0000' },
      { bg: '#d9d4c7', fg: '#1a1a1a', accent: '#5c5c5c' },
      { bg: '#0f1c2e', fg: '#dfe7f1', accent: '#4a6fa5' },
      { bg: '#3a3a3a', fg: '#ffffff', accent: '#c1121f' },
      { bg: '#efe9dd', fg: '#2b2b2b', accent: '#8a6d3b' },
      { bg: '#24161b', fg: '#f5e9ea', accent: '#a4243b' },
      { bg: '#556b6f', fg: '#f2f5f5', accent: '#1f2a2c' },
    ],
    books: [
      ['The Ledger Murders', 'Ruth Kessler'],
      ['A Town That Kept Quiet', 'Daniel Shaw'],
      ['Case 1147', 'Moira Byrne'],
      ['The Night Shift', 'Graham Ellis'],
      ['Paper Trail', 'Annika Holm'],
      ['Blood and Bail', 'Victor Reyes'],
      ['The Missing Summer', 'Corinne Blake'],
    ],
  },
  {
    label: 'Adventure',
    palettes: [
      { bg: '#e76f51', fg: '#fff8f0', accent: '#264653' },
      { bg: '#2a9d8f', fg: '#fffdf5', accent: '#e9c46a' },
      { bg: '#264653', fg: '#f6efe0', accent: '#f4a261' },
      { bg: '#f4a261', fg: '#2b1b0e', accent: '#e76f51' },
      { bg: '#1d3557', fg: '#f1faee', accent: '#a8dadc' },
      { bg: '#606c38', fg: '#fefae0', accent: '#dda15e' },
      { bg: '#bc6c25', fg: '#fefae0', accent: '#283618' },
    ],
    books: [
      ['North of Nowhere', 'Finn Callahan'],
      ['The Long Crossing', 'Sigrid Aune'],
      ['Ten Thousand Miles of Ice', 'Rafael Ortiz'],
      ['Desert Lights', 'Yara Nasser'],
      ['The Cartographer\'s Daughter', 'Elsie Ward'],
      ['Into the Green', 'Kofi Mensah'],
      ['Wild Summit', 'Petra Lang'],
    ],
  },
  {
    label: 'Biography',
    palettes: [
      { bg: '#f2efe9', fg: '#1b1b1b', accent: '#b08968' },
      { bg: '#111111', fg: '#ffffff', accent: '#ffffff' },
      { bg: '#e3d5ca', fg: '#2f2f2f', accent: '#7f5539' },
      { bg: '#d6ccc2', fg: '#22223b', accent: '#4a4e69' },
      { bg: '#fefae0', fg: '#283618', accent: '#bc6c25' },
      { bg: '#edf2f4', fg: '#2b2d42', accent: '#ef233c' },
      { bg: '#ccd5ae', fg: '#283618', accent: '#606c38' },
    ],
    books: [
      ['A Life in Ink', 'Margaret Hale'],
      ['The Engineer', 'Paul Okonkwo'],
      ['Field Notes', 'Iris Delacroix'],
      ['Before the Spotlight', 'Leo Marchetti'],
      ['Grit and Grace', 'Fatima Al-Sayed'],
      ['Self-Made', 'Henrik Strand'],
      ['The Quiet Revolutionary', 'Agnes Moreau'],
    ],
  },
  {
    label: 'Science Fiction',
    palettes: [
      { bg: '#0b0c10', fg: '#c5c6c7', accent: '#66fcf1' },
      { bg: '#1b1f3b', fg: '#e0e4ff', accent: '#ff6b6b' },
      { bg: '#e0e1dd', fg: '#0d1b2a', accent: '#415a77' },
      { bg: '#3a0ca3', fg: '#f1e9ff', accent: '#f72585' },
      { bg: '#073b4c', fg: '#e6fffa', accent: '#06d6a0' },
      { bg: '#ffbe0b', fg: '#14213d', accent: '#fb5607' },
      { bg: '#14213d', fg: '#e5e5e5', accent: '#fca311' },
    ],
    books: [
      ['Orbit of Ash', 'Kai Navarro'],
      ['The Signal Garden', 'Ada Kowalski'],
      ['Low Earth', 'Jonah Pierce'],
      ['Neon Halcyon', 'Rin Takeda'],
      ['The Tidal Engine', 'Saoirse Quinn'],
      ['Seven Suns Down', 'Marek Novak'],
      ['After the Archive', 'Zola Adeyemi'],
    ],
  },
  {
    label: 'Fiction',
    palettes: [
      { bg: '#f7ede2', fg: '#3d405b', accent: '#e07a5f' },
      { bg: '#81b29a', fg: '#1f2a24', accent: '#f2cc8f' },
      { bg: '#3d405b', fg: '#f4f1de', accent: '#e07a5f' },
      { bg: '#f2cc8f', fg: '#2b2b2b', accent: '#3d405b' },
      { bg: '#e07a5f', fg: '#fffaf3', accent: '#3d405b' },
      { bg: '#f4f1de', fg: '#264653', accent: '#2a9d8f' },
      { bg: '#264653', fg: '#f4f1de', accent: '#e9c46a' },
    ],
    books: [
      ['The House on Alder Street', 'Maeve Doyle'],
      ['Everything We Kept', 'Sanjay Mehta'],
      ['Small Hours', 'Lucie Fontaine'],
      ['The Orchard Year', 'Ben Harrow'],
      ['What the River Knew', 'Nadia Kerr'],
      ['Borrowed Light', 'Elena Sorensen'],
      ['A Map of Kind Strangers', 'Tobias Reed'],
    ],
  },
]

export const genres: Genre[] = raw.map((g, gi) => ({
  label: g.label,
  books: g.books.map(([title, author], bi) => ({
    id: `${gi}-${bi}`,
    title,
    author,
    coverSrc: cover(title, author, g.palettes[bi], gi + bi),
  })),
}))
