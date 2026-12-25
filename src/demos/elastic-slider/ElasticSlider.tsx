/**
 * The slider itself. One box is track, fill, label and value at once: 350 x 50, the fill grows from the
 * left, a 2px bar marks the position. See Demo.tsx for the walkthrough.
 */
import { animate, motion, useReducedMotion, type AnimationPlaybackControls } from 'motion/react'
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from 'react'
import './elastic-slider.css'

export type SliderDisplay = 'roundness' | 'saturation' | 'blur'
export type ElasticSliderProps = {
  label: string
  value: number
  min?: number
  max?: number
  /** 0 or missing = fluid. Anything else = stepped, with a dot per step. */
  step?: number
  keyboardStep?: number
  /** Called with eased values: the number glides to where the handle is (0.4s) instead of jumping. */
  onInput?: (value: number) => void
  format?: (value: number) => string
  /** Show a tiny live preview instead of the number. Double-tap the slider to flip between the two. */
  display?: SliderDisplay
  /** For scripted demos: act as if a finger holds the slider at this fraction (may be below 0 or above 1). */
  puppet?: number | null
}

const expoOut = (t: number) => (t === 1 ? 1 : 1 - Math.pow(2, -10 * t))
const clamp01 = (n: number) => Math.min(1, Math.max(0, n))
const nearest = (n: number, stops: number[]) => stops.reduce((best, s) => (Math.abs(s - n) < Math.abs(best - n) ? s : best))

/** While dragging a stepped slider the handle is pulled towards the closest step, harder the closer it is. */
function magnet(n: number, stops: number[]) {
  const stop = nearest(n, stops)
  const pull = Math.pow(1 - Math.abs(n - stop), 2)
  return n * (1 - pull) + stop * pull
}

/** Overdrag → stretch. Logarithmic, so 100px past the end is +2.4% and 400px is only +4.3%. */
function stretch(raw: number) {
  if (raw < 0) return 1 + 0.05 * Math.log10(1 - 2 * raw)
  if (raw > 1) return 1 + 0.05 * Math.log10(1 + 2 * (raw - 1))
  return 1
}

function stepStops(step: number, min: number, max: number) {
  const range = max - min
  if (step <= 0 || range <= 0) return []
  const stops: number[] = []
  for (let v = 0; v <= range; v += step) stops.push(v / range)
  if (stops[stops.length - 1] < 1) stops.push(1)
  return stops
}

export function ElasticSlider({ label, value, min = 0, max = 1, step = 0, keyboardStep, onInput, format, display, puppet = null }: ElasticSliderProps) {
  const reduced = useReducedMotion()
  const box = useRef<HTMLDivElement>(null)
  const labelEl = useRef<HTMLDivElement>(null)
  const valueEl = useRef<HTMLDivElement>(null)
  const range = max - min
  const toFraction = useCallback((v: number) => (range === 0 ? 0 : (v - min) / range), [min, range])
  const toValue = useCallback((f: number) => clamp01(f) * range + min, [min, range])

  // `raw` is where the pointer is, as a fraction of the width. It is NOT clamped: below 0 or above 1 means overdrag.
  const [ownRaw, setRaw] = useState(() => toFraction(value))
  const [held, setDragging] = useState(false)
  const raw = puppet ?? ownRaw
  const dragging = held || puppet !== null
  const [showPreview, setShowPreview] = useState(true)
  const [edges, setEdges] = useState<{ width: number; labelEnd: number; valueStart: number } | null>(null)
  const pressed = useRef(false)
  const lastTap = useRef(0)
  const emitted = useRef(value)
  const glide = useRef<AnimationPlaybackControls | null>(null)

  const stops = useMemo(() => stepStops(step, min, max), [step, min, max])
  const stepped = stops.length > 0
  const inside = clamp01(raw)
  const snapped = stepped ? nearest(inside, stops) : inside
  // What the fill and the handle show: magnetised while you hold it, snapped once you let go.
  const shown = dragging ? (stepped ? magnet(inside, stops) : inside) : snapped

  const emit = useCallback((next: number, seconds: number) => {
    glide.current?.stop()
    if (!onInput || Math.abs(emitted.current - next) < 1e-4 || reduced) {
      emitted.current = next
      onInput?.(next)
      return
    }
    glide.current = animate(emitted.current, next, { duration: seconds, ease: expoOut, onUpdate: (v) => { emitted.current = v; onInput(v) } })
  }, [onInput, reduced])
  useEffect(() => () => glide.current?.stop(), [])

  // Follow the `value` prop when it changes from outside.
  useLayoutEffect(() => {
    if (pressed.current) return
    setRaw(toFraction(value))
    emitted.current = value
  }, [value, toFraction])
  // When the scripted finger lets go, stay where it left the slider.
  useLayoutEffect(() => { if (puppet !== null) setRaw(stepped ? nearest(clamp01(puppet), stops) : clamp01(puppet)) }, [puppet, stepped, stops])

  // The handle and the step dots fade where they would run through the label or the value.
  useLayoutEffect(() => {
    const measure = () => {
      if (!box.current || !labelEl.current || !valueEl.current) return
      const next = { width: box.current.offsetWidth, labelEnd: labelEl.current.offsetWidth, valueStart: valueEl.current.offsetLeft }
      setEdges((prev) => (prev && prev.width === next.width && prev.labelEnd === next.labelEnd && prev.valueStart === next.valueStart ? prev : next))
    }
    measure()
    const ro = new ResizeObserver(measure)
    for (const el of [box.current, labelEl.current, valueEl.current]) if (el) ro.observe(el)
    return () => ro.disconnect()
  }, [])
  const underText = (fraction: number) => !!edges && (fraction * edges.width < edges.labelEnd || fraction * edges.width > edges.valueStart)
  const handleFaded = !!edges && ((shown * edges.width < edges.labelEnd && snapped !== 0) || (shown * edges.width > edges.valueStart && snapped !== 1))

  const fractionAt = (clientX: number) => {
    const rect = box.current!.getBoundingClientRect()
    return (clientX - rect.left) / rect.width
  }
  const follow = (clientX: number) => {
    const f = fractionAt(clientX)
    setRaw(f)
    emit(toValue(stepped ? magnet(clamp01(f), stops) : f), 0.4)
  }
  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return
    if (display && e.timeStamp - lastTap.current < 300) { setShowPreview((on) => !on); lastTap.current = 0 } else lastTap.current = e.timeStamp
    e.currentTarget.setPointerCapture(e.pointerId)
    pressed.current = true
    setDragging(true)
    follow(e.clientX)
  }
  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => { if (pressed.current) follow(e.clientX) }
  const release = () => {
    if (!pressed.current) return
    pressed.current = false
    setDragging(false)
    setRaw(snapped) // back inside 0..1: this is what lets the stretched box spring back
    emit(toValue(snapped), 0.4)
  }

  const keyStep = keyboardStep && keyboardStep > 0 ? keyboardStep / range : stepped && stops.length >= 2 ? stops[1] - stops[0] : 0.01
  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.ctrlKey || e.altKey) return
    if (e.key === 'Escape') { e.preventDefault(); e.currentTarget.blur(); return }
    let next: number
    if (e.key === 'ArrowRight' || e.key === 'ArrowUp') next = e.metaKey ? 1 : clamp01(snapped + keyStep)
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') next = e.metaKey ? 0 : clamp01(snapped - keyStep)
    else if (e.key === 'Home') next = 0
    else if (e.key === 'End') next = 1
    else return
    e.preventDefault()
    if (stepped) next = nearest(next, stops)
    setRaw(next)
    emit(toValue(next), 0.6)
  }

  const shownValue = toValue(snapped)
  const text = format ? format(shownValue) : shownValue.toFixed(0)
  const overdragged = raw < 0 || raw > 1
  const quick = reduced ? { duration: 0 } : { duration: dragging ? 0.3 : 0.6, ease: expoOut }

  return (
    <motion.div
      ref={box}
      className="elastic-slider"
      role="slider"
      tabIndex={0}
      aria-label={label}
      aria-valuemin={min}
      aria-valuemax={max}
      aria-valuenow={shownValue}
      aria-valuetext={text}
      data-mode={stepped ? 'stepped' : 'fluid'}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={release}
      onPointerCancel={release}
      onLostPointerCapture={release}
      onKeyDown={onKeyDown}
      initial={false}
      // Stretch away from the far end: pulling past the right edge pins the left edge, and the other way round.
      style={{ transformOrigin: shown > 0.5 ? 'left center' : 'right center' }}
      animate={{ scaleX: reduced ? 1 : stretch(raw), scaleY: overdragged && !reduced ? 1 - 0.015 * stretch(raw) : 1 }}
      transition={reduced ? { duration: 0 } : dragging ? { duration: 0.5, ease: expoOut } : { type: 'spring', duration: 0.7, bounce: 0.55 }}
    >
      {/* The fill runs 3% ahead of the handle so the bar always sits inside it. */}
      <motion.div className="elastic-slider-fill" initial={false} animate={{ width: shown > 0.03 ? `${100 * clamp01(shown + 0.03)}%` : '0%' }} transition={quick} />
      <motion.div className="elastic-slider-handle" initial={false} animate={{ x: `${100 * Math.min(0.97, Math.max(0.03, shown))}%`, opacity: handleFaded ? 0.15 : 1 }} transition={{ x: quick, opacity: { duration: 0.1 } }} />
      {stepped && edges && (
        <div className="elastic-slider-steps">
          {stops.map((s) => <div key={s} className="elastic-slider-step" data-hidden={s === snapped || underText(s)} style={{ left: `${100 * s}%` }} />)}
        </div>
      )}
      <div className="elastic-slider-text">
        <div className="elastic-slider-label" ref={labelEl}>{label}</div>
        <div className="elastic-slider-value" ref={valueEl}>{display && showPreview ? PREVIEWS[display](shownValue) : text}</div>
      </div>
    </motion.div>
  )
}

const PREVIEWS: Record<SliderDisplay, (value: number) => ReactNode> = {
  // a corner whose radius follows the value (0 to 50)
  roundness: (value) => {
    const r = 1 + 12 * Math.min(value / 50, 1)
    return <svg className="elastic-slider-roundness" viewBox="0 0 13 13" fill="none" aria-hidden="true"><path d={`M 1 13 L 1 ${r} Q 1 1 ${r} 1 L 13 1`} stroke="currentColor" strokeWidth="2" /></svg>
  },
  saturation: (value) => <div className="elastic-slider-saturation" style={{ filter: `saturate(${value})` }} aria-hidden="true" />,
  blur: (value) => <div className="elastic-slider-blur" style={{ filter: `blur(${0.4 * value}px)` }} aria-hidden="true">A</div>,
}
