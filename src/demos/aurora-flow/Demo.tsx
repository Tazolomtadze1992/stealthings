/**
 * Aurora Flow, after Lorenzo Dossi (designengineer.lorenzodossi.com/aurora-flow). Shader logic ported from
 * his shipped code (his runs on three.js, this is raw WebGL2 in aurora.ts).
 *
 * An SVG path becomes a soft glowing line drawing with blue light travelling through it.
 *
 * HOW IT WORKS
 * 1. The path is not rasterised by the browser. A shader measures, for every pixel, the distance to the
 *    nearest curve and paints white where that is under 7px. Hard, even lines, at any size.
 * 2. Blur (sigma 2px) then threshold at 50% turns sharp crossings into rounded joints, like ink bleeding
 *    into corners. That is the "Intersection" dial. Threshold softness is 1%, so the line stays crisp.
 * 3. A second blur (sigma 4px, the "Blur" dial) makes the glow. Its result is only used as opacity.
 * 4. Colour comes from two ring patterns centred on opposite corners (top left, bottom right):
 *    0.5 + 0.5 * sin(18 * distance - time), mapped through three blues. The two are mixed along the
 *    diagonal, so light seems to run from both corners into the middle. "Speed" multiplies time (2 = default).
 * 5. A squashed circle at 42% / 50% fades the drawing out around it (radius 0.4, softness 0.3). On entry
 *    that radius starts at 2.5, far outside the frame, so the picture is revealed from the edges inwards.
 * 6. The frame around it is CSS: a conic gradient border whose start angle is an animated @property (one
 *    turn per 2s), and `filter: saturate()` for the Saturation dial.
 * Steps 1 to 3 are redrawn only when a dial moves; a frame costs one cheap pass. Rendering is 1x, never retina.
 *
 * Runs only while `active`; otherwise the last frame stays. Reduced motion: one still frame, no border spin.
 *
 * Differs from his: my own path (four overlapping circles) instead of his client's mark. No sound. The dials
 * sit next to the picture instead of in his pop-out menu, and Intersection / Speed show numbers where he
 * draws tiny animated previews. The reveal on entry is timed by me (1.6s); his follows the gallery scroll.
 * Only M, L, C, Z path commands are parsed (his also takes quadratics and rounded rects).
 */
import { animate, type AnimationPlaybackControls } from 'motion/react'
import { useCallback, useEffect, useRef, useState } from 'react'
import type { DemoProps } from '../../shell/registry'
import { useAutoplay } from '../../shell/useAutoplay'
import { ElasticSlider } from '../elastic-slider/ElasticSlider'
import { ThemeSwitch, type Theme } from '../elastic-slider/ThemeSwitch'
import { createAurora, parsePath } from './aurora'
import './aurora-flow.css'

const WIDTH = 500, HEIGHT = 350
const expoOut = (t: number) => (t === 1 ? 1 : 1 - Math.pow(2, -10 * t))

/** A circle as four cubic beziers (0.5523 is the usual handle length for a quarter arc). */
function circle(cx: number, cy: number, r: number) {
  const k = r * 0.5523
  return `M${cx - r},${cy} C${cx - r},${cy - k} ${cx - k},${cy - r} ${cx},${cy - r} C${cx + k},${cy - r} ${cx + r},${cy - k} ${cx + r},${cy} C${cx + r},${cy + k} ${cx + k},${cy + r} ${cx},${cy + r} C${cx - k},${cy + r} ${cx - r},${cy + k} ${cx - r},${cy}`
}
/** The drawing, in a 500 x 350 viewBox: four circles overlapping around the centre. */
const PATH = [circle(155, 175, 100), circle(345, 175, 100), circle(250, 117, 92), circle(250, 233, 92)].join(' ')

const START = { intersection: 2, blur: 4, speed: 2, saturation: 0.85 }
type Dials = typeof START
const between = (lo: number, hi: number) => lo + Math.random() * (hi - lo)

export default function AuroraFlowDemo({ active = true, autoplay }: DemoProps) {
  const [theme, setTheme] = useState<Theme>('light')
  const [dials, setDials] = useState(START) // what the sliders are told; the shader reads `live`
  const frame = useRef<HTMLDivElement>(null)
  const holder = useRef<HTMLDivElement>(null)
  // Opened on its own page it starts hidden and reveals itself; as a resting grid tile it is simply there.
  const live = useRef({ ...START, circleRadius: active ? 2.5 : 0.4, circleFade: active ? 0.7 : 0.3 })
  const time = useRef(0)
  const draw = useRef<() => void>(() => {})
  const moves = useRef<AnimationPlaybackControls[]>([])
  const revealed = useRef(!active)
  const stopMoves = () => { moves.current.forEach((m) => m.stop()); moves.current = [] }

  // WebGL lives exactly as long as the component. The canvas is made here so it can be thrown away whole.
  useEffect(() => {
    const canvas = document.createElement('canvas')
    const aurora = createAurora(canvas, parsePath(PATH, WIDTH, HEIGHT))
    const box = holder.current
    if (!aurora || !box) return
    box.appendChild(canvas)
    draw.current = () => aurora.render({ thickness: 7, intersection: live.current.intersection, blur: live.current.blur, circleRadius: live.current.circleRadius, circleFade: live.current.circleFade }, time.current)
    const ro = new ResizeObserver(() => { aurora.resize(box.clientWidth, box.clientHeight); draw.current() })
    ro.observe(box)
    return () => { ro.disconnect(); draw.current = () => {}; aurora.dispose(); canvas.remove() }
  }, [])

  // The reveal: the hiding circle shrinks from far outside the frame (2.5) to its resting size (0.4).
  useEffect(() => {
    if (revealed.current || !active) return
    const from = { ...live.current }
    const seconds = matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 1.6
    const reveal = animate(0, 1, {
      duration: seconds, ease: expoOut,
      onUpdate: (t) => { live.current.circleRadius = from.circleRadius + (0.4 - from.circleRadius) * t; live.current.circleFade = from.circleFade + (0.3 - from.circleFade) * t; draw.current() },
      onComplete: () => { revealed.current = true },
    })
    return () => reveal.stop()
  }, [active])
  useEffect(() => stopMoves, [])

  // The loop: only while active. Time advances by dt * speed, so changing speed never makes the rings jump.
  useEffect(() => {
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
    if (!active || reduced) return
    let raf = 0, before = 0
    const tick = (now: number) => {
      time.current += Math.min(before ? (now - before) / 1000 : 0, 0.1) * live.current.speed
      before = now
      draw.current()
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [active])

  const setDial = (key: keyof Dials) => (value: number) => {
    stopMoves()
    live.current[key] = value
    if (key === 'saturation') frame.current?.style.setProperty('--aurora-flow-saturation', String(value))
    if (!active) draw.current()
  }

  const randomize = useCallback(() => {
    stopMoves()
    const next: Dials = { intersection: between(0.1, 10), blur: between(3, 10), speed: between(0, 5), saturation: between(0, 1) }
    const from = { ...live.current }
    moves.current = [animate(0, 1, {
      duration: 0.6, ease: expoOut,
      onUpdate: (t) => {
        for (const key of ['intersection', 'blur', 'speed', 'saturation'] as const) live.current[key] = from[key] + (next[key] - from[key]) * t
        frame.current?.style.setProperty('--aurora-flow-saturation', String(live.current.saturation))
        draw.current()
      },
    })]
    setDials(next)
  }, [])

  useEffect(() => {
    if (!active || autoplay) return
    const onKey = (e: KeyboardEvent) => { if (e.key.toLowerCase() === 'r' && !e.metaKey && !e.ctrlKey && !e.altKey && !e.repeat) randomize() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [active, autoplay, randomize])

  useAutoplay(autoplay, async ({ wait }) => { await wait(2200); randomize(); await wait(1800) })

  return (
    <div className="aurora-flow-wrap">
      <div className="aurora-flow-stage" data-theme={theme} data-active={active}>
        <div className="aurora-flow-frame" ref={frame}><div className="aurora-flow-canvas" ref={holder} role="img" aria-label="Four overlapping circles drawn in glowing blue light" /></div>
        <div className="aurora-flow-panel">
          <div className="aurora-flow-switch"><ThemeSwitch onTheme={setTheme} /></div>
          <div className="aurora-flow-dials">
            <ElasticSlider label="Intersection" value={dials.intersection} min={0.1} max={10} keyboardStep={0.5} onInput={setDial('intersection')} format={(v) => v.toFixed(1)} />
            <ElasticSlider label="Blur" value={dials.blur} min={3} max={10} keyboardStep={0.5} onInput={setDial('blur')} display="blur" />
            <ElasticSlider label="Speed" value={dials.speed} min={0} max={5} keyboardStep={0.1} onInput={setDial('speed')} format={(v) => v.toFixed(1)} />
            <ElasticSlider label="Saturation" value={dials.saturation} min={0} max={1} keyboardStep={0.1} onInput={setDial('saturation')} display="saturation" />
          </div>
          <button type="button" className="aurora-flow-trigger" onClick={randomize}><span>R</span><span>Randomize</span></button>
        </div>
      </div>
    </div>
  )
}
