/**
 * Orbit, after Lorenzo Dossi ("Interactive SVG animation"). Rebuilt from his video only, so every number
 * here is read off frames, not his code.
 * Two hairline circles. The intro tilts them back in 3D until they read as a planet's ring, axes and a
 * dotted sphere draw in, and from then on the whole thing turns to follow the pointer.
 *
 * HOW IT WORKS
 * 1. Nothing is drawn in 3D. The scene is one rotation (pitch, yaw, spin) and every shape is worked out
 *    from it each frame: a circle seen at an angle is exactly an ellipse, as wide as the circle, as tall as
 *    the circle times how much its plane faces you, and turned at right angles to where its axis points.
 * 2. So the ring, the small ring and the sphere's two dotted meridians are plain SVG <ellipse>s, and the
 *    three axes are <line>s between two projected points. The sphere's outline never changes: a sphere is a
 *    circle from every side.
 * 3. The intro is one clock (4s): fade in (0.15 to 1.4s), shrink to 85% while the small ring slides to the
 *    centre (1.4 to 3.1s), tilt back to 73 degrees with a sideways swing that dies out (2.4 to 3.9s), axes
 *    grow from the centre (2.5 to 3.4s), sphere dots fade in (3.1 to 3.9s).
 * 4. Afterwards the pointer sets a target (up to 45 degrees of pitch and yaw) and the rotation eases
 *    towards it, 140ms behind. When the pointer leaves it eases back.
 * 5. Hairlines stay one pixel at any size: vector-effect: non-scaling-stroke.
 *
 * REDUCED MOTION: the finished pose is shown at once and does not follow the pointer.
 *
 * DIFFERS FROM HIS: timings, angles and sizes are estimates from 24 stills of his video. Click or Enter
 * replays the intro and the arrow keys turn it (he shows neither). On touch it follows a horizontal drag.
 */
import { useCallback, useEffect, useRef, type KeyboardEvent } from 'react'
import type { DemoProps } from '../../shell/registry'
import { useAutoplay } from '../../shell/useAutoplay'

const RING = 0.83 // radius of the big circle, in a -1.6..1.6 box
const SMALL = 0.085
const SMALL_START = 0.52 // the small circle starts this far right of the centre
const SPHERE = 0.52
const AXIS = 1.0
const REST = { pitch: 73, yaw: 0 }
const SPIN = 45 // the in-plane axes sit diagonally
const INTRO = 4000

const rad = (deg: number) => (deg * Math.PI) / 180
const clamp01 = (t: number) => Math.min(1, Math.max(0, t))
const span = (t: number, from: number, to: number) => clamp01((t - from) / (to - from))
const inOut = (t: number) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2)
const out = (t: number) => 1 - (1 - t) ** 3

type Vec = [number, number, number]
/** Turn a point of the scene: spin in the ring's plane, then pitch back, then yaw sideways. Screen is x right, y down. */
function rotate([x, y, z]: Vec, pitch: number, yaw: number, spin: number): Vec {
  const cs = Math.cos(spin), ss = Math.sin(spin), cp = Math.cos(pitch), sp = Math.sin(pitch), cy = Math.cos(yaw), sy = Math.sin(yaw)
  const x1 = x * cs - y * ss, y1 = x * ss + y * cs // spin about the ring's axis
  const y2 = y1 * cp - z * sp, z2 = y1 * sp + z * cp // pitch about the screen's horizontal
  return [x1 * cy + z2 * sy, y2, -x1 * sy + z2 * cy] // yaw about the screen's vertical
}

/** A circle whose axis points along `normal`, as the ellipse you actually see. */
function seen(el: SVGEllipseElement, normal: Vec, radius: number, cx = 0, cy = 0) {
  el.setAttribute('rx', `${radius}`)
  el.setAttribute('ry', `${Math.max(radius * Math.abs(normal[2]), 1e-4)}`)
  el.setAttribute('transform', `translate(${cx} ${cy}) rotate(${(Math.atan2(normal[1], normal[0]) * 180) / Math.PI + 90})`)
}

export default function Orbit({ active = true, autoplay }: DemoProps) {
  const svg = useRef<SVGSVGElement>(null)
  const ring = useRef<SVGEllipseElement>(null)
  const small = useRef<SVGEllipseElement>(null)
  const axes = useRef<SVGGElement>(null)
  const sphere = useRef<SVGGElement>(null)
  const s = useRef({ clock: INTRO, pitch: REST.pitch, yaw: REST.yaw, goal: { ...REST }, raf: 0, last: 0, running: false })

  const draw = useCallback(() => {
    const m = s.current, t = m.clock / 1000
    const tilt = inOut(span(t, 2.4, 3.9))
    // During the intro the pose comes from the clock; the pointer's share fades in with the tilt.
    const pitch = rad(m.pitch * tilt)
    const yaw = rad(m.yaw * tilt - 38 * Math.sin(Math.PI * span(t, 2.4, 3.9)) * (1 - tilt))
    const spin = rad(SPIN)
    const size = 1 - 0.15 * inOut(span(t, 1.4, 2.4))
    const normal = rotate([0, 0, 1], pitch, yaw, spin)
    const fade = span(t, 0.15, 1.4)

    seen(ring.current!, normal, RING * size)
    ring.current!.style.opacity = `${fade}`
    // The small ring lies in the same plane; it slides along the plane's own x to the centre.
    const slide = SMALL_START * RING * size * (1 - inOut(span(t, 1.4, 3.1)))
    const at = rotate([slide, 0, 0], pitch, yaw, 0)
    seen(small.current!, normal, (SMALL + 0.03 * tilt) * size, at[0], at[1])
    small.current!.style.opacity = `${fade}`

    // Axes: the ring's two in-plane directions and its pole, growing out of the centre one after another.
    const lines = axes.current!.children
    const dirs: Vec[] = [[1, 0, 0], [0, 1, 0], [0, 0, 1]]
    dirs.forEach((dir, i) => {
      const [x, y] = rotate(dir, pitch, yaw, spin)
      const grow = out(span(t, 2.5 + i * 0.08, 3.1 + i * 0.08)), back = out(span(t, 2.8 + i * 0.08, 3.4 + i * 0.08))
      const line = lines[i] as SVGLineElement
      line.setAttribute('x1', `${-x * AXIS * back}`)
      line.setAttribute('y1', `${-y * AXIS * back}`)
      line.setAttribute('x2', `${x * AXIS * grow}`)
      line.setAttribute('y2', `${y * AXIS * grow}`)
      line.style.opacity = grow > 0 ? '1' : '0'
    })

    // The sphere: a fixed outline and two meridians through the pole.
    sphere.current!.style.opacity = `${span(t, 3.1, 3.9)}`
    seen(sphere.current!.children[1] as SVGEllipseElement, rotate([1, 0, 0], pitch, yaw, spin), SPHERE)
    seen(sphere.current!.children[2] as SVGEllipseElement, rotate([0, 1, 0], pitch, yaw, spin), SPHERE)
  }, [])

  const tick = useCallback((now: number) => {
    const m = s.current
    const dt = Math.min(now - m.last, 50)
    m.last = now
    m.clock = Math.min(INTRO, m.clock + dt)
    const k = 1 - Math.exp(-dt / 140)
    m.pitch += (m.goal.pitch - m.pitch) * k
    m.yaw += (m.goal.yaw - m.yaw) * k
    draw()
    // Stop as soon as there is nothing left to move: no idle loop.
    const settled = m.clock >= INTRO && Math.abs(m.goal.pitch - m.pitch) < 0.02 && Math.abs(m.goal.yaw - m.yaw) < 0.02
    if (settled) m.running = false
    else m.raf = requestAnimationFrame(tick)
  }, [draw])

  const wake = useCallback(() => {
    const m = s.current
    if (m.running || !active) return
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) { m.clock = INTRO; m.pitch = m.goal.pitch = REST.pitch; m.yaw = m.goal.yaw = REST.yaw; draw(); return }
    m.running = true
    m.last = performance.now()
    m.raf = requestAnimationFrame(tick)
  }, [active, draw, tick])

  const replay = useCallback(() => {
    s.current.clock = 0
    wake()
  }, [wake])

  const aim = useCallback((x: number, y: number) => {
    // x, y: -1..1 across the stage. Pointer below opens the ring towards you, pointer to the side swings it.
    s.current.goal = { pitch: Math.min(80, Math.max(20, REST.pitch - y * 45)), yaw: REST.yaw + x * 45 }
    wake()
  }, [wake])

  // Play the intro the first time the demo is active; show the finished pose while it is not.
  const played = useRef(false)
  useEffect(() => {
    const m = s.current
    if (active && !played.current) { played.current = true; replay() } else { draw(); wake() }
    return () => { cancelAnimationFrame(m.raf); m.running = false }
  }, [active, replay, draw, wake])

  useAutoplay(autoplay, async ({ wait }) => {
    replay()
    await wait(4300)
    aim(-0.7, 0.8)
    await wait(1100)
    aim(0.8, -0.3)
    await wait(1100)
    aim(0, 0)
    await wait(700)
  })

  const fromPointer = (e: { clientX: number; clientY: number }) => {
    const box = svg.current!.getBoundingClientRect()
    aim(Math.max(-1, Math.min(1, ((e.clientX - box.left) / box.width) * 2 - 1)), Math.max(-1, Math.min(1, ((e.clientY - box.top) / box.height) * 2 - 1)))
  }
  const onKeyDown = (e: KeyboardEvent) => {
    const move = { ArrowLeft: [-12, 0], ArrowRight: [12, 0], ArrowUp: [0, 10], ArrowDown: [0, -10] }[e.key]
    if (move) {
      e.preventDefault()
      const g = s.current.goal
      s.current.goal = { yaw: Math.max(-45, Math.min(45, g.yaw + move[0])), pitch: Math.max(20, Math.min(80, g.pitch + move[1])) }
      wake()
    } else if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault()
      replay()
    } else if (e.key === 'Escape') {
      e.preventDefault()
      aim(0, 0)
    }
  }

  const hairline = { fill: 'none', vectorEffect: 'non-scaling-stroke' as const }
  return (
    <svg
      ref={svg}
      viewBox="-1.6 -1.6 3.2 3.2"
      role="img"
      aria-label="A ring around a dotted sphere. Move the pointer or use the arrow keys to turn it, Enter to replay."
      tabIndex={0}
      className="aspect-square w-full max-w-[520px] touch-pan-y select-none rounded-2xl outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black/50"
      onPointerMove={fromPointer}
      onPointerLeave={(e) => e.pointerType === 'mouse' && aim(0, 0)}
      onClick={(e) => e.detail > 0 && s.current.clock >= INTRO && replay()}
      onKeyDown={onKeyDown}
    >
      <g ref={axes} stroke="#c4c4c4" strokeWidth={1} strokeLinecap="round">
        <line {...hairline} />
        <line {...hairline} />
        <line {...hairline} />
      </g>
      <g ref={sphere} stroke="#777" strokeWidth={1.4} strokeLinecap="round" strokeDasharray="0.01 5">
        <circle r={SPHERE} {...hairline} />
        <ellipse {...hairline} />
        <ellipse {...hairline} />
      </g>
      <ellipse ref={ring} stroke="#111" strokeWidth={1} {...hairline} />
      <ellipse ref={small} stroke="#111" strokeWidth={1} {...hairline} />
    </svg>
  )
}
