/**
 * Endless stack — photos land on a pile, one per beat, while a camera backs away from it forever. Words appear
 * beside some cards. Hold to see the whole pile, drag or scroll to scrub through time.
 * Rebuilt from Lorenzo Dossi's shipped code (endless-stack.vercel.app).
 *
 * HOW IT WORKS
 * 1. Cards never move. Each is placed once, in 3D, a little in front of the last (path.ts). Only ONE element
 *    animates: the "camera", a div whose transform is the inverse of where the camera is. 40 card elements are
 *    recycled; a card fades out over its last 10 places in the queue.
 * 2. The camera is pushed, not keyframed. Every new card gives it one push: back (so the pile recedes) and
 *    across (to frame the card and its words). A push eases in like a critically damped spring,
 *    (1 + t/T)·e^(-t/T) with T around 0.1 to 0.5s, and pushes simply add up. That is why it never jerks.
 * 3. Time is cut like film: 28 beats in 7.2s (three stacked words, calm reveals, a cascade, a rush, a finale),
 *    and inside a beat time is eased, so a card seems to arrive fast and settle. Later loops re-time the beats.
 * 4. Life on top: yaw/pitch/roll follow hand-keyed curves, a slow sum of sines sways the view (slower right
 *    after a card lands), and the pointer steers ±8deg / ±5deg through a soft spring (120 / 22).
 * 5. Press and hold (80ms): time stops and the camera pulls out until the last 12 cards fit, 0.9s. Release: back
 *    in 0.8s. Drag sideways (up/down on touch) or scroll: scrub time, 3s per stage width; a touch fling coasts.
 *    Enter or Space: pause.
 *
 * REDUCED MOTION: a still frame of the finale, no clock, no parallax.
 *
 * DIFFERS FROM HIS: my photos (12 instead of 32) and my words (same letter counts, so the path is identical);
 * his flipbook runs use burst photos of one person, here it is one photo pushing in; no blur-up placeholders;
 * the clock and frame loop stop while the demo is not active.
 */
import { useEffect, useRef, useState } from 'react'
import { animate, motion, useInView, useMotionValue, useMotionValueEvent, useReducedMotion, useSpring, useTransform, type AnimationPlaybackControls } from 'motion/react'
import type { DemoProps } from '../../shell/registry'
import { useAutoplay } from '../../shell/useAutoplay'
import { figures } from '../../shared/photos'
import { cameraAt, cameraCss, cardAt, cardCss, cardOf, clockOf, eased, originAt, PER_LOOP, storyOf, uneased, wordCss, WORD_SIZE, type Card, type Place, type V3, type Word } from './path'

const SLOTS = 40
const WORD_IN = { duration: 0.6, ease: [0.16, 1, 0.3, 1], opacity: { duration: 0.15, ease: 'linear' } } as const
const STEER = { stiffness: 120, damping: 22 }
const FINALE_TIME = cardOf(PER_LOOP - 1).spawn
const rem = () => parseFloat(getComputedStyle(document.documentElement).fontSize)

type WordSlot = { outer: HTMLSpanElement | null; inner: HTMLSpanElement | null; alive: boolean; displacedBy: number; unseen: boolean }
type Slot = { outer: HTMLDivElement | null; box: HTMLDivElement | null; img: HTMLImageElement | null; words: WordSlot[]; card: number }
type Press = { x: number; y: number; touch: boolean; from: number; scrubbing: boolean; trail: [number, number][]; caught: boolean }

export default function EndlessStack({ active = true, autoplay }: DemoProps) {
  const root = useRef<HTMLDivElement>(null)
  const stage = useRef<HTMLDivElement>(null)
  const slots = useRef<Slot[]>(Array.from({ length: SLOTS }, (_, i) => ({ outer: null, box: null, img: null, card: i, words: Array.from({ length: 2 }, () => ({ outer: null, inner: null, alive: true, displacedBy: Infinity, unseen: false })) })))
  const newest = useRef(0) // index of the newest card on show
  const origin = useRef<V3>([0, 0, 0])
  const [compact, setCompact] = useState(false) // phones: words are re-fitted to the screen
  const compactNow = useRef(false)
  const [sharp, setSharp] = useState(false) // big enough on screen to need the large photos
  const photo = (i: number) => (sharp ? figures[i].src : figures[i].thumb)
  const photoNow = useRef(photo)
  useEffect(() => { photoNow.current = photo })

  const story = useMotionValue(0) // story time; while scrubbing it holds eased time instead
  const clock = useMotionValue(0)
  const held = useMotionValue<number | null>(null) // non-null while the user owns time
  const sway = useMotionValue(0)
  const lastCardAt = useRef(0)
  const pointerX = useMotionValue(0), pointerY = useMotionValue(0)
  const steerX = useSpring(pointerX, STEER), steerY = useSpring(pointerY, STEER)
  const overview = useMotionValue(0)
  const overviewShot = useRef<{ target: V3; distance: number } | null>(null)
  const inView = useInView(root)
  const reduced = !!useReducedMotion()
  const running = useRef(false)

  const cameraTransform = useTransform(() => {
    const t = story.get()
    const base = held.get() === null ? cameraAt(t) : cameraAt(uneased(t))
    const s = sway.get()
    const wave = (period: number, phase = 0) => Math.sin((2 * Math.PI * s) / period + phase) - Math.sin(phase)
    const cam = {
      ...base,
      yaw: base.yaw + 1.8 * wave(7.1) + 0.6 * wave(3.7, 1) - 8 * steerX.get(),
      pitch: base.pitch + 1.1 * wave(8.9, 2) + 0.35 * wave(4.3, 3) - 5 * steerY.get(),
      roll: base.roll + 0.4 * wave(11.3, 4),
    }
    const k = overview.get(), shot = overviewShot.current
    if (!shot || k <= 0) return cameraCss(cam, originAt(t))
    const mix = (a: number, b: number) => a + (b - a) * k
    return cameraCss({ target: cam.target.map((v, i) => mix(v, shot.target[i])) as V3, distance: mix(cam.distance, shot.distance), yaw: mix(cam.yaw, 0), pitch: mix(cam.pitch, 0), roll: mix(cam.roll, 0) }, originAt(t))
  })

  // ── the card pool ──────────────────────────────────────────────────────────────────────────────────────
  /** Load a card into its slot, hidden: done two cards ahead so the photo is decoded in time. */
  const prepare = (c: Card) => {
    const slot = slots.current[c.index % SLOTS]
    const { outer, img } = slot
    if (!outer || !img) return
    slot.card = c.index
    outer.style.visibility = 'hidden'
    outer.style.opacity = '1'
    outer.style.transform = cardCss(c, origin.current)
    const src = photoNow.current(c.photo)
    if (img.getAttribute('src') !== src) { img.src = src; img.decode().catch(() => {}) }
    img.style.transform = c.frame === null ? '' : `scale(${1 + 0.02 * c.frame})`
    slot.words.forEach((w, i) => {
      if (!w.outer || !w.inner) return
      w.alive = true; w.displacedBy = Infinity; w.unseen = false
      w.outer.style.visibility = 'hidden'
      w.inner.style.transform = ''; w.inner.style.opacity = ''
      const word = c.words[i]
      if (word) { Object.assign(w.outer.style, wordCss(word, compactNow.current)); w.inner.textContent = word.text }
    })
  }
  const show = (c: Card, instant: boolean) => {
    const slot = slots.current[c.index % SLOTS]
    if (slot.card !== c.index) prepare(c)
    if (!slot.outer) return
    slot.outer.style.visibility = 'visible'
    if (compactNow.current) fitWords(c)
    slot.words.forEach(({ outer, inner, unseen }, i) => {
      const word = c.words[i]
      if (!outer || !inner || !word || unseen) return
      const from = `${word.enter === 'left' ? -0.5 : 0.5}em` // slides half a letter towards its card
      inner.style.transform = instant ? '' : `translateX(${from})`
      inner.style.opacity = instant ? '' : '0'
      outer.style.visibility = 'inherit'
      const delay = word.delay ?? 0
      if (!instant) animate(inner, { x: [from, '0em'], opacity: [0, 1] }, { ...WORD_IN, delay, opacity: { ...WORD_IN.opacity, delay } })
    })
    displaceOlderWords(c)
  }
  /** Phones: try layouts until the words are on screen and (nearly) clear of the cards before. */
  const fitWords = (c: Card) => {
    const slot = slots.current[c.index % SLOTS]
    const mine = slot.words.slice(0, c.words.length)
    if (!root.current || !mine.length || mine.some((w) => !w.outer)) return
    const frame = root.current.getBoundingClientRect(), pad = 0.75 * rem()
    const others = slots.current.filter((s) => s !== slot && s.box && s.card >= 0 && s.card < c.index && c.index - s.card <= 16 && s.outer?.style.visibility !== 'hidden').map((s) => s.box!.getBoundingClientRect())
    const inside = (r: DOMRect) => r.left >= frame.left + pad && r.right <= frame.right - pad && r.top >= frame.top + pad && r.bottom <= frame.bottom - pad
    const cover = (r: DOMRect) => {
      let hit = 0
      for (let i = 0; i < 8; i++) for (let j = 0; j < 3; j++) {
        const x = r.left + ((i + 0.5) / 8) * r.width, y = r.top + ((j + 0.5) / 3) * r.height
        if (others.some((o) => x > o.left && x < o.right && y > o.top && y < o.bottom)) hit++
      }
      return hit / 24
    }
    const css = (w: Word, place: Place | null) => (place === null ? wordCss(w, true) : wordCss({ ...w, place, dy: 0, compact: { place, dy: 0 } }, true))
    const tries: (Place | null)[][] = c.words.length > 1 ? [['above', 'below'], [null, null], ['left', 'right'], ['below', 'above'], ['right', 'left']] : [[null], ['below'], ['above'], ['right'], ['left']]
    let best: { layout: (Place | null)[]; cover: number } | null = null
    for (const layout of tries) {
      mine.forEach((w, i) => Object.assign(w.outer!.style, css(c.words[i], layout[i])))
      const rects = mine.map((w) => w.outer!.getBoundingClientRect())
      if (!rects.every(inside)) continue
      const worst = Math.max(...rects.map(cover))
      if (!best || worst < best.cover) best = { layout, cover: worst }
      if (worst <= 0.12) break
    }
    mine.forEach((w, i) => {
      w.unseen = !best
      Object.assign(w.outer!.style, css(c.words[i], best ? best.layout[i] : null))
      if (!best) w.outer!.style.visibility = 'hidden'
    })
  }
  /** New words win: older words they overlap (by more than 4%) are hidden. */
  const displaceOlderWords = (c: Card) => {
    const slot = slots.current[c.index % SLOTS]
    const fresh = slot.words.filter((w, i) => w.outer && c.words[i]).map((w) => w.outer!.getBoundingClientRect())
    if (!fresh.length) return
    slots.current.forEach((s) => {
      if (s === slot || s.card < 0 || s.card > c.index || newest.current - s.card >= 4) return
      s.words.forEach((w) => {
        if (!w.alive || !w.outer || w.outer.style.visibility === 'hidden') return
        const r = w.outer.getBoundingClientRect()
        if (fresh.some((f) => { const ox = Math.min(f.right, r.right) - Math.max(f.left, r.left), oy = Math.min(f.bottom, r.bottom) - Math.max(f.top, r.top); return ox > 0 && oy > 0 && ox * oy > 0.04 * Math.min(f.width * f.height, r.width * r.height) })) {
          w.alive = false; w.displacedBy = c.index; w.outer.style.visibility = 'hidden'
        }
      })
    })
  }
  const park = (slotIndex: number, card: number) => { const s = slots.current[slotIndex]; s.card = card; if (s.outer) s.outer.style.visibility = 'hidden' }

  /** Time moved (either way): bring the pool in line with it. */
  useMotionValueEvent(story, 'change', (t) => {
    const o = originAt(t)
    if (o.some((v, i) => v !== origin.current[i])) { // a new loop: re-base every position
      origin.current = o
      slots.current.forEach((s) => { if (s.outer && s.card >= 0) s.outer.style.transform = cardCss(cardOf(s.card), o) })
    }
    const now = cardAt(Math.max(t, held.get() ?? t)), was = newest.current
    newest.current = now
    if (now > was) {
      lastCardAt.current = performance.now()
      for (let i = Math.max(was + 1, now - SLOTS + 1); i <= now; i++) show(cardOf(i), reduced || i < now) // only the newest animates its words
    } else if (now < was) { // scrubbed back: slots that held future cards get their older tenants back
      const top = was + 2
      for (let i = top; i >= Math.max(now + 1, top - SLOTS + 1); i--) {
        const older = i - SLOTS
        if (older > now - SLOTS) { if (older >= 0) show(cardOf(older), true); else park(i % SLOTS, older) }
      }
      if (top - now >= SLOTS) for (let i = now - SLOTS + 1; i <= now; i++) { if (i >= 0) show(cardOf(i), true); else park(((i % SLOTS) + SLOTS) % SLOTS, i) }
    }
    if (now === was) return
    slots.current.forEach(({ outer, words, card }) => {
      if (!outer) return
      const age = newest.current - card
      if (age < 0 || card < 0) { outer.style.visibility = 'hidden'; return }
      outer.style.opacity = String(Math.min(1, Math.max(0, (38 - age) / 10))) // the oldest ten fade away
      const texts = cardOf(card).words
      words.forEach((w, i) => {
        if (w.displacedBy > newest.current) w.displacedBy = Infinity
        const alive = age < 4 && w.displacedBy === Infinity && !w.unseen // words live for four cards
        if (texts[i] && w.outer && w.inner && alive !== w.alive) { w.alive = alive; w.outer.style.visibility = alive ? 'inherit' : 'hidden' }
      })
    })
    for (let i = newest.current + 1; i <= newest.current + 2; i++) if (slots.current[i % SLOTS].card !== i) prepare(cardOf(i))
  })

  // ── time ───────────────────────────────────────────────────────────────────────────────────────────────
  const run = useRef<AnimationPlaybackControls | null>(null) // the clock: a linear animation whose SPEED we play with
  const speedAnim = useRef<AnimationPlaybackControls | null>(null)
  const paused = useRef(false)
  useMotionValueEvent(clock, 'change', (c) => { if (held.get() === null) story.set(storyOf(c)) })
  const startClock = (from: number) => {
    run.current?.stop()
    const c = clockOf(from)
    run.current = animate(clock, [c, c + 1e6], { ease: 'linear', duration: 1e6 })
    if (!running.current) run.current.pause()
  }
  const rampSpeed = (to: number, seconds: number) => {
    const r = run.current
    if (!r) return
    speedAnim.current?.stop()
    speedAnim.current = animate(r.speed, to, { duration: seconds, ease: 'easeInOut', onUpdate: (v) => { if (run.current === r) r.speed = Math.max(1e-6, v) } })
  }
  /** Take time away from the clock. Returns the (eased) time now in the user's hands. */
  const grab = () => {
    run.current?.stop(); run.current = null
    let t = held.get()
    if (t === null) { t = eased(story.get()); held.set(t); story.jump(t) }
    return t
  }
  /** Hand time back to the clock, starting gently. */
  const letGo = (t: number) => {
    if (reduced) return
    const s = uneased(t)
    held.set(null); story.jump(s); startClock(s)
    if (run.current) run.current.speed = 1e-6
    if (!paused.current) rampSpeed(1, 0.5)
  }
  useEffect(() => {
    if (reduced) { held.set(FINALE_TIME); story.set(FINALE_TIME); return }
    startClock(0)
    return () => run.current?.stop()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reduced])

  // ── overview (press and hold) ──────────────────────────────────────────────────────────────────────────
  const inOverview = useRef(false)
  const overviewAnim = useRef<AnimationPlaybackControls | null>(null)
  const enterOverview = () => {
    const n = newest.current
    const recent = Array.from({ length: Math.min(12, n + 1) }, (_, i) => cardOf(n - i))
    const xs = recent.flatMap((c) => [c.position[0] - 7.5, c.position[0] + 7.5]), ys = recent.flatMap((c) => [c.position[1] - 10, c.position[1] + 10])
    const top = cardOf(n).position
    const midX = (Math.min(...xs) + Math.max(...xs)) / 2, midY = (Math.min(...ys) + Math.max(...ys)) / 2
    const cx = midX + (top[0] - midX) * 0.4, cy = midY + (top[1] - midY) * 0.4 // centre of the pile, pulled 40% towards the newest card
    const w = 2 * Math.max(...xs.map((x) => Math.abs(x - cx))), h = 2 * Math.max(...ys.map((y) => Math.abs(y - cy)))
    overviewShot.current = { target: [cx, cy, top[2]], distance: Math.max(cameraAt(story.get()).distance, (64 * w) / 77.4, (64 * h) / (51.2 * 0.86)) }
    inOverview.current = true
    speedAnim.current?.stop()
    if (run.current) run.current.speed = 1e-6
    overviewAnim.current?.stop()
    overviewAnim.current = animate(overview, 1, { duration: 0.9, ease: [0.16, 1, 0.3, 1] })
  }
  const leaveOverview = () => {
    if (!inOverview.current) return
    inOverview.current = false
    overviewAnim.current?.stop()
    overviewAnim.current = animate(overview, 0, { duration: 0.8, ease: 'easeInOut' })
    if (!paused.current) rampSpeed(1, 0.8)
  }

  // ── pointer, wheel ─────────────────────────────────────────────────────────────────────────────────────
  const press = useRef<Press | null>(null)
  const holdTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const coast = useRef<{ t: number; v: number } | null>(null) // touch fling
  const swallowClick = useRef(false)
  const wheelTo = useRef<number | null>(null)
  const wheelIdle = useRef(false)
  const wheelTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const clearHold = () => { if (holdTimer.current) clearTimeout(holdTimer.current); holdTimer.current = null }

  const onPointerDown = (e: React.PointerEvent) => {
    if (e.button !== 0) return
    swallowClick.current = false
    const caught = coast.current !== null
    coast.current = null
    press.current = { x: e.clientX, y: e.clientY, touch: e.pointerType === 'touch', from: 0, scrubbing: false, trail: [], caught }
    clearHold()
    if (held.get() === null && !reduced) { speedAnim.current?.stop(); if (run.current) run.current.speed = 1e-6 } // time stops the moment you touch it
    holdTimer.current = setTimeout(() => { if (press.current && !press.current.scrubbing && held.get() === null && !reduced) enterOverview() }, 80)
  }
  const onPointerMove = (e: React.PointerEvent) => {
    const p = press.current, el = root.current
    if (!p || !el) return
    const moved = p.touch ? p.y - e.clientY : p.x - e.clientX
    const span = p.touch ? el.clientHeight : el.clientWidth
    if (!p.scrubbing) {
      if (Math.abs(moved) < 6) return
      p.scrubbing = true
      clearHold(); leaveOverview(); speedAnim.current?.stop()
      p.from = grab()
      e.currentTarget.setPointerCapture(e.pointerId)
    }
    const t = Math.max(0, p.from + (moved / span) * 3) // the full width = 3 seconds
    held.set(t); story.set(t)
    const now = performance.now()
    p.trail.push([now, t])
    while (p.trail.length > 2 && now - p.trail[0][0] > 100) p.trail.shift()
  }
  const onPointerUp = () => {
    const p = press.current
    press.current = null
    clearHold()
    if (inOverview.current) { swallowClick.current = true; leaveOverview(); return }
    if (!p?.scrubbing) {
      if (p?.caught) letGo(story.get())
      else if (p && !paused.current && held.get() === null) rampSpeed(1, 0.5)
      return
    }
    swallowClick.current = true
    const first = p.trail[0], last = p.trail[p.trail.length - 1]
    const fresh = last && performance.now() - last[0] < 50
    const v = first && last && last[0] > first[0] && fresh ? ((last[1] - first[1]) / (last[0] - first[0])) * 1000 : 0
    if (p.touch && Math.abs(v) > 0.08) coast.current = { t: story.get(), v }
    else letGo(story.get())
  }
  const onWheel = (e: WheelEvent) => {
    e.preventDefault()
    if (reduced) return
    coast.current = null
    if (inOverview.current) return leaveOverview()
    const delta = (Math.abs(e.deltaY) >= Math.abs(e.deltaX) ? e.deltaY : e.deltaX) * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? innerHeight : 1)
    const from = wheelTo.current ?? grab()
    wheelTo.current = Math.max(0, from + (delta / 100) * 0.3)
    wheelIdle.current = false
    if (wheelTimer.current) clearTimeout(wheelTimer.current)
    wheelTimer.current = setTimeout(() => { wheelIdle.current = true }, 150)
  }
  const live = useRef({ onWheel, letGo, enterOverview, leaveOverview })
  useEffect(() => { live.current = { onWheel, letGo, enterOverview, leaveOverview } })
  useEffect(() => {
    const el = root.current
    if (!el) return
    const wheel = (e: WheelEvent) => live.current.onWheel(e)
    el.addEventListener('wheel', wheel, { passive: false })
    return () => { el.removeEventListener('wheel', wheel); if (wheelTimer.current) clearTimeout(wheelTimer.current); clearHold() }
  }, [])

  // One frame loop, alive only while the demo is active and on screen.
  useEffect(() => {
    running.current = active && inView
    const r = run.current
    if (r) { if (running.current) { if (r.state === 'paused') r.play() } else r.pause() }
    if (!running.current || reduced) return
    let raf = 0, before = performance.now()
    const frame = (now: number) => {
      const dt = Math.min(100, now - before) / 1000
      before = now
      // sway: quarter speed right after a card lands, full speed 0.35s later
      const calm = Math.min(1, Math.max(0, (now - lastCardAt.current) / 1000) / 0.35)
      sway.set(sway.get() + dt * (0.25 + 0.75 * calm * calm * (3 - 2 * calm)))
      const c = coast.current
      if (c) { // fling: speed decays with a 0.35s time constant
        c.t = Math.max(0, c.t + c.v * dt); c.v *= Math.exp(-dt / 0.35)
        held.set(c.t); story.set(c.t)
        if (Math.abs(c.v) < 0.08 || c.t === 0) { coast.current = null; live.current.letGo(c.t) }
      }
      const to = wheelTo.current
      if (to !== null) { // wheel: chase the target, hand back once it has gone quiet
        const t = story.get()
        if (wheelIdle.current && Math.abs(to - t) < 0.002) { wheelTo.current = null; wheelIdle.current = false; live.current.letGo(t) }
        else { const next = t + (to - t) * (1 - Math.exp(-dt / 0.25)); held.set(next); story.set(next) }
      }
      if (compactNow.current && root.current) { // phones: a word that drifts off screen is dropped
        let box: DOMRect | null = null
        slots.current.forEach(({ card, words }) => {
          if (card < 0 || newest.current - card >= 4 || card > newest.current) return
          words.forEach((w) => {
            if (!w.alive || w.unseen || !w.outer || w.outer.style.visibility === 'hidden' || !w.outer.textContent) return
            box ??= root.current!.getBoundingClientRect()
            const r = w.outer.getBoundingClientRect()
            if (!(r.left >= box.left && r.right <= box.right && r.top >= box.top && r.bottom <= box.bottom)) { w.unseen = true; w.alive = false; w.outer.style.visibility = 'hidden' }
          })
        })
      }
      raf = requestAnimationFrame(frame)
    }
    raf = requestAnimationFrame(frame)
    return () => cancelAnimationFrame(raf)
  }, [active, inView, reduced, sway, held, story])

  // ── layout ─────────────────────────────────────────────────────────────────────────────────────────────
  useEffect(() => {
    const el = root.current, st = stage.current
    if (!el || !st) return
    const ro = new ResizeObserver(([entry]) => { // his stage is 90 x 51.2rem, scaled to cover (and at most 4:5 tall)
      const { width, height } = entry.contentRect
      st.style.setProperty('--stage-scale', String(Math.max(width / (90 * rem()), Math.min(height, (5 * width) / 4) / (51.2 * rem()))))
      setSharp(el.getBoundingClientRect().width * Math.min(2, devicePixelRatio) > 1100)
    })
    ro.observe(el)
    const mq = matchMedia('(width < 40rem)')
    const sync = () => setCompact(mq.matches)
    sync(); mq.addEventListener('change', sync)
    return () => { ro.disconnect(); mq.removeEventListener('change', sync) }
  }, [])
  useEffect(() => {
    compactNow.current = compact
    slots.current.forEach((s) => {
      if (s.card < 0) return
      const { words } = cardOf(s.card)
      s.words.forEach(({ outer }, i) => { if (outer && words[i]) Object.assign(outer.style, wordCss(words[i], compact)) })
    })
  }, [compact])
  useEffect(() => { // photo size changed: swap what is already loaded
    slots.current.forEach((s) => { if (s.img && s.card >= 0) s.img.src = photoNow.current(cardOf(s.card).photo) })
  }, [sharp])

  useAutoplay(autoplay && active && !reduced, async ({ wait }) => {
    await wait(2600)
    live.current.enterOverview(); await wait(1400)
    live.current.leaveOverview(); await wait(900)
  })

  return (
    <div
      ref={root}
      onContextMenu={(e) => e.preventDefault()}
      className="relative aspect-[90/51.2] w-full max-w-[1440px] overflow-hidden rounded-2xl bg-[#eee] text-black select-none [-webkit-touch-callout:none] max-sm:aspect-[4/5]"
      onPointerMove={(e) => {
        if (e.pointerType === 'touch' || reduced) return
        const b = e.currentTarget.getBoundingClientRect()
        pointerX.set(((e.clientX - b.left) / b.width) * 2 - 1); pointerY.set(((e.clientY - b.top) / b.height) * 2 - 1)
      }}
      onPointerLeave={() => { pointerX.set(0); pointerY.set(0) }}
    >
      <div ref={stage} role="img" aria-label="An endless stack of photos flying past in 3D, with a few words beside them." className="absolute top-1/2 left-1/2" style={{ width: '90rem', height: '51.2rem', marginLeft: '-45rem', marginTop: '-25.6rem', scale: 'var(--stage-scale, 1)', perspective: '64rem' }}>
        <motion.div className="absolute top-1/2 left-1/2 transform-3d" style={{ transform: cameraTransform }}>
          {Array.from({ length: SLOTS }, (_, i) => {
            const c = cardOf(i)
            return (
              <div key={i} ref={(el) => { slots.current[i].outer = el }} className="absolute" style={{ width: '15rem', height: '20rem', left: '-7.5rem', top: '-10rem', transform: cardCss(c, [0, 0, 0]), visibility: i === 0 ? 'visible' : 'hidden' }}>
                <div ref={(el) => { slots.current[i].box = el }} className="absolute inset-0 overflow-hidden bg-[#d6d6d6]">
                  <img ref={(el) => { slots.current[i].img = el }} src={figures[c.photo].thumb} loading="eager" draggable={false} alt="" className="absolute inset-0 size-full object-cover" />
                </div>
                {[0, 1].map((k) => {
                  const w = c.words[k]
                  return (
                    <span key={k} ref={(el) => { slots.current[i].words[k].outer = el }} className="absolute leading-none whitespace-nowrap" style={{ fontSize: `${WORD_SIZE}rem`, ...(w ? wordCss(w, false) : {}), visibility: i === 0 && w ? 'inherit' : 'hidden' }}>
                      <span ref={(el) => { slots.current[i].words[k].inner = el }} className="inline-block">{w?.text}</span>
                    </span>
                  )
                })}
              </div>
            )
          })}
        </motion.div>
      </div>
      <button
        type="button"
        aria-label="Pause or play. Hold to see the whole stack, drag to scrub."
        className="absolute inset-0 cursor-pointer touch-none rounded-2xl focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-black"
        onClick={(e) => { // only the keyboard toggles pause; a mouse click is a (very short) hold
          if (swallowClick.current || e.detail > 0) { swallowClick.current = false; return }
          if (reduced) return
          paused.current = !paused.current
          if (held.get() !== null) letGo(story.get())
          else rampSpeed(paused.current ? 0 : 1, paused.current ? 0.35 : 0.5)
        }}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
      />
    </div>
  )
}
