import { memo, useCallback, useEffect, useRef, useState, type KeyboardEvent, type Ref } from 'react'
import { AnimatePresence, animate, motion, useReducedMotion } from 'motion/react'
import type { DemoProps } from '../../shell/registry'
import { useAutoplay } from '../../shell/useAutoplay'
import { DAYS, ENTRIES, START } from './days'
import './date-scrubber.css'

/**
 * DATE SCRUBBER
 * A year in one short line of ticks, with the photos of those days above it. Move along the line and the photos follow.
 * Scroll the photos and the line follows.
 *
 * HOW IT WORKS
 * 1. Only days that have a photo get a tick, plus a longer one for each new month. So the line shows where the year
 *    was busy, and 59 ticks fit in 380 pixels.
 * 2. Pointing only lights up: the ticks near the pointer turn white. Pressing chooses: an orange bar grows out of the
 *    tick, and the date stands above it. Only the digits that change roll.
 * 3. Ticks are 6.4 pixels apart, too close to hit one day exactly. So hold still for 250ms and the line opens: the two
 *    days on each side move apart and turn into numbers, and the orange bar splits in two to make room for its own.
 * 4. While it is open the numbers stand still and your finger walks over them, 26 pixels per day. Let go and it closes.
 * 5. There is one truth, the chosen tick. The photo row only ever heads for that tick, on a spring, so fast moves add
 *    up instead of queueing.
 *
 * Keyboard: arrows go one tick, Page Up and Page Down one month, Home and End to the ends of the year.
 * Timings read from the video: the line opens in about 200ms after a hold of about 250ms, and closes in about 250ms.
 * Reduced motion: everything swaps at once, the photo row jumps.
 * Differs from the original: rectangular photos (MJ Pro by ciguleva) instead of cut-out buildings, 25 of them in turn.
 * My own names and days. The video is filmed with a moving camera, so the sizes are worked out from the text, and how
 * far you drag per day in the open line is a guess. The bar hides while you only point, as it seems to in the video.
 */

const ORANGE_AT = 25 // how far the date stands above the middle of the line
const HOLD = 250, LAST = DAYS.length - 1
// Where each number would stand if the whole line were open: 26 pixels apart, a little more around "SEP".
const WIDE = DAYS.reduce<number[]>((sum, d, i) => [...sum, i ? sum[i - 1] + 26 + (d.first || DAYS[i - 1].first ? 6 : 0) : 0], [])
const clamp = (i: number) => Math.min(LAST, Math.max(0, i))

/** "Aug 29": the month swaps as one word, each digit rolls by itself. */
function RollingDate({ tick }: { tick: number }) {
  const still = !!useReducedMotion()
  const { month, day } = DAYS[tick]
  const [seen, setSeen] = useState({ tick, dir: 1 })
  if (seen.tick !== tick) setSeen({ tick, dir: Math.sign(tick - seen.tick) })
  const roll = (key: string, text: string) => (
    <span key={key} className="date-scrubber-cell">
      <AnimatePresence initial={false} mode="popLayout" custom={seen.dir}>
        <motion.span key={text} custom={seen.dir} initial="in" animate="on" exit="out" transition={{ duration: still ? 0 : 0.22, ease: [0.2, 0.7, 0.2, 1] }}
          variants={{ in: (d: number) => ({ opacity: 0, y: `${d * 0.7}em`, filter: 'blur(3px)' }), on: { opacity: 1, y: '0em', filter: 'blur(0px)' }, out: (d: number) => ({ opacity: 0, y: `${d * -0.7}em`, filter: 'blur(3px)' }) }}>{text}</motion.span>
      </AnimatePresence>
    </span>
  )
  const digits = String(day).split('')
  return <>{roll('month', month)}<span>&nbsp;</span>{digits.map((c, i) => roll(`d${digits.length - i}`, c))}</>
}

/** Photos of different sizes on one floor, with the day above and the names below. */
const Photos = memo(function Photos({ ref }: { ref: Ref<HTMLDivElement> }) {
  return (
    <div ref={ref} className="date-scrubber-photos" role="group" aria-label="Photos of the year">
      {ENTRIES.map((e, i) => (
        <figure key={i} style={{ width: Math.max(e.w, 112) }}>
          <time>{DAYS[e.tick].month} {DAYS[e.tick].day}</time>
          <img src={e.photo.thumb} alt={e.photo.alt} style={{ width: e.w, height: e.h }} loading="lazy" draggable={false} />
          <figcaption><b>{e.title}</b><span>{e.who}</span></figcaption>
        </figure>
      ))}
    </div>
  )
})

export default function Demo({ active = true, autoplay }: DemoProps) {
  const still = !!useReducedMotion()
  const photos = useRef<HTMLDivElement>(null), line = useRef<HTMLDivElement>(null)
  const [tick, setTick] = useState(START)
  const [pitch, setPitch] = useState(6.4) // pixels between two ticks, a little less on a phone
  const [near, setNear] = useState<number | null>(null) // where the pointer is, counted in ticks
  const [mode, setMode] = useState<'rest' | 'press' | 'open'>('rest')
  const [from, setFrom] = useState(START) // the tick you pressed; the open line hangs on it, so the numbers stand still
  const [keys, setKeys] = useState(false)
  const hand = useRef({ down: false, x: 0, open: false, from: START, timer: 0 })
  const glide = useRef<{ stop: () => void } | null>(null)

  useEffect(() => {
    const row = photos.current!
    const watch = new ResizeObserver(() => setPitch(Math.min(6.4, (row.clientWidth - 40) / LAST)))
    watch.observe(row)
    return () => watch.disconnect()
  }, [])

  // The middle of one photo, measured along the row.
  const middle = (i: number) => { const el = photos.current!.children[i] as HTMLElement; return el.offsetLeft + el.offsetWidth / 2 - photos.current!.clientWidth / 2 }
  const follow = useCallback((to: number, jump = false) => {
    const row = photos.current!, next = ENTRIES.findIndex((e) => e.tick >= to), left = middle(next < 0 ? ENTRIES.length - 1 : next)
    glide.current?.stop(); glide.current = null
    if (jump) { row.scrollLeft = left; return }
    const run = animate(row.scrollLeft, left, { type: 'spring', visualDuration: 0.4, bounce: 0, onUpdate: (v) => { row.scrollLeft = v }, onComplete: () => { glide.current = null } })
    glide.current = run
  }, [])
  useEffect(() => { follow(START, true); return () => glide.current?.stop() }, [follow])
  useEffect(() => { const h = hand.current; return () => clearTimeout(h.timer) }, [])

  const choose = (to: number) => { const t = clamp(to); if (t === tick) return; setTick(t); follow(t, still) }

  // You scroll the photos: the tick of the photo nearest to the middle is the chosen one.
  useEffect(() => {
    const row = photos.current!
    const own = () => { glide.current?.stop(); glide.current = null }
    const onScroll = () => {
      if (glide.current || hand.current.down) return
      let best = 0, gap = Infinity
      ENTRIES.forEach((_, i) => { const d = Math.abs(middle(i) - row.scrollLeft); if (d < gap - 1) { gap = d; best = i } })
      setTick((t) => (ENTRIES.findIndex((e) => e.tick >= t) === best ? t : ENTRIES[best].tick))
    }
    row.addEventListener('scroll', onScroll, { passive: true })
    row.addEventListener('wheel', own, { passive: true }); row.addEventListener('pointerdown', own)
    return () => { row.removeEventListener('scroll', onScroll); row.removeEventListener('wheel', own); row.removeEventListener('pointerdown', own) }
  }, [])

  // The gesture. x is measured from the first tick.
  const press = (x: number) => {
    const h = hand.current, at = clamp(Math.round(x / pitch))
    clearTimeout(h.timer)
    Object.assign(h, { down: true, x, open: false, from: at, timer: window.setTimeout(() => { if (h.down) { h.open = true; setMode('open') } }, HOLD) })
    setMode('press'); setFrom(at); setNear(x / pitch); choose(at)
  }
  const move = (x: number) => {
    const h = hand.current
    setNear(x / pitch)
    if (!h.down) return
    if (h.open) {
      const want = WIDE[h.from] + x - h.x
      choose(WIDE.reduce((best, w, i) => (Math.abs(w - want) < Math.abs(WIDE[best] - want) ? i : best), 0))
      return
    }
    if (Math.abs(x - h.x) > 4) clearTimeout(h.timer)
    choose(Math.round(x / pitch))
  }
  const release = () => { const h = hand.current; clearTimeout(h.timer); h.down = false; h.open = false; setMode('rest') }
  const leave = () => { if (!hand.current.down) setNear(null) }
  const left = useRef(0) // where the line starts on the page, held still during a press
  const at = (clientX: number) => { if (!hand.current.down) left.current = line.current!.getBoundingClientRect().left; return clientX - left.current }

  const onKeyDown = (e: KeyboardEvent) => {
    const month = (dir: number) => { for (let i = tick + dir; i >= 0 && i <= LAST; i += dir) if (DAYS[i].first) return i; return dir > 0 ? LAST : 0 }
    const to = { ArrowRight: tick + 1, ArrowUp: tick + 1, ArrowLeft: tick - 1, ArrowDown: tick - 1, PageUp: month(1), PageDown: month(-1), Home: 0, End: LAST }[e.key]
    if (to === undefined) return
    e.preventDefault(); setKeys(true); choose(to)
  }

  useAutoplay(autoplay && active, async ({ wait }) => {
    const go = async (from: number, to: number, ms: number) => { const n = Math.round(ms / 20); for (let k = 1; k <= n; k++) { const t = k / n; move((from + (to - from) * t * t * (3 - 2 * t)) * pitch); await wait(20) } }
    try {
      await go(14, START + 6, 500); await wait(200); press((START + 6) * pitch); await go(START + 6, 37, 1500); await wait(300); release(); await wait(500)
      press(37 * pitch); await wait(900); await go(37, 37 + 26 / pitch, 250); await wait(900); release(); await wait(700); leave(); setNear(null); await wait(700); press(START * pitch); release(); setNear(null); await wait(500)
    } finally { release(); setNear(null) }
  })

  const open = mode === 'open', marked = mode !== 'rest' || near === null || keys
  const under = marked || near === null ? tick : clamp(Math.round(near)) // the hidden bar waits under the pointer
  const place = (i: number) => {
    const d = i - tick, n = Math.abs(d)
    if (!open) return i * pitch
    const edge = clamp(tick + Math.sign(d) * Math.min(n, 2)) // the outermost number on this side
    return from * pitch + WIDE[edge] - WIDE[from] + (n < 3 ? 0 : Math.sign(d) * (18 + (n - 3) * pitch))
  }

  return (
    <div className="date-scrubber" data-open={open} data-marked={marked}>
      <Photos ref={photos} />
      <div ref={line} className="date-scrubber-line" style={{ width: LAST * pitch }} tabIndex={0} role="slider" aria-label="Date" aria-valuemin={0} aria-valuemax={LAST} aria-valuenow={tick} aria-valuetext={`${DAYS[tick].month} ${DAYS[tick].day}`}
        onKeyDown={onKeyDown} onFocus={(e) => setKeys(e.currentTarget.matches(':focus-visible'))} onBlur={() => setKeys(false)} onContextMenu={(e) => e.preventDefault()}
        onPointerDown={(e) => { if (e.button !== 0) return; e.currentTarget.setPointerCapture(e.pointerId); setKeys(false); press(at(e.clientX)) }}
        onPointerMove={(e) => (e.pointerType === 'mouse' || hand.current.down) && move(at(e.clientX))}
        onPointerUp={(e) => { release(); if (e.pointerType !== 'mouse') setNear(null) }} onPointerCancel={() => { release(); setNear(null) }} onPointerLeave={leave}>
        {DAYS.map((d, i) => {
          const n = Math.abs(i - tick), number = open && n < 3
          const glow = near === null || open ? 0 : Math.max(0, 1 - Math.abs(i - near) / 2.4) // 1 under the pointer, 0 from 2.4 ticks on
          const tall = Math.max(d.first ? 10 : 5.5, 5.5 + 5 * Math.min(1, glow * 1.5))
          return (
            <span key={i} className="date-scrubber-tick" data-first={d.first} style={{ transform: `translateX(${place(i)}px)` }}>
              <i style={{ transform: `scaleY(${number ? 0.2 : tall / 10})`, opacity: number ? 0 : Math.max(d.first ? 0.46 : 0.22, Math.min(1, glow * 1.35)) }} />
              {n < 5 && <b data-far={n} style={{ opacity: number ? 1 : 0, transform: `translate(-50%, -50%) scale(${number ? 1 : 0.3})` }}>{d.first ? d.month.toUpperCase() : d.day}</b>}
            </span>
          )
        })}
        <span className="date-scrubber-mark" aria-hidden="true" style={{ transform: `translateX(${place(under)}px)` }}>
          <i /><i />
          <em style={{ top: -ORANGE_AT }}><RollingDate tick={under} /></em>
        </span>
      </div>
    </div>
  )
}
