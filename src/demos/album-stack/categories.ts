import albumData from './albums.json'

/**
 * Your hip-hop categories. Covers + 30s previews come from albums.json
 * (from Apple's iTunes Search API) and load from Apple, no files are kept here.
 *
 * Every category always has 7 slots. A slot with no album yet stays a solid
 * colour block from `fallback` — the greybox never fully goes away, which is
 * handy while the list is still being filled in.
 */
export type Album = {
  id: number
  artist: string
  album: string
  year?: string
  cover: string
  preview: { title: string; url: string } | null
}

export type Slot = { color: string; album: Album | null }
export type Category = { label: string; slots: Slot[] }

const defs: { label: string; fallback: string[] }[] = [
  { label: 'East Coast', fallback: ['#1e1b4b', '#312e81', '#3730a3', '#4338ca', '#4f46e5', '#2e1065', '#4c1d95'] },
  { label: 'Boom Bap', fallback: ['#44403c', '#57534e', '#78716c', '#292524', '#a8a29e', '#1c1917', '#6b5e55'] },
  { label: 'West Coast', fallback: ['#f97316', '#fb923c', '#f59e0b', '#fbbf24', '#ea580c', '#fdba74', '#d97706'] },
  { label: 'Jazzy', fallback: ['#065f46', '#047857', '#0f766e', '#10b981', '#14b8a6', '#115e59', '#34d399'] },
  { label: 'Underground', fallback: ['#991b1b', '#b91c1c', '#dc2626', '#ef4444', '#7f1d1d', '#e11d48', '#be123c'] },
  { label: 'Lyricists', fallback: ['#fbcfe8', '#f9a8d4', '#fecdd3', '#e9d5ff', '#fde68a', '#fbd5c4', '#f5d0fe'] },
]

const albums = albumData as (Album & { category: string })[]

export const categories: Category[] = defs.map(({ label, fallback }) => {
  const inCategory = albums.filter((a) => a.category === label)
  return {
    label,
    slots: fallback.map((color, i) => ({ color, album: inCategory[i] ?? null })),
  }
})
