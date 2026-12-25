import { useEffect, useRef, useState, type KeyboardEvent } from 'react'
import { AnimatePresence, motion, useReducedMotion, type Variants } from 'motion/react'
import { people } from '../../shared/photos'
import type { DemoProps } from '../../shell/registry'
import { useAutoplay } from '../../shell/useAutoplay'
import './photo-picker.css'

/**
 * PHOTO PICKER
 * Four thumbnails pick what a big panel shows. The photos behind the front one are the other three.
 *
 * HOW IT WORKS
 * 1. The stack is a queue, not a slideshow. Each photo has a depth: 0 is in front, 3 is at the back. Picking one
 *    changes every depth at once, so the whole pile steps forward together and you see where the photo came from.
 * 2. The steps get smaller towards the back: the edges peek out by 14, 10 and 5 pixels, not by equal amounts.
 *    That uneven spacing is what reads as depth. There is no 3D here.
 * 3. Going forward, the front photo leaves towards you: it grows 6%, drifts right and fades in 0.2s. Going back does
 *    exactly the reverse: the photo arrives from in front of the pile. So the direction is always readable.
 * 4. Fast out, slow in. The fade is over in 0.2s, the pile takes 0.75s to settle. You get the answer at once and the
 *    softness afterwards.
 * 5. The words do not cross-fade. The old text is gone in one frame and the new one fades in, so two sentences are
 *    never readable on top of each other.
 * 6. The ring on the thumbnail starts 9% too big and closes in, while the photo inside crops itself by 3.4px to make
 *    room. The thumbnail never changes size, so nothing next to it moves.
 *
 * Spam-safe: a photo that has to pass the front or the back gets a new key. The old copy finishes leaving while a new
 * one takes its place, so any number of clicks ends in the right order.
 * On a phone the pile peeks out below instead of to the left, and the picked thumbnail scrolls to the start of the row.
 * Reduced motion: no movement, short fades only.
 * Differs from his: my photos and words. Sizes and timing are read off his video frames.
 */

const ITEMS = [
  { title: 'Portrait & Studio', label: ['Portrait', '& Studio'], photo: people[0], focus: '50% 38%', a: 'People who light one face and wait for the right second', b: 'A week in the daylight studio, with prints to keep' },
  { title: 'Street & Night', label: ['Street', '& Night'], photo: people[1], focus: '50% 30%', a: 'People who walk for hours and shoot from the hip', b: 'Ten rolls of film, developed and scanned for you' },
  { title: 'Film & Theatre', label: ['Film', '& Theatre'], photo: people[2], focus: '50% 34%', a: 'Stills photographers who work quietly, next to a crew', b: 'Two sets, one stage and a letter to both directors' },
  { title: 'Documentary', label: ['Documentary'], photo: people[3], focus: '50% 45%', a: 'Anyone who stays with one story for longer than a year', b: 'A small grant, and an editor who calls you back' },
]
const N = ITEMS.length

// Depth 0, 1, 2, 3, and 4 for "just behind the pile". Moves are in % of the photo's own size.
const SCALE = [1, 0.947, 0.885, 0.819, 0.75]
const LEFT = [0, -5.7, -10.6, -14.7, -17]
const DOWN = [0, 5.2, 10.2, 14.8, 18]
const SETTLE = { duration: 0.75, ease: [0.22, 1, 0.36, 1] } as const

type How = { dir: number; wide: boolean; still: boolean }
const pose = (d: number, { wide }: How) => ({ x: wide ? `${LEFT[d]}%` : '0%', y: wide ? '0%' : `${DOWN[d]}%`, scale: SCALE[d] })
const inFront = ({ wide }: How) => ({ x: wide ? '5.7%' : '0%', y: wide ? '0%' : '-5.2%', scale: 1.06 })

/** One photo's poses. `dir` is 1 when the pile moves forward, -1 when it moves back. */
const photoVariants = (depth: number, index: number): Variants => ({
  enter: (how: How) => ({ ...(how.still ? pose(depth, how) : how.dir > 0 ? pose(4, how) : inFront(how)), opacity: 0, zIndex: 10 - depth }),
  rest: (how: How) => ({ ...pose(depth, how), opacity: 1, zIndex: 10 - depth, transition: { ...(how.still ? { duration: 0 } : SETTLE), opacity: { duration: 0.28, ease: 'easeOut' }, zIndex: { duration: 0 } } }),
  exit: (how: How) => ({
    ...(how.still ? {} : how.dir > 0 ? inFront(how) : pose(4, how)), opacity: 0, zIndex: how.dir > 0 ? 30 - index : 0,
    transition: { ...SETTLE, opacity: { duration: 0.2, ease: 'easeOut' }, zIndex: { duration: 0 } },
  }),
})

export default function Demo({ autoplay }: DemoProps) {
  const still = !!useReducedMotion()
  const root = useRef<HTMLDivElement>(null)
  const row = useRef<HTMLDivElement>(null)
  const [wide, setWide] = useState(() => innerWidth >= 880)
  // `copy` counts how often each photo has passed the front or the back. It is part of its key.
  const [{ active, dir, copy }, set] = useState({ active: 0, dir: 1, copy: [0, 0, 0, 0] })

  useEffect(() => {
    const watch = new ResizeObserver(() => setWide(root.current!.offsetWidth >= 840))
    watch.observe(root.current!)
    return () => watch.disconnect()
  }, [])

  const select = (to: number) => set((now) => {
    if (to === now.active) return now
    const [lo, hi] = [Math.min(to, now.active), Math.max(to, now.active)]
    return { active: to, dir: Math.sign(to - now.active), copy: now.copy.map((c, i) => (i >= lo && i < hi ? c + 1 : c)) }
  })
  useAutoplay(autoplay, async ({ wait }) => { for (const i of [1, 2, 3, 1, 0]) { await wait(1000); select(i) } })

  // Phone: bring the picked thumbnail to the start of the row.
  useEffect(() => {
    const el = row.current!, tab = el.children[active] as HTMLElement
    if (el.scrollWidth > el.clientWidth) el.scrollTo({ left: tab.offsetLeft - el.offsetLeft - 16, behavior: still ? 'auto' : 'smooth' })
  }, [active, still])

  const onKeyDown = (e: KeyboardEvent) => {
    const to = { ArrowRight: (active + 1) % N, ArrowLeft: (active + N - 1) % N, Home: 0, End: N - 1 }[e.key]
    if (to === undefined) return
    e.preventDefault()
    select(to)
    ;(row.current!.children[to] as HTMLElement).focus({ preventScroll: true })
  }

  const how: How = { dir, wide, still }
  const item = ITEMS[active]
  const photos = (
    <div className={wide ? 'absolute inset-y-3 right-3 aspect-4/3' : 'relative m-3 aspect-4/3'}>
      <AnimatePresence initial={false} custom={how}>
        {ITEMS.map((it, i) => (
          <motion.img key={`${i}-${copy[i]}`} src={it.photo.src} alt={i === active ? it.photo.alt : ''} draggable={false}
            custom={how} variants={photoVariants((i - active + N) % N, i)} initial="enter" animate="rest" exit="exit"
            className="absolute inset-0 size-full rounded-xl bg-[#d9d4d0] object-cover shadow-[0_0_0_0.5px_#ffffff80,0_1px_4px_#0000002e]" style={{ objectPosition: it.focus }} />
        ))}
      </AnimatePresence>
    </div>
  )

  return (
    <div ref={root} className={`w-full max-w-[1216px] [contain:inline-size] ${wide ? 'px-8' : ''}`}>
      <div id="photo-picker-panel" role="tabpanel" aria-label={item.title}
        className={`relative overflow-hidden rounded-2xl bg-[#f5f0ee] shadow-[inset_0_0_0_1px_#00000012] ${wide ? 'h-[418px]' : 'mx-4'}`}>
        {photos}
        <motion.div key={active} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: still ? 0.15 : 0.45, ease: 'easeOut' }}
          className={wide ? 'absolute inset-y-6 left-6 flex w-[calc(100%-640px)] flex-col justify-between' : 'px-6 pt-7 pb-8'}>
          <h2 className="font-display text-2xl leading-7 tracking-[-0.4px]">{item.title}</h2>
          <div className={wide ? 'grid grid-cols-2 gap-6' : 'mt-5 grid gap-4'}>
            {[['Who it’s for', item.a], ['What you get', item.b]].map(([h, p]) => (
              <div key={h}>
                <h3 className="text-sm leading-5">{h}</h3>
                <p className="mt-1.5 max-w-[34ch] text-[13px] leading-[18px] text-pretty text-black/55">{p}</p>
              </div>
            ))}
          </div>
        </motion.div>
      </div>

      <div ref={row} role="tablist" aria-label="Residencies" onKeyDown={onKeyDown} className={`photo-picker-row mt-5 ${wide ? 'grid grid-cols-4 gap-6' : 'flex gap-3 overflow-x-auto px-4'} py-3`}>
        {ITEMS.map((it, i) => (
          <button key={it.title} type="button" role="tab" aria-selected={i === active} aria-controls="photo-picker-panel" tabIndex={i === active ? 0 : -1} onClick={() => select(i)}
            className="photo-picker-tab flex shrink-0 cursor-pointer items-center gap-5 rounded-2xl text-left outline-none max-[879px]:w-[236px]">
            <span className="photo-picker-thumb"><img src={it.photo.thumb} alt="" draggable={false} style={{ objectPosition: it.focus }} /></span>
            <span className="photo-picker-label text-[15px] leading-[21px]">{it.label.map((l) => <span key={l} className="block">{l}</span>)}</span>
          </button>
        ))}
      </div>
    </div>
  )
}
