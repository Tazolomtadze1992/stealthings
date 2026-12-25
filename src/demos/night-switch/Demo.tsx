import { useCallback, useEffect, useRef, useState, type MouseEvent, type PointerEvent } from 'react'
import type { DemoProps } from '../../shell/registry'
import { useAutoplay } from '../../shell/useAutoplay'
import { drawIcon } from './icon'
import './night-switch.css'

/**
 * DAY AND NIGHT SWITCH
 * A big switch sunk into the wall. The wall, the dip, the knob, the light and the icon all go from night to day together.
 *
 * HOW IT WORKS
 * 1. One number, the place of the knob (0 left, 1 right), drives everything: the colour of the wall, the colour of the
 *    light and how far the little squares are from home. So you can drag slowly, stop half way, or turn around.
 * 2. The light is a short piece of a line that runs around the knob. It always runs the same way round: under the knob
 *    while it waits, up the right side while you go right, over the top, down the left side on the way back. One trip
 *    there and back is one full lap, so it is always on the side you are going to.
 * 3. Put the pointer on the knob and the light leaves its resting side and gets ready for the next trip: at night it goes
 *    under the knob, by day on top of it.
 * 4. The icon is about 200 little squares. Each has a place in the moon, a place in the sun and a direction to wander off.
 *    Half way they are furthest from home, and white turns into black just when both are hard to see on the grey.
 * 5. Every surface is there twice, night and day, and the day one fades in on top. The light does not mix from blue to
 *    orange directly (that gives mud), it goes over lilac and peach, so it looks nearly white in the middle.
 * 6. Pressing makes the knob 5% smaller. Moving makes it up to 10% wider and flatter, more the faster it goes.
 *
 * Read off the frames: track 147 of a 358 wide picture and 1.93 times as wide as high, light about a third of the way
 * round, the colours half way. Keyboard: Space or Enter. Reduced motion: it swaps at once, nothing runs around.
 * Differs from the original: the video only shows it being dragged, so the speed after a single click (about 0.5s) is a
 * guess, and so is the rule for where the light rests. Sizes are scaled from a small video.
 */

const TRAVEL = 130 // how far the knob goes, in pixels
const KNOB = 127, OUT = 4.6 // the light runs this far outside the knob
const PIECE = 0.33 // how much of the way round is lit
const GLOW = [[0, 104, 128, 255], [0.2, 120, 135, 255], [0.4, 205, 190, 255], [0.48, 255, 214, 222], [0.58, 255, 205, 160], [0.75, 255, 196, 92], [1, 255, 176, 34]]
const CORE = [[0, 232, 240, 255], [0.45, 255, 246, 250], [0.65, 255, 236, 205], [1, 255, 226, 60]]

const colour = (stops: number[][], at: number) => {
  const i = Math.max(1, stops.findIndex((s) => s[0] >= at)), a = stops[i - 1], b = stops[i], f = Math.min(1, Math.max(0, (at - a[0]) / (b[0] - a[0])))
  return [1, 2, 3].map((n) => Math.round(a[n] + (b[n] - a[n]) * f)).join(' ')
}
/** A rounded square, starting at the middle of the bottom edge and going to the right, then up. */
const ring = (out: number, round: number) => {
  const a = 110 - out, b = 110 + KNOB + out, m = 110 + KNOB / 2, r = round + out, c = `A${r} ${r} 0 0 0`
  return `M${m} ${b}H${b - r}${c} ${b} ${b - r}V${a + r}${c} ${b - r} ${a}H${a + r}${c} ${a} ${a + r}V${b - r}${c} ${a + r} ${b}Z`
}
const OUTSIDE = ring(OUT, 36), INSIDE = ring(0, 36)

type Spring = { at: number; v: number; to: number; pull: number; drag: number }
const spring = (at: number, pull: number, drag: number): Spring => ({ at, v: 0, to: at, pull, drag })

export default function Demo({ active = true, autoplay = false }: DemoProps) {
  const [day, setDay] = useState(false)
  const root = useRef<HTMLDivElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  // `trips` counts how often the switch has changed. Even is night, odd is day. The light is at trips x half a lap.
  const s = useRef({ x: spring(0, 210, 25), lap: spring(-0.25, 150, 23), press: spring(0, 700, 40), trips: 0, held: false, dragged: false, hand: -1, from: 0, start: 0, frame: 0, last: 0, live: active })

  const paint = useCallback(() => {
    const { x, lap, press } = s.current, el = root.current
    if (!el) return // being taken off the page
    const at = Math.min(1, Math.max(0, x.at)), fast = Math.min(0.1, Math.abs(x.v) * 0.026)
    const set = (k: string, v: string | number) => el.style.setProperty(k, String(v))
    set('--day', at * at * (3 - 2 * at)) // the wall changes slowly near both ends and fast in the middle
    set('--x', `${x.at * TRAVEL}px`)
    set('--sx', 1 - press.at * 0.04 + fast)
    set('--sy', 1 - press.at * 0.05 - fast * 0.7)
    set('--glow', colour(GLOW, at))
    set('--core', colour(CORE, at))
    el.querySelectorAll('path').forEach((p) => p.setAttribute('stroke-dashoffset', String(-(((lap.at - PIECE / 2) % 1) + 1))))
    const c = canvas.current!, g = c.getContext('2d')!, r = Math.min(3, Math.max(2, devicePixelRatio))
    if (c.width !== 84 * r) c.width = c.height = 84 * r
    g.setTransform(r, 0, 0, r, 42 * r, 42 * r)
    g.clearRect(-42, -42, 84, 84)
    drawIcon(g, at)
  }, [])

  const run = useCallback(() => {
    const me = s.current, still = matchMedia('(prefers-reduced-motion: reduce)').matches
    const over = me.hand > me.x.to * TRAVEL && me.hand < me.x.to * TRAVEL + 140 // is the pointer on the knob, or on the place it is going to?
    // Where the light belongs: half a lap per trip, and a quarter lap less while nobody is pointing at the knob.
    me.lap.to = me.held && me.dragged ? me.trips / 2 + Math.abs(me.x.to - (me.trips % 2)) / 2 : me.trips / 2 - (over || me.held ? 0 : 0.25)
    const parts = [me.x, me.lap, me.press]
    if (still || !me.live) { parts.forEach((p) => { p.at = p.to; p.v = 0 }); cancelAnimationFrame(me.frame); me.frame = 0; paint(); return }
    if (me.frame) return
    me.last = performance.now()
    const step = (now: number) => {
      let left = Math.min(0.05, Math.max(0, now - me.last) / 1000)
      me.last = now
      for (; left > 0; left -= 0.004) for (const p of parts) { const h = Math.min(0.004, left); p.v += ((p.to - p.at) * p.pull - p.v * p.drag) * h; p.at += p.v * h }
      const rest = parts.every((p) => Math.abs(p.to - p.at) < 0.0006 && Math.abs(p.v) < 0.004)
      if (rest) parts.forEach((p) => { p.at = p.to; p.v = 0 })
      paint()
      me.frame = rest ? 0 : requestAnimationFrame(step)
    }
    me.frame = requestAnimationFrame(step)
  }, [paint])

  useEffect(() => {
    const me = s.current
    me.live = active
    run()
    return () => { cancelAnimationFrame(me.frame); me.frame = 0 }
  }, [active, run])

  /** Go to one side. It only counts as a trip if that is not where we already were. */
  const go = (to: number) => {
    const me = s.current
    if (me.trips % 2 !== to) me.trips++
    me.x.to = to
    setDay(to === 1)
    run()
  }
  const flip = () => go(1 - (s.current.trips % 2))

  const onDown = (e: PointerEvent<HTMLButtonElement>) => {
    if (e.button) return
    const me = s.current
    e.currentTarget.setPointerCapture(e.pointerId)
    Object.assign(me, { held: true, dragged: false, from: e.clientX, start: me.x.at })
    me.press.to = 1
    run()
  }
  const onMove = (e: PointerEvent<HTMLButtonElement>) => {
    const me = s.current, box = e.currentTarget.getBoundingClientRect(), size = box.width / 270
    me.hand = e.pointerType === 'touch' ? -1 : (e.clientX - box.left) / size
    if (me.held) {
      const by = (e.clientX - me.from) / size
      if (Math.abs(by) > 4) me.dragged = true
      if (me.dragged) me.x.to = Math.min(1, Math.max(0, me.start + by / TRAVEL))
    }
    run()
  }
  const onUp = () => {
    const me = s.current
    if (!me.held) return
    me.held = false
    me.press.to = 0
    if (me.dragged) go(me.x.to > 0.5 ? 1 : 0)
    else run()
  }
  const onClick = (e: MouseEvent) => {
    // A drag ends with a click too. That one is already dealt with.
    if (s.current.dragged && e.detail) { s.current.dragged = false; return }
    flip()
  }

  useAutoplay(autoplay, async ({ wait }) => {
    const me = s.current
    await wait(350); me.press.to = 1; run()
    await wait(130); me.press.to = 0; flip()
    await wait(1300)
  })

  const line = (name: string, d: string) => <path className={`night-switch-${name}`} d={d} pathLength={1} strokeDasharray={`${PIECE} ${1 - PIECE}`} />
  return (
    <div ref={root} className="night-switch">
      <span className="night-switch-day" />
      <button type="button" role="switch" aria-checked={day} aria-label="Day mode" className="night-switch-track"
        onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp} onPointerLeave={() => { s.current.hand = -1; run() }} onClick={onClick}>
        <span className="night-switch-day" />
        <span className="night-switch-knob">
          <span className="night-switch-shade" />
          <svg className="night-switch-light" aria-hidden="true">{line('far', OUTSIDE)}{line('near', OUTSIDE)}{line('line', OUTSIDE)}</svg>
          <span className="night-switch-face">
            <span className="night-switch-day" />
            <svg className="night-switch-light" aria-hidden="true">{line('deep', INSIDE)}{line('in', INSIDE)}{line('edge', INSIDE)}</svg>
            <span className="night-switch-rim" />
            <canvas ref={canvas} className="night-switch-icon" />
          </span>
        </span>
      </button>
    </div>
  )
}
