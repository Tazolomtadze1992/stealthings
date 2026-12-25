import { useCallback, useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react'
import { useReducedMotion } from 'motion/react'
import type { DemoProps } from '../../shell/registry'
import { useAutoplay } from '../../shell/useAutoplay'
import './timer-morph.css'

/**
 * TIMER THAT BENDS INTO A RING
 * A countdown is a bar while you set it and a ring while it runs. It is the same line in both.
 *
 * HOW IT WORKS
 * 1. One number, `bend`, goes from 0 (flat) to 1 (closed ring). From it comes everything about the line: how much it
 *    curves (0 to 360 degrees), how long it is (264 to 653 pixels, it has to grow to fit around the number) and where
 *    its lowest point sits. The path is drawn again on every frame, so there is never a second shape to fade to.
 * 2. `bend` is pulled to its goal by a soft spring: quick start, long soft landing, no overshoot. Pressing the other
 *    way in the middle just changes the goal and the line turns around from where it is, with its speed.
 * 3. The two buttons have their own, slightly faster number. They shrink to about half on the way, so they can slip
 *    under the digits, and grow again when they arrive.
 * 4. The orange part is measured as a share of the line, not as an angle. So it means the same in both shapes, and
 *    dragging works in both: the nearest point on the line, whatever its shape, is the time you get.
 * 5. Cross puts the time back to full at once and only then bends the line flat, so you see a full line unroll.
 *
 * Read from the original: bend about 0.6s (a third after 0.13s, two thirds after 0.23s), buttons smallest about
 * 0.12s after the press. The white dot at the end shows only while you point at the line.
 * Differs from the original: Inter with a thin outline instead of a semi-bold font, the arrow keys, and what happens
 * at zero (it unrolls and refills) is my guess from one frame.
 */

const FULL = 30 // seconds
const BAR = 264, RADIUS = 104, RING = 2 * Math.PI * RADIUS // lengths along the middle of the line
const BAR_Y = 64 // the flat line sits this far below the middle of the ring
const W = 360, H = 240, CX = W / 2, CY = 118

const mix = (a: number, b: number, t: number) => a + (b - a) * t
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v))
const text = (s: number) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`

/** The line at one amount of bend. `at(0)` is its start, `at(1)` its end. */
function shape(bend: number) {
  const turn = 2 * Math.PI * bend, length = mix(BAR, RING, bend)
  const low = mix(BAR_Y, RADIUS, bend) + bend * (1 - bend) * (30 + 95 * bend) // dips a little lower on the way
  const at = (s: number): [number, number] => {
    if (turn < 0.004) return [CX + (s - 0.5) * length, CY + low]
    const r = length / turn, a = (s - 0.5) * turn
    return [CX + r * Math.sin(a), CY + low - r + r * Math.cos(a)]
  }
  const path = (to: number) => {
    const p = (s: number) => at(s).map((v) => v.toFixed(2)).join(' ')
    if (turn < 0.004) return `M${p(0)}L${p(to)}`
    const r = (length / turn).toFixed(2)
    return `M${p(0)}A${r} ${r} 0 0 0 ${p(to / 2)}A${r} ${r} 0 0 0 ${p(to)}` // two halves, so a full circle is possible
  }
  return { at, path }
}

/** One step of a soft spring without overshoot. */
const step = (s: { v: number; vel: number }, goal: number, speed: number, dt: number) => {
  const d = s.v - goal, k = (s.vel + speed * d) * dt, e = Math.exp(-speed * dt)
  s.v = goal + (d + k) * e; s.vel = (s.vel - speed * k) * e
  if (Math.abs(s.v - goal) < 0.0004 && Math.abs(s.vel) < 0.004) { s.v = goal; s.vel = 0; return true }
  return false
}

export default function Demo({ active = true, autoplay = false }: DemoProps) {
  const still = !!useReducedMotion()
  const svg = useRef<SVGSVGElement>(null), track = useRef<SVGPathElement>(null), fill = useRef<SVGPathElement>(null), hit = useRef<SVGPathElement>(null), dot = useRef<SVGCircleElement>(null)
  const label = useRef<HTMLDivElement>(null), digits = useRef<HTMLDivElement>(null), playBtn = useRef<HTMLButtonElement>(null), crossBtn = useRef<HTMLButtonElement>(null)
  const m = useRef({ bend: { v: 0, vel: 0 }, btn: { v: 0, vel: 0 }, share: { v: 1, vel: 0 }, left: FULL, drag: false, raf: 0, last: 0 })
  const [ring, setRing] = useState(false)
  const [running, setRunning] = useState(false)
  const [secs, setSecs] = useState(FULL)
  const [held, setHeld] = useState(false)

  const draw = useCallback(() => {
    const { bend, btn, share } = m.current, line = shape(bend.v), b = btn.v
    track.current!.setAttribute('d', line.path(1)); hit.current!.setAttribute('d', line.path(1))
    fill.current!.setAttribute('d', line.path(Math.max(0.0001, share.v)))
    const [x, y] = line.at(share.v); dot.current!.setAttribute('cx', x.toFixed(2)); dot.current!.setAttribute('cy', y.toFixed(2))
    label.current!.style.transform = `translate(-50%, -50%) translateY(${mix(-25, -54, bend.v)}px)`
    digits.current!.style.transform = `translate(-50%, -50%) translateY(${mix(9, -22, bend.v)}px) scale(${mix(1, 0.94, bend.v)})`
    const far = mix(110, 27.7, b), down = 41.5 * (1 - Math.pow(Math.max(0, 1 - b), 1.5)), size = (mix(55, 45, b) - 21 * Math.sin(Math.PI * clamp(b, 0, 1))) / 55
    playBtn.current!.style.transform = `translate(${-far}px, ${down}px) scale(${size})`
    crossBtn.current!.style.transform = `translate(${far}px, ${down}px) scale(${size})`
  }, [])

  const cancel = useCallback(() => { m.current.left = FULL; m.current.share.v = 1; m.current.share.vel = 0; setSecs(FULL); setRunning(false); setRing(false) }, [])

  // One loop for everything that moves. It stops by itself when nothing does.
  useEffect(() => {
    const s = m.current
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - s.last) / 1000); s.last = now
      if (running && !s.drag) { s.left = Math.max(0, s.left - dt); setSecs(Math.ceil(s.left - 0.001)); if (s.left === 0) { cancel(); return } }
      const goal = ring ? 1 : 0
      if (still) { s.bend.v = s.btn.v = goal; s.bend.vel = s.btn.vel = 0 }
      const a = still || step(s.bend, goal, 10, dt), b = still || step(s.btn, goal, 13, dt), c = step(s.share, s.left / FULL, 40, dt)
      draw()
      s.raf = running || s.drag || held || !(a && b && c) ? requestAnimationFrame(tick) : 0
    }
    draw()
    if (active) { if (performance.now() - s.last > 100) s.last = performance.now(); s.raf = requestAnimationFrame(tick) }
    return () => cancelAnimationFrame(s.raf)
  }, [active, ring, running, held, secs, still, draw, cancel])

  const setTo = (left: number) => { m.current.left = left; setSecs(clamp(Math.round(left), 1, FULL)) }
  const toggle = () => { if (!running) m.current.left = secs; setRing(true); setRunning(!running) }

  /** The nearest point on the line, in whatever shape it has now. Never jumps from one end of the ring to the other. */
  const follow = (e: PointerEvent, first = false) => {
    const box = svg.current!.getBoundingClientRect(), px = (e.clientX - box.left) * (W / box.width), py = (e.clientY - box.top) * (H / box.height)
    const { at } = shape(m.current.bend.v); let best = 0, near = Infinity
    for (let i = 0; i <= 240; i++) { const [x, y] = at(i / 240), d = (x - px) ** 2 + (y - py) ** 2; if (d < near) { near = d; best = i / 240 } }
    const was = m.current.left / FULL
    if (!first && Math.abs(best - was) > 0.5) best = was > 0.5 ? 1 : 0
    setTo(clamp(best * FULL, 1, FULL))
  }
  const down = (e: PointerEvent<SVGPathElement>) => { if (e.button) return; e.currentTarget.setPointerCapture(e.pointerId); m.current.drag = true; setHeld(true); follow(e, true) }
  const up = () => { if (!m.current.drag) return; m.current.drag = false; m.current.left = secs; setHeld(false) }
  const onKeyDown = (e: KeyboardEvent) => {
    const to = { ArrowRight: secs + 1, ArrowUp: secs + 1, ArrowLeft: secs - 1, ArrowDown: secs - 1, PageUp: secs + 5, PageDown: secs - 5, Home: 1, End: FULL }[e.key]
    if (to === undefined) return
    e.preventDefault(); setTo(clamp(to, 1, FULL))
  }
  useAutoplay(autoplay, async ({ wait }) => { cancel(); await wait(700); setRing(true); setRunning(true); await wait(3200); cancel(); await wait(1300) })

  return (
    <div className="timer-morph" data-held={held} role="group" aria-label="Focus timer">
      <svg ref={svg} viewBox={`0 0 ${W} ${H}`} width={W} height={H}>
        <path ref={track} className="timer-morph-track" />
        <path ref={fill} className="timer-morph-fill" />
        <path ref={hit} className="timer-morph-hit" tabIndex={0} role="slider" aria-label="Time left in seconds" aria-valuemin={1} aria-valuemax={FULL} aria-valuenow={secs} aria-valuetext={`${secs} seconds`}
          onKeyDown={onKeyDown} onPointerDown={down} onPointerMove={(e) => m.current.drag && follow(e)} onPointerUp={up} onPointerCancel={up} onLostPointerCapture={up} />
        <circle ref={dot} className="timer-morph-dot" r="3.8" />
      </svg>
      <div ref={label} className="timer-morph-label">
        <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true"><path d="M6 0l1.5 2.6h1.9v1.9L12 6l-2.6 1.5v1.9H7.5L6 12 4.5 9.4H2.6V7.5L0 6l2.6-1.5V2.6h1.9z" fill="#8a8a8a" /><circle cx="6" cy="6" r="2.6" fill="#111" /></svg>
        FOCUS
      </div>
      <div ref={digits} className="timer-morph-time">{text(secs)}</div>
      <button ref={playBtn} type="button" className="timer-morph-btn" aria-label={running ? 'Pause' : 'Start'} onClick={toggle}>
        <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">{running
          ? <path d="M7.2 3.6h2.4q.6 0 .6.6v15.6q0 .6-.6.6H7.2q-.6 0-.6-.6V4.2q0-.6.6-.6zM14.4 3.6h2.4q.6 0 .6.6v15.6q0 .6-.6.6h-2.4q-.6 0-.6-.6V4.2q0-.6.6-.6z" />
          : <path d="M4.5 4.4v15.2c0 1.1 1.2 1.7 2.1 1.2L20.3 13.2c1-.5 1-1.9 0-2.4L6.6 3.2c-.9-.5-2.1.1-2.1 1.2z" />}</svg>
      </button>
      <button ref={crossBtn} type="button" className="timer-morph-btn" aria-label="Reset" onClick={cancel}>
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" aria-hidden="true"><path d="M3.5 3.5l17 17M20.5 3.5l-17 17" /></svg>
      </button>
    </div>
  )
}
