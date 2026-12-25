
// Measured from the live site:
//  - 44px tall pills, 20px side padding, 16/22.4 Inter
//  - idle: transparent, 60% black text, hairline ring (4% black)
//  - active: white, black text, ring + two soft drop shadows
//  - no hover style; press shrinks to 0.98
//  - color/bg/transform transition 300ms on a custom ease. box-shadow is
//    NOT in the list, so the ring/shadow swap is instant.
const chip = [
  'inline-flex h-11 w-fit items-center justify-center whitespace-nowrap rounded-full px-5',
  // 0.16px tracking looks like nothing, but across a row of chips it's
  // enough to change where the row wraps.
  'text-base leading-[22.4px] tracking-[0.16px] text-black/60 bg-transparent',
  'shadow-[0_0_0_1px_rgba(0,0,0,0.04)]',
  'data-[state=active]:bg-white data-[state=active]:text-black',
  'data-[state=active]:shadow-[0_0_0_1px_rgba(0,0,0,0.06),0_1px_2px_0_rgba(0,0,0,0.04),0_2px_4px_0_rgba(0,0,0,0.04)]',
  'active:scale-[0.98] cursor-pointer',
  'transition-[color,background-color,border-color,transform] duration-300 ease-[cubic-bezier(0.31,0.325,0,0.92)]',
  'outline-none focus-visible:ring-2 focus-visible:ring-black/20',
].join(' ')

export function GenreChips({
  genres,
  selected,
  onSelect,
  onPreload,
}: {
  genres: { label: string }[]
  selected: number
  onSelect: (index: number) => void
  /** Hover or keyboard focus: get this genre's covers ready before a click. */
  onPreload: (index: number) => void
}) {
  return (
    <div className="flex max-w-2xl flex-wrap justify-center gap-2 md:px-4">
      {genres.map((g, i) => (
        <button
          key={g.label}
          type="button"
          className={`${chip} ${i === selected ? 'pointer-events-none' : ''}`}
          data-state={i === selected ? 'active' : undefined}
          onClick={() => onSelect(i)}
          onPointerEnter={() => onPreload(i)}
          onFocus={() => onPreload(i)}
        >
          {g.label}
        </button>
      ))}
    </div>
  )
}
