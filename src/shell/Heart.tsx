import { toggleFavourite, useFavourites } from './favourites'

const PATH = 'M8 13.4 2.9 8.3a3.2 3.2 0 0 1 0-4.5 3.2 3.2 0 0 1 4.5 0L8 4.4l.6-.6a3.2 3.2 0 0 1 4.5 0 3.2 3.2 0 0 1 0 4.5z'

/** The outline stays, the red one grows inside it. */
export function Heart({ slug, title, hint = '', className }: { slug: string; title: string; hint?: string; className: string }) {
  const on = useFavourites().slugs.includes(slug)
  return (
    <button type="button" aria-pressed={on} aria-label={`Favourite: ${title}`} title={(on ? 'Remove from favourites' : 'Add to favourites') + hint} onClick={() => toggleFavourite(slug)} className={className}>
      <svg viewBox="0 0 16 16" className="size-[18px]" strokeWidth="1.4" strokeLinejoin="round" aria-hidden="true">
        <path d={PATH} fill="none" stroke="currentColor" />
        <path d={PATH} fill="#e5484d" stroke="#e5484d" className={`origin-[50%_55%] transition-[scale,opacity] ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-none ${on ? 'scale-100 opacity-100 duration-250' : 'scale-50 opacity-0 duration-120'}`} />
      </svg>
    </button>
  )
}
