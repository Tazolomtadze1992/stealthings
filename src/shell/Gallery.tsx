import { Suspense, useEffect, useRef, useState } from 'react'
import { demoComponent, demos, type DemoMeta } from './registry'
import { favourites, setView, useFavourites } from './favourites'
import { Heart } from './Heart'

const savedScroll = { all: 0, favourites: 0 } // coming back from a demo returns you to the same spot

export function Gallery() {
  const { view } = useFavourites()
  return (
    <>
      {view === 'favourites' ? <Favourites /> : <All />}
      <Switch />
    </>
  )
}

function useSavedScroll(view: keyof typeof savedScroll) {
  useEffect(() => {
    window.scrollTo(0, savedScroll[view])
    const save = () => { savedScroll[view] = window.scrollY }
    window.addEventListener('scroll', save, { passive: true })
    return () => window.removeEventListener('scroll', save)
  }, [view])
}

/** The list is taken once on the way in, so a piece you un-heart stays put and you can change your mind. */
function Favourites() {
  useSavedScroll('favourites')
  const [list] = useState(favourites)
  return (
    <div className="min-h-dvh px-3 pb-24 md:px-5">
      <Section title="Favourites" demos={list} first />
      {!list.length && <p className="px-1 text-[15px] leading-6 text-black/60">Nothing here yet. Press the heart on a piece to keep it here.</p>}
    </div>
  )
}

function Switch() {
  const { view, slugs } = useFavourites()
  const tab = 'cursor-pointer rounded-full px-3.5 py-2 leading-5 outline-none transition-colors duration-200 focus-visible:ring-2 focus-visible:ring-black/30 aria-pressed:bg-white not-aria-pressed:text-black/60 hover:text-black'
  const count = demos.filter((d) => slugs.includes(d.slug)).length
  return (
    <nav aria-label="Which pieces to show" className="pointer-events-none fixed inset-x-0 bottom-0 z-50 flex justify-center pb-[max(1rem,env(safe-area-inset-bottom))]">
      <div className="pointer-events-auto flex gap-0.5 rounded-full bg-[#efedeb]/85 p-1 text-sm backdrop-blur-md">
        <button type="button" className={tab} aria-pressed={view === 'all'} onClick={() => setView('all')}>All</button>
        <button type="button" className={tab} aria-pressed={view === 'favourites'} onClick={() => setView('favourites')}>Favourites{count > 0 && <span className="ml-1.5 text-black/50 tabular-nums">{count}</span>}</button>
      </div>
    </nav>
  )
}

function All() {
  useSavedScroll('all')
  const site = demos.filter((d) => d.by === 'site')
  const clerk = demos.filter((d) => d.by === 'clerk')
  const grid = demos.filter((d) => d.by === 'accessgrid')
  const product = demos.filter((d) => d.by === 'product')
  const his = demos.filter((d) => d.by === 'lorenzo')
  const mine = demos.filter((d) => d.by === 'tazo')
  return (
    <div className="px-3 pb-24 md:px-5">
      <Section title="Learning from Lorenzo" demos={his} first />
      <Section title="AccessGrid" demos={grid} />
      <Section title="Website sections" demos={site} />
      <Section title="Product interactions" demos={product} />
      <Section title="Mine" demos={mine} />
      <Section title="Clerk" demos={clerk} />
      <footer className="mt-10 flex flex-wrap gap-x-6 gap-y-1 px-1 text-sm text-black/55">
        <span>Originals by the people named on each page, many by <a className="text-black underline decoration-black/25 underline-offset-3 hover:decoration-black" href="https://x.com/lorenzodossi" target="_blank" rel="noreferrer">Lorenzo Dossi</a></span>
        <span>Photos: <a className="text-black underline decoration-black/25 underline-offset-3 hover:decoration-black" href="https://mjpro.ai" target="_blank" rel="noreferrer">MJ Pro by ciguleva</a></span>
      </footer>
    </div>
  )
}

function Section({ title, demos, first }: { title: string; demos: DemoMeta[]; first?: boolean }) {
  const H = first ? 'h1' : 'h2'
  return (
    <section>
      <H className="px-1 pt-8 pb-5 font-display text-[28px] leading-8 tracking-[-0.6px]">{title}</H>
      <div className="grid grid-flow-dense grid-cols-1 gap-2 sm:grid-cols-2 xl:grid-cols-4">
        {demos.map((d) => <Tile key={d.slug} demo={d} />)}
      </div>
    </section>
  )
}

function Tile({ demo }: { demo: DemoMeta }) {
  const ref = useRef<HTMLDivElement>(null)
  const [near, setNear] = useState(false) // mount only what's close to the viewport
  const [on, setOn] = useState(false) // run only what's hovered: keeps the laptop cool
  useEffect(() => {
    const io = new IntersectionObserver(([e]) => setNear(e.isIntersecting), { rootMargin: '200px' })
    if (ref.current) io.observe(ref.current)
    return () => io.disconnect()
  }, [])
  const Demo = demoComponent(demo.slug)
  return (
    <div
      ref={ref}
      onPointerEnter={(e) => e.pointerType !== 'touch' && setOn(true)}
      onPointerLeave={() => setOn(false)}
      className={`relative h-[320px] overflow-hidden rounded-2xl ${demo.by !== 'lorenzo' && demo.by !== 'tazo' ? 'bg-white ring-1 ring-black/8 ring-inset' : 'bg-[#f7f5f4]'} ${demo.size === 'wide' ? 'sm:col-span-2' : ''}`}
    >
      <div inert aria-hidden="true" className="absolute inset-x-0 top-0 grid grid-rows-[100%] place-items-center overflow-hidden" style={{ zoom: demo.zoom ?? 1, bottom: 44 / (demo.zoom ?? 1) }}>
        {near && <Suspense><Demo active={on} autoplay={on} /></Suspense>}
      </div>
      <a
        href={`#${demo.slug}`}
        className="absolute inset-0 flex items-end rounded-2xl p-4 pr-12 text-[15px] leading-5 font-medium outline-none focus-visible:ring-2 focus-visible:ring-black/40 focus-visible:ring-inset"
        onFocus={(e) => e.currentTarget.matches(':focus-visible') && setOn(true)}
        onBlur={() => setOn(false)}
      >
        {demo.title}
      </a>
      <Heart slug={demo.slug} title={demo.title} className="absolute right-1 bottom-1 grid size-11 cursor-pointer place-items-center rounded-full text-black/40 outline-none transition-[color,scale] duration-150 hover:text-black active:scale-90 focus-visible:ring-2 focus-visible:ring-black/40 focus-visible:ring-inset" />
    </div>
  )
}
