/**
 * Image ring — twelve pictures on a ring that looks tilted in 3D: large at the front (right), a dot at the back.
 * Rebuilt from Lorenzo Dossi's shipped code (elevenlabs.io/creative/thesearch, "MediaOrbit").
 *
 * HOW IT WORKS
 * 1. There is no 3D ring. Every card sits on a flat ellipse (39% x 44% of the box, centre at 44% / 50%) and only
 *    its SCALE fakes depth. depth = (cos(angle)+1)/2, pushed through d / (1 + 10·(1-d)) so it collapses quickly,
 *    then through a 0.4 power. The front card also slides 3.5% further out (cos^8), which opens a gap around it.
 * 2. One number drives everything: `rotation` in degrees. Layout is a pure function of it, so auto-advance,
 *    click, drag and fling are all just "animate rotation to X".
 * 3. Cards never touch. Before the first frame the layout is simulated at 360 positions and the largest scale
 *    that keeps every pair of cards apart is kept (`fit`, about 0.81 for twelve).
 * 4. Intro: each card slides in from 14% to the left (1.4s, ease-out quint-ish .22,1,.36,1) and fades (0.48s).
 *    Delay grows with the distance from the front card (0.06s / 0.1s per step), so the ring draws itself from the
 *    front towards the back on both sides.
 * 5. Auto: every 3s it steps one card (1s, .65,0,.35,1) until you touch it. Click a card: it comes to the front in
 *    0.9s. Drag: the pointer's angle around the centre turns the ring (the ellipse is un-squashed first), with a
 *    magnetic pull towards the nearest card; on release the last 100ms give a speed and it coasts to a card.
 * 6. Hover: the whole ring leans a little towards the pointer (±2.7deg), and the card under it leans back.
 *
 * REDUCED MOTION: no intro, no auto-advance, no tilt; click and drag set the rotation without animation.
 *
 * DIFFERS FROM HIS: my photos and title; arrow keys step the ring and a tap brings a card forward on touch
 * (his ignores touch and has no keyboard path); auto-advance pauses while the demo is not active.
 */
import { useEffect, useMemo, useRef, useState } from 'react'
import { animate, motion, useInView, useMotionValue, useReducedMotion, useSpring, useTransform, type MotionValue, type ValueAnimationTransition } from 'motion/react'
import type { DemoProps } from '../../shell/registry'
import { useAutoplay } from '../../shell/useAutoplay'
import { colour, flowers, landscapes } from '../../shared/photos'
import { flingTarget, layoutAt, largestFit, magnet, releaseSpeed, RING, snap, SNAP_TWEEN, STAGE_ASPECT, type Pointer, type Spot } from './ring'
import './image-ring.css'

const PHOTOS = [landscapes[0], colour[0], landscapes[1], colour[1], flowers[1], colour[5], landscapes[3], colour[3], landscapes[4], colour[7], landscapes[2], colour[6]]
const COUNT = PHOTOS.length
const STEP = 360 / COUNT
const TILT = { stiffness: 100, damping: 25 }
const clamp1 = (v: number) => Math.max(-1, Math.min(1, v))

export default function ImageRing({ active = true, autoplay }: DemoProps) {
  const [run, setRun] = useState(0) // remount = replay the intro (grid tile)
  useAutoplay(autoplay && active, async ({ wait }) => {
    setRun((n) => n + 1); await wait(2100)
    window.dispatchEvent(new CustomEvent('image-ring-step')); await wait(1300)
    window.dispatchEvent(new CustomEvent('image-ring-step')); await wait(1300)
  })
  return (
    <section className="image-ring">
      <div className="image-ring-inner">
        <h1 className="image-ring-title">Twelve frames<span><i aria-hidden />on a tilted ring</span></h1>
        <div className="image-ring-orbit"><Ring key={run} active={active} intro={active} /></div>
      </div>
    </section>
  )
}

function Ring({ active, intro }: { active: boolean; intro: boolean }) {
  const box = useRef<HTMLDivElement>(null)
  const inView = useInView(box)
  const reduced = !!useReducedMotion()
  const playIntro = useRef(intro && !reduced).current // decided once, at mount
  const rotation = useMotionValue(0)
  const pointer = useMotionValue<Pointer>(null) // in % of the box, null when away
  const [touched, setTouched] = useState(false)
  const [dragging, setDragging] = useState(false)
  const endDrag = useRef<(() => void) | null>(null)
  const byTouch = useRef(false)

  const fit = useMemo(() => largestFit(COUNT), [])
  const layout = useTransform(rotation, (deg) => layoutAt(deg / 360, COUNT, fit))
  const leanX = useSpring(useTransform(pointer, (p) => (p ? -2.25 * clamp1((p.y - RING.cy) / RING.ry) : 0)), TILT)
  const leanY = useSpring(useTransform(pointer, (p) => (p ? 2.7 * clamp1((p.x - RING.cx) / RING.rx) : 0)), TILT)

  const go = (to: number, how: ValueAnimationTransition = SNAP_TWEEN) => {
    rotation.stop()
    if (reduced) rotation.set(to); else animate(rotation, to, how)
  }
  const bringToFront = (i: number) => {
    const to = i * STEP
    go(to + 360 * Math.round((rotation.get() - to) / 360), { ...SNAP_TWEEN, duration: 0.9 }) // shortest way round
  }

  useEffect(() => { if (!inView || reduced) pointer.set(null) }, [inView, reduced, pointer])

  // Every 3s, one card on. Stops for good once you have touched it.
  useEffect(() => {
    if (!active || !inView || reduced || touched) return
    let anim: ReturnType<typeof animate> | undefined
    const id = setInterval(() => {
      if (!document.hidden) anim = animate(rotation, (Math.round(rotation.get() / STEP) + 1) * STEP, { duration: 1, ease: [0.65, 0, 0.35, 1] })
    }, 3000)
    return () => { clearInterval(id); anim?.stop() }
  }, [active, inView, reduced, touched, rotation])

  // Grid tile autoplay asks for a step; window blur ends a drag cleanly.
  useEffect(() => {
    const step = () => animate(rotation, (Math.round(rotation.get() / STEP) + 1) * STEP, { duration: 1, ease: [0.65, 0, 0.35, 1] })
    const settle = () => { endDrag.current?.(); rotation.stop(); rotation.set(snap(rotation.get(), STEP)) }
    addEventListener('image-ring-step', step)
    addEventListener('blur', settle)
    return () => { removeEventListener('image-ring-step', step); removeEventListener('blur', settle); endDrag.current?.(); rotation.stop() }
  }, [rotation])

  const onPointerDown = (down: React.PointerEvent<HTMLDivElement>) => {
    byTouch.current = down.pointerType === 'touch'
    if (byTouch.current || !down.isPrimary || down.button !== 0 || endDrag.current) return
    const el = down.currentTarget
    const id = down.pointerId
    const hit = down.target instanceof Element ? down.target.closest<HTMLElement>('[data-card]') : null
    const card = hit ? Number(hit.dataset.card) : null
    const b = el.getBoundingClientRect()
    const cx = b.left + (b.width * RING.cx) / 100, cy = b.top + b.height / 2
    const rx = (b.width * RING.rx) / 100, ry = (b.height * RING.ry) / 100
    if (!rx || !ry) return
    // Stretch x so the ellipse becomes a circle: now "angle around the centre" is the angle on the ring.
    const angleOf = (e: { clientX: number; clientY: number }) => {
      const x = ((e.clientX - cx) * ry) / rx, y = e.clientY - cy
      return Math.hypot(x, y) < 24 ? null : Math.atan2(y, x) // too close to the centre to mean anything
    }
    rotation.stop(); setTouched(true)
    let moved = false
    let angle = angleOf(down)
    let raw = rotation.get() // where the finger says the ring is, before the magnet
    let samples = [{ time: down.timeStamp, angle: raw }]

    const track = (e: PointerEvent) => {
      if (e.timeStamp < (samples[samples.length - 1]?.time ?? -Infinity)) return false
      const next = angleOf(e)
      let delta = 0
      if (next !== null && angle !== null) {
        const d = next - angle
        delta = (Math.atan2(Math.sin(d), Math.cos(d)) * 180) / Math.PI // shortest signed difference
      }
      const ok = next !== null && angle !== null && Math.abs(delta) < 90
      if (ok) raw += delta; else samples = []
      angle = next
      const last = samples[samples.length - 1]
      if (!last || e.timeStamp > last.time) samples.push({ time: e.timeStamp, angle: raw })
      else if (e.timeStamp === last.time) samples[samples.length - 1] = { time: e.timeStamp, angle: raw }
      while (samples.length > 2 && samples[1].time < e.timeStamp - 200) samples.shift()
      return ok && delta !== 0
    }
    const move = (e: PointerEvent) => {
      let turned = false
      for (const c of [...(e.getCoalescedEvents?.() ?? []), e]) {
        if (!moved && Math.hypot(c.clientX - down.clientX, c.clientY - down.clientY) > 6) { moved = true; setDragging(true) }
        turned = track(c) || turned
      }
      if (!turned) return
      const to = magnet(raw, STEP)
      if (reduced) rotation.set(to); else animate(rotation, to, SNAP_TWEEN)
    }
    const finish = (e: PointerEvent, cancelled: boolean) => {
      if (!cancelled) move(e)
      stop()
      if (!cancelled && !moved && card !== null) return bringToFront(card)
      const speed = cancelled || reduced ? 0 : releaseSpeed(samples, e.timeStamp)
      if (speed) { const f = flingTarget(rotation.get(), speed, STEP); go(f.target, f.transition) } else go(snap(raw, STEP))
    }
    const on = (e: PointerEvent) => {
      if (e.pointerId !== id || e.timeStamp < down.timeStamp) return
      if (e.type === 'pointermove' && (e.buttons & 1) !== 0) return move(e)
      finish(e, e.type === 'pointercancel')
    }
    const types = ['pointermove', 'pointerup', 'pointercancel'] as const
    function stop() {
      for (const t of types) removeEventListener(t, on, true)
      setDragging(false); endDrag.current = null
      if (el.hasPointerCapture(id)) el.releasePointerCapture(id)
    }
    for (const t of types) addEventListener(t, on, true)
    endDrag.current = stop
    el.setPointerCapture(id)
    down.preventDefault()
  }

  const onKeyDown = (e: React.KeyboardEvent) => {
    const dir = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 0
    if (!dir) return
    e.preventDefault(); setTouched(true)
    go((Math.round(rotation.get() / STEP) + dir) * STEP, { ...SNAP_TWEEN, duration: 0.9 })
  }

  return (
    <motion.div
      ref={box}
      role="group"
      aria-label="Ring of pictures. Arrow keys turn it."
      tabIndex={0}
      className="image-ring-box"
      data-dragging={dragging || undefined}
      onPointerDown={onPointerDown}
      onPointerMove={(e) => {
        if (e.pointerType !== 'mouse' || e.buttons || reduced || !inView) return
        const b = e.currentTarget.getBoundingClientRect()
        pointer.set({ x: ((e.clientX - b.left) / b.width) * 100, y: ((e.clientY - b.top) / b.height) * 100 })
      }}
      onPointerLeave={() => pointer.set(null)}
      onClick={(e) => { // touch only: a tap brings the card forward (mouse clicks are handled by the drag code)
        const hit = byTouch.current && e.target instanceof Element ? e.target.closest<HTMLElement>('[data-card]') : null
        if (hit) { setTouched(true); bringToFront(Number(hit.dataset.card)) }
      }}
      onKeyDown={onKeyDown}
      initial={playIntro ? 'hidden' : false}
      animate="visible"
    >
      <motion.div className="absolute inset-0" style={{ rotateX: reduced ? 0 : leanX, rotateY: reduced ? 0 : leanY, transformPerspective: '75rem', transformOrigin: '44% 50%' }}>
        {PHOTOS.map((p, i) => <Card key={i} index={i} src={p.thumb} layout={layout} pointer={pointer} reduced={reduced} dragging={dragging} />)}
      </motion.div>
    </motion.div>
  )
}

function Card({ index, src, layout, pointer, reduced, dragging }: { index: number; src: string; layout: MotionValue<Spot[]>; pointer: MotionValue<Pointer>; reduced: boolean; dragging: boolean }) {
  const x = useTransform(layout, (l) => `${l[index].x}%`)
  const y = useTransform(layout, (l) => `${l[index].y}%`)
  const scale = useTransform(layout, (l) => l[index].scale)
  const opacity = useTransform(layout, (l) => l[index].opacity)
  const cursor = useTransform(layout, (l) => (l[index].scale === Math.max(...l.map((s) => s.scale)) ? 'grab' : 'pointer'))
  // Lean back under the pointer: full strength on the card, fading to nothing one card-width away.
  const lean = useTransform(() => {
    const p = pointer.get(), me = layout.get()[index]
    if (!p || me.scale < 0.01) return { x: 0, y: 0 }
    const half = (RING.cardWidth * me.scale) / 2
    const near = Math.max(0, Math.min(1, 2 - Math.max(Math.abs((p.x - me.x) / half), Math.abs((p.y - me.y) / ((half * STAGE_ASPECT) / (16 / 9))))))
    const k = near * near * (3 - 2 * near)
    return { x: 3 * clamp1((p.y - RING.cy) / RING.ry) * k, y: -3.6 * clamp1((p.x - RING.cx) / RING.rx) * k }
  })
  const rotateX = useSpring(useTransform(lean, (l) => l.x), TILT)
  const rotateY = useSpring(useTransform(lean, (l) => l.y), TILT)
  const fromFront = Math.min(index, COUNT - index)
  return (
    <motion.div
      className="pointer-events-none absolute inset-0"
      style={{ rotateX: reduced ? 0 : rotateX, rotateY: reduced ? 0 : rotateY, transformPerspective: '75rem', transformOrigin: '44% 50%' }}
      variants={{ hidden: { x: '-14%' }, visible: { x: '0%' } }}
      transition={{ duration: 1.4, delay: 0.06 * fromFront, ease: [0.22, 1, 0.36, 1] }}
    >
      <motion.div className="absolute inset-0" style={{ x, y }} variants={{ hidden: { opacity: 0 }, visible: { opacity: 1 } }} transition={{ duration: 0.48, delay: 0.1 * fromFront, ease: [1 / 3, 0, 2 / 3, 1] }}>
        <motion.div data-card={index} className="pointer-events-auto absolute aspect-video" style={{ x: '-50%', y: '-50%', scale, opacity, width: `${RING.cardWidth}%`, cursor: dragging ? 'grabbing' : cursor }}>
          <img src={src} alt="" draggable={false} className="absolute inset-0 size-full object-cover" />
        </motion.div>
      </motion.div>
    </motion.div>
  )
}
