import { useSyncExternalStore } from 'react'
import { demos, type DemoMeta } from './registry'

// Hearts and the chosen list live in this browser (localStorage), newest heart first.
type State = { slugs: string[]; view: 'all' | 'favourites' }
const KEY = 'recreations:favourites'

function read(): State {
  try {
    const s = JSON.parse(localStorage.getItem(KEY) ?? '') as Partial<State>
    return { slugs: Array.isArray(s.slugs) ? s.slugs : [], view: s.view === 'favourites' ? 'favourites' : 'all' }
  } catch { return { slugs: [], view: 'all' } }
}

let state = read()
const listeners = new Set<() => void>()
const tell = () => listeners.forEach((l) => l())
const save = (next: Partial<State>) => {
  state = { ...state, ...next }
  try { localStorage.setItem(KEY, JSON.stringify(state)) } catch { /* private window: keep it for this visit */ }
  tell()
}
// Another tab changed the hearts: take them over, but keep the list this tab is looking at.
window.addEventListener('storage', (e) => { if (e.key === KEY) { state = { ...read(), view: state.view }; tell() } })
const subscribe = (l: () => void) => { listeners.add(l); return () => { listeners.delete(l) } }

export const useFavourites = () => useSyncExternalStore(subscribe, () => state)
export const setView = (view: State['view']) => save({ view })
export const toggleFavourite = (slug: string) =>
  save({ slugs: state.slugs.includes(slug) ? state.slugs.filter((s) => s !== slug) : [slug, ...state.slugs] })
/** The hearted pieces that still exist. */
export const favourites = (): DemoMeta[] => state.slugs.flatMap((s) => demos.find((d) => d.slug === s) ?? [])
/** What the arrows on a piece page walk through: only the favourites, if that is where you came from. */
export const playlist = (slug: string): DemoMeta[] =>
  state.view === 'favourites' && state.slugs.includes(slug) ? favourites() : demos
