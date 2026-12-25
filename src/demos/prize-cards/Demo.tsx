/**
 * Prize cards — a plain list; one card on the right follows the row you are on and flips to a new face per row.
 * Rebuilt from Lorenzo Dossi's shipped code (elevenlabs.io/creative/thesearch, "PrizeListHover").
 *
 * HOW IT WORKS
 * 1. One card, two faces. The card is a 3D box with a front and a back (back is pre-rotated 180deg on X, both have
 *    backface-visibility hidden). Changing row adds ±180deg to a flip TARGET (down the list = -180, up = +180) and a
 *    soft spring (stiffness 140, damping 18) chases it. The face you cannot see is the one that gets the new content,
 *    so the swap is never visible. Cross three rows quickly and the target is 540deg away: the card ticks round
 *    three times on its own, nothing is queued.
 * 2. Everything else hangs off that flip angle. sin(angle) adds up to 5deg of roll and 24deg of yaw mid-flip, so it
 *    tumbles instead of rotating like a door. When the spring is more than one turn behind, the tilt fades out
 *    (`calm`) so a fast multi-flip stays readable.
 * 3. Rest pose alternates: roll -4deg / yaw -8deg, then +4 / +8 on the next row (spring 120/14, slightly bouncy).
 * 4. Position: y spring (320/32, mass 0.7) goes to the row centre plus 8% of the pointer's distance from it, so the
 *    card leans toward the cursor. The speed of that y spring is mapped to ±10deg of extra X rotation (1800px/s =
 *    10deg): it tips back while it travels. Pointer x slides the card over 30% of its free track and yaws it ±6deg.
 * 5. It never covers text. On every resize the real right edge of each title and paragraph is measured with a
 *    Range. If the card would overlap, it is pushed right; if that is not enough it sits above the paragraph,
 *    and if even the title is in the way, above the title.
 * 6. Touch: no hover, so on scroll the row nearest the middle of the screen is "hovered". Pressing on the card
 *    pokes it: a very underdamped spring (380/8) kicked with a velocity that depends on where you pressed.
 *
 * REDUCED MOTION: no flip, no tilt, no lean; the card jumps to the row at a fixed -4deg and the face just swaps.
 *
 * DIFFERS FROM HIS: card art is CSS gradients instead of his images (so no wait-for-image-decode gate), copy is
 * mine, rows can be focused with Tab (his list has no keyboard path), measurements are corrected for CSS zoom.
 */
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { animate, motion, useMotionValue, useMotionValueEvent, useReducedMotion, useSpring, useTransform, useVelocity, type AnimationPlaybackControls } from 'motion/react'
import type { DemoProps } from '../../shell/registry'
import { useAutoplay } from '../../shell/useAutoplay'
import './prize-cards.css'

type Item = { title: string; text: string; tone: string; label: string; dim?: string }
const ITEMS: Item[] = [
  { title: 'Grand prize – $30,000', text: 'One winner, picked by the jury for the idea, the craft and how well it answers the brief.', tone: 'gold', label: '$30K' },
  { title: 'Second place – $12,000', text: 'For the runner-up.', tone: 'blue', label: '$12K' },
  { title: 'Third place – $6,000', text: 'For the third-place entry.', tone: 'red', label: '$6K' },
  { title: 'Finalists (4th–9th) – $1,500 each', text: 'Six more entries that stood out.', tone: 'dusk', label: '$1.5K', dim: '6x' },
  { title: 'The bonus', text: 'Every winner gets something money cannot buy: half an hour, one to one, with the jury.', tone: 'rose', label: 'Review' },
]

// His spring settings, named by what they drive.
const FOLLOW = { stiffness: 320, damping: 32, mass: 0.7 } // card y, card x, pointer-x yaw
const APPEAR = { stiffness: 380, damping: 40 }
const FLIP = { stiffness: 140, damping: 18 }
const POSE = { stiffness: 120, damping: 14 } // resting roll/yaw
const CALM = { stiffness: 200, damping: 30 }
const POKE = { type: 'spring', stiffness: 380, damping: 8 } as const
const GAP = 24 // px kept between text and card
const clamp = (v: number, lo: number, hi: number) => Math.min(Math.max(v, lo), hi)

type Slot = { rowCenter: number; track: { min: number; max: number }; anchorY: number }

export default function PrizeCards({ active = true, autoplay }: DemoProps) {
  const wrap = useRef<HTMLDivElement>(null)
  const card = useRef<HTMLDivElement>(null)
  const rows = useRef<(HTMLDivElement | null)[]>([])
  const slots = useRef<(Slot | null)[]>([])
  const first = useRef(true) // nothing shown yet: the first placement jumps instead of springing
  const anchorY = useRef(0)
  const lean = useRef(0) // 8% of pointer distance from the anchor
  const row = useRef(0)
  const track = useRef({ min: 0, max: 0 })
  const pointerX = useRef(0) // -1..1 across the list
  const flipTarget = useRef(0)
  const flips = useRef(0)
  const faceRows = useRef<[number, number]>([0, 0])
  const [faces, setFaces] = useState<[number, number]>([0, 0]) // which row each face shows
  const reduced = !!useReducedMotion()

  const y = useSpring(0, FOLLOW)
  const x = useSpring(0, FOLLOW)
  const px = useSpring(0, FOLLOW)
  const shown = useSpring(0, APPEAR)
  const flip = useSpring(0, FLIP)
  const roll = useSpring(-4, POSE)
  const yaw = useSpring(-8, POSE)
  const calm = useSpring(1, CALM)
  const yVelocity = useVelocity(y)
  const travelTilt = useTransform(yVelocity, [-1800, 0, 1800], [10, 0, -10])
  const scale = useTransform(shown, [0, 1], [reduced ? 1 : 0.9, 1])
  const pokeX = useMotionValue(0)
  const pokeY = useMotionValue(0)
  const pokes = useRef<{ x?: AnimationPlaybackControls; y?: AnimationPlaybackControls }>({})
  useEffect(() => () => { pokes.current.x?.stop(); pokes.current.y?.stop() }, [])

  const transform = useTransform(() => {
    if (reduced) return `rotate(-4deg) scale(${scale.get()})`
    const angle = flip.get()
    const k = calm.get()
    const s = Math.sin((angle * Math.PI) / 180)
    const rz = (roll.get() + 5 * s) * k
    const ry = (yaw.get() + 24 * s + 6 * px.get()) * k + 14 * pokeY.get()
    const rx = angle + travelTilt.get() * k + 14 * pokeX.get()
    return `perspective(62.5rem) rotate(${rz}deg) rotateY(${ry}deg) rotateX(${rx}deg) scale(${scale.get()})`
  })

  const setFace = (face: 0 | 1, r: number) => {
    if (faceRows.current[face] === r) return
    faceRows.current = face === 0 ? [r, faceRows.current[1]] : [faceRows.current[0], r]
    setFaces(faceRows.current)
  }
  /** The face turned away from us always carries the current row. cos >= 0 means the front is showing. */
  const loadHiddenFace = (angle: number) => setFace(Math.cos((angle * Math.PI) / 180) >= 0 ? 1 : 0, row.current)
  /** More than one half-turn behind: fade the tilt out so a fast multi-flip does not thrash. */
  const settleCalm = (angle: number) => calm.set(clamp(1 - (Math.abs(flipTarget.current - angle) - 180) / 180, 0, 1))
  useMotionValueEvent(flip, 'change', (a) => { loadHiddenFace(a); settleCalm(a) })

  const placeX = (jump: boolean) => {
    const { min, max } = track.current
    const to = max - (1 - (pointerX.current + 1) / 2) * (max - min) * 0.3
    if (jump) x.jump(to); else x.set(to)
  }
  const placeY = (jump: boolean) => {
    const to = anchorY.current + lean.current
    if (jump) y.jump(to); else y.set(to)
  }

  const select = (r: number) => {
    const slot = slots.current[r]
    if (!slot) return
    track.current = slot.track
    anchorY.current = slot.anchorY
    const jump = first.current || reduced
    placeY(jump); placeX(jump)
    const from = row.current
    const changed = !first.current && r !== from
    row.current = r
    if (jump) shown.jump(1); else shown.set(1)
    first.current = false
    if (!changed || reduced) { setFace(0, r); setFace(1, r); return }
    flipTarget.current += r > from ? -180 : 180
    flips.current += 1
    loadHiddenFace(flip.get())
    flip.set(flipTarget.current)
    settleCalm(flip.get())
    const side = flips.current % 2 === 0 ? 1 : -1
    roll.set(-4 * side); yaw.set(-8 * side)
  }

  /** Where may the card sit for each row? Everything in the list's own px (zoom-safe). */
  const measure = () => {
    const w = wrap.current, c = card.current
    if (!w || !c) return
    const box = w.getBoundingClientRect()
    const zoom = box.width / w.offsetWidth || 1
    const cardLeft = c.offsetLeft, cardH = c.offsetHeight
    const max = Math.max(0, w.offsetWidth - (cardLeft + c.offsetWidth))
    const range = document.createRange()
    const textRight = (el: Element) => { range.selectNodeContents(el); return (range.getBoundingClientRect().right - box.left) / zoom }
    let widest = 0
    const m = rows.current.map((el) => {
      if (!el) return null
      const [title, text] = Array.from(el.children) as HTMLElement[]
      const titleRight = textRight(title), textR = textRight(text)
      widest = Math.max(widest, titleRight, textR)
      return { rowCenter: el.offsetTop + el.offsetHeight / 2, titleRight, textRight: textR, titleTop: el.offsetTop + title.offsetTop, textTop: el.offsetTop + text.offsetTop }
    })
    const free = cardLeft - (widest + GAP)
    slots.current = m.map((r): Slot | null => {
      if (!r) return null
      if (free >= 0) return { rowCenter: r.rowCenter, track: { min: -free, max }, anchorY: r.rowCenter } // roomy: beside the row
      const push = Math.max(r.titleRight, r.textRight) + GAP - cardLeft
      if (push <= max) return { rowCenter: r.rowCenter, track: { min: push, max }, anchorY: r.rowCenter } // nudged right
      const pastTitle = r.titleRight + GAP - cardLeft
      const top = pastTitle > max ? r.titleTop : r.textTop // no room beside the title either: sit above it
      return { rowCenter: r.rowCenter, track: { min: Math.min(pastTitle, max), max }, anchorY: top - 12 - cardH / 2 }
    })
  }

  // Touch: the row nearest the middle of the screen is the hovered one.
  const [touch, setTouch] = useState(false)
  const [inView, setInView] = useState(false)
  useEffect(() => {
    const mq = matchMedia('(hover: none)')
    const sync = () => setTouch(mq.matches)
    sync(); mq.addEventListener('change', sync)
    const io = new IntersectionObserver(([e]) => setInView(e.isIntersecting))
    if (wrap.current) io.observe(wrap.current)
    return () => { mq.removeEventListener('change', sync); io.disconnect() }
  }, [])
  const pickCentreRow = () => {
    const w = wrap.current
    if (!w) return
    const box = w.getBoundingClientRect()
    const zoom = box.width / w.offsetWidth || 1
    const mid = (innerHeight / 2 - box.top) / zoom
    let best = -1, dist = Infinity
    slots.current.forEach((s, i) => { if (s && Math.abs(s.rowCenter - mid) < dist) { dist = Math.abs(s.rowCenter - mid); best = i } })
    if (best < 0 || (!first.current && best === row.current)) return
    pointerX.current = 1; px.jump(1)
    select(best)
  }

  // Latest closures for listeners that are attached once.
  const live = useRef({ measure, select, pickCentreRow, placeX, placeY })
  useEffect(() => { live.current = { measure, select, pickCentreRow, placeX, placeY } })
  const [fontsReady, setFontsReady] = useState(false)
  useEffect(() => { let off = false; document.fonts.ready.then(() => { if (!off) setFontsReady(true) }); return () => { off = true } }, [])

  useLayoutEffect(() => {
    if (!fontsReady) return
    const relayout = () => {
      const l = live.current
      l.measure()
      if (touch && inView) l.pickCentreRow()
      const slot = slots.current[row.current]
      if (!slot) return
      track.current = slot.track; anchorY.current = slot.anchorY
      const jump = first.current || reduced
      l.placeY(jump); l.placeX(jump)
    }
    relayout()
    const ro = new ResizeObserver(relayout)
    for (const el of [wrap.current, card.current, ...rows.current]) if (el) ro.observe(el)
    return () => ro.disconnect()
  }, [fontsReady, touch, inView, reduced])

  useLayoutEffect(() => {
    if (!fontsReady) return
    if (!touch) { // desktop: the card is simply there on the first row as soon as the list is on screen
      if (inView && first.current) { pointerX.current = 1; px.jump(1); live.current.select(row.current) }
      return
    }
    if (inView) { live.current.pickCentreRow(); return }
    first.current = true; shown.set(0) // scrolled away on touch: fade out, next time it appears in place
  }, [fontsReady, touch, inView, shown, px])

  useEffect(() => {
    if (!touch || !inView) return
    const onScroll = () => live.current.pickCentreRow()
    addEventListener('scroll', onScroll, { passive: true, capture: true })
    addEventListener('resize', onScroll)
    return () => { removeEventListener('scroll', onScroll, { capture: true }); removeEventListener('resize', onScroll) }
  }, [touch, inView])

  const onPointerMove = (e: React.PointerEvent) => {
    if (e.pointerType === 'touch' || first.current || !wrap.current) return
    const box = wrap.current.getBoundingClientRect()
    const zoom = box.width / wrap.current.offsetWidth || 1
    lean.current = reduced ? 0 : ((e.clientY - box.top) / zoom - anchorY.current) * 0.08
    pointerX.current = reduced ? 0 : clamp(((e.clientX - box.left) / box.width) * 2 - 1, -1, 1)
    if (reduced) px.jump(0); else px.set(pointerX.current)
    placeY(reduced); placeX(reduced)
  }

  /** The card ignores the pointer (the text under it stays usable), so "on the card" is a rectangle test. */
  const overCard = (cx: number, cy: number) => {
    const c = card.current
    if (!c || shown.get() < 0.5) return null
    const b = c.getBoundingClientRect() // the outer box hangs from the centre line; the visible card is shifted up by half
    return cx >= b.left && cx <= b.right && cy >= b.top - b.height / 2 && cy <= b.top + b.height / 2 ? b : null
  }
  const onPointerDown = (e: React.PointerEvent) => {
    if (e.pointerType === 'touch' || reduced) return
    const b = overCard(e.clientX, e.clientY)
    if (!b) return
    const nx = clamp((e.clientX - (b.left + b.width / 2)) / (b.width / 2), -1, 1)
    const ny = clamp((e.clientY - b.top) / (b.height / 2), -1, 1)
    pokes.current.x?.stop(); pokes.current.y?.stop()
    pokes.current.x = animate(pokeX, 0, { ...POKE, velocity: -12 * ny }) // pressed low: the bottom edge dips away
    pokes.current.y = animate(pokeY, 0, { ...POKE, velocity: 12 * nx })
  }

  const hoverRow = useCallback((i: number) => live.current.select(i), [])
  useAutoplay(autoplay && active, async ({ wait }) => {
    const go = (i: number, at: number) => { pointerX.current = at; px.set(at); live.current.select(i) }
    go(1, 0.2); await wait(900)
    go(2, -0.2); await wait(110); go(3, -0.3); await wait(110); go(4, -0.3); await wait(1300) // three rows in a hurry: it ticks through
    go(2, 0.4); await wait(900)
    go(0, 0.6); await wait(900)
  })

  return (
    <div className="prize-cards w-full max-w-[1126px] px-5">
      <div ref={wrap} className="relative" onPointerMove={onPointerMove} onPointerDown={onPointerDown} onMouseDown={(e) => { if (overCard(e.clientX, e.clientY)) e.preventDefault() }}>
        <dl>
          {ITEMS.map((it, i) => (
            <div
              key={it.title}
              ref={(el) => { rows.current[i] = el }}
              tabIndex={0}
              className="prize-cards-row"
              onPointerEnter={(e) => { if (e.pointerType !== 'touch') hoverRow(i) }}
              onFocus={(e) => { if (e.currentTarget.matches(':focus-visible')) hoverRow(i) }}
            >
              <dt>{it.title}</dt>
              <dd>{it.text}</dd>
            </div>
          ))}
        </dl>
        <motion.div ref={card} aria-hidden inert className="pointer-events-none absolute top-0 right-4 z-10 w-2/5 max-w-[337px]" style={{ x, y }}>
          <motion.div className="-translate-y-1/2" style={{ opacity: shown }}>
            <motion.div className="grid" style={{ transform, transformStyle: 'preserve-3d' }}>
              {faces.map((r, face) => {
                const it = ITEMS[r]
                return (
                  <div key={face} className="prize-cards-card" data-tone={it.tone} style={{ transform: face === 1 ? 'rotateX(180deg)' : undefined }}>
                    <span className="prize-cards-mark">Open call</span>
                    <p className="prize-cards-label">{it.dim && <span>{it.dim} </span>}{it.label}</p>
                  </div>
                )
              })}
            </motion.div>
          </motion.div>
        </motion.div>
      </div>
    </div>
  )
}
