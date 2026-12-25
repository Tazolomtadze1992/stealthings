/**
 * Emotion wheel, after Lorenzo Dossi (the wheel block on the ElevenLabs v4 page).
 * A curved list of words you drag and throw. The word that lands in the [ brackets ] is spoken, and a
 * liquid orb beside it turns with the wheel.
 *
 * HOW IT WORKS
 * 1. The words sit on a real circle (radius = 95% of the stage height, 608px here) but only 3.5 word
 *    pitches either side of the middle are shown, so it reads as a gently curved list. On a phone the same
 *    formula is set to "straight" and it becomes a three-word list under the orb.
 * 2. Dragging is 1:1 along the arc (pixels / radius = angle), with a magnet: the closer to a word, the
 *    harder it is pulled in. The wheel chases that magnet target with a 0.4s expo-out.
 * 3. A throw uses the last 100ms of the drag. It lands on a word, at least one word on, further for faster
 *    throws, in 0.35 to 2.4s with a quint-out.
 * 4. While you hold it the list grows 2.5%. At speed it stretches along the drag direction (up to 5.4%) and
 *    squeezes sideways, around a point opposite your finger, so it feels like pulling jelly.
 * 5. The brackets open by 0.6em and fade while the wheel moves and clasp the word when it settles. The
 *    other words dim from 65% to 40% with speed.
 * 6. The orb ticks on every word that passes (2% shrink, 4px nudge, 260ms), leans and flattens with speed,
 *    and swells up to 4.5% with the voice. See orb.ts.
 *
 * REDUCED MOTION: the wheel jumps to its word, nothing stretches, the orb is a still picture.
 *
 * DIFFERS FROM HIS: there is no audio. A voice level is simulated from made-up word timings and drives
 * the orb, the wobble of the arc and the word-by-word colouring of the line. The line beside the word comes
 * from his full-page version (the block shows none). His headline, text column and play gate are left out,
 * so are sideways bending and swapping sides from the full page. My own words, colours and orb picture.
 * Inter Tight 400 instead of his typeface at 300.
 */
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent as ReactPointerEvent } from 'react'
import type { DemoProps } from '../../shell/registry'
import { useAutoplay } from '../../shell/useAutoplay'
import { createOrb, type Orb } from './orb'
import { SNAP, clamp, dimming, falloff, fling, holdStill, jellyMatrix, magnet, place, releaseSpeed, selectedIndex, smooth, snap, stretch, wordAngle, type Sample, type Transition } from './wheel'

type Feeling = { label: string; color: string; line: string; pace: number }
const FEELINGS: Feeling[] = [
  { label: 'Thrilled', color: '#DC5F45', line: 'There you are!', pace: 0.85 },
  { label: 'Cheeky', color: '#E08F6D', line: 'There you are!', pace: 0.95 },
  { label: 'Calm', color: '#24493A', line: 'There you are.', pace: 1.35 },
  { label: 'Stunned', color: '#D96A4A', line: 'There you are?', pace: 1.15 },
  { label: 'Nervous', color: '#7A5430', line: 'Th- there you are?', pace: 1.2 },
  { label: 'Annoyed', color: '#1F4F3A', line: 'There you are.', pace: 0.9 },
  { label: 'Afraid', color: '#17392F', line: 'There you are?', pace: 1.05 },
  { label: 'Sleepy', color: '#E6A283', line: 'There you are...', pace: 1.5 },
]
/** Made-up timings for the spoken line: each word gets a start and an end, in seconds. */
const SPOKEN = FEELINGS.map(({ line, pace }) => {
  let t = 0.22
  const words = line.split(' ').map((text) => {
    const start = t, end = start + pace * (0.1 + 0.045 * text.length)
    t = end + pace * (text.endsWith('-') ? 0.22 : 0.1)
    return { text, start, end }
  })
  return { words, duration: words[words.length - 1].end + 0.2 }
})

const FONT_SIZE = 26
const GREY = [155, 155, 155], INK = [23, 23, 23]
const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16))
const mix = (a: number[], b: number[], t: number) => `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * t)).join(' ')})`
/** Ease towards a target with a time constant in ms: the same step whatever the frame rate. */
const toward = (ms: number, dt: number) => 1 - Math.exp(-dt / ms)

/** Every size in the block follows from the stage's width and height. */
function layoutFor(width: number, height: number) {
  const compact = width < 1024
  const radius = compact ? 300 : Math.max(420, 0.95 * height)
  const count = FEELINGS.length * Math.max(1, Math.floor(Math.floor((Math.PI * radius) / 49.4) / FEELINGS.length))
  const pitch = (Math.PI * radius) / count
  const orb = compact ? Math.min(0.55 * width, 240) : Math.min(0.5 * height, 0.22 * width, 320)
  const orbTop = compact ? 12 : 0
  const listTop = orbTop + orb + 40
  const wheelX = compact ? width / 2 : width / 2 + orb / 2 + 220
  return {
    compact, radius, count, pitch, orb, orbTop, wheelX, width,
    step: 180 / count,
    wheelY: compact ? listTop + 1.5 * pitch : height / 2,
    reach: (compact ? 1.5 : 3.5) * pitch,
    compactHeight: listTop + 3 * pitch + 16 + 44,
    hit: compact ? { x: wheelX - 130, y: listTop, width: 260, height: 3 * pitch } : { x: wheelX - 80, y: 0, width: 280, height },
  }
}

export default function EmotionWheel({ active = true, autoplay }: DemoProps) {
  const stage = useRef<HTMLDivElement>(null)
  const [size, setSize] = useState({ width: 1200, height: 640 })
  const [grabbing, setGrabbing] = useState(false)
  const layout = useMemo(() => layoutFor(size.width, size.height), [size])
  const { compact, count } = layout

  useLayoutEffect(() => {
    const read = () => {
      const { width, height } = stage.current!.getBoundingClientRect()
      const zoom = width / stage.current!.offsetWidth || 1 // a zoomed grid tile scales the rect
      if (width > 0 && height > 0) setSize((s) => (Math.abs(s.width - width / zoom) < 0.5 && Math.abs(s.height - height / zoom) < 0.5 ? s : { width: width / zoom, height: height / zoom }))
    }
    read()
    const watcher = new ResizeObserver(read)
    watcher.observe(stage.current!)
    return () => watcher.disconnect()
  }, [])

  // What we draw into
  const measure = useRef<SVGGElement>(null)
  const voiceShift = useRef<SVGGElement>(null)
  const pivot = useRef<SVGGElement>(null)
  const jelly = useRef<SVGGElement>(null)
  const wordEls = useRef<(SVGGElement | null)[]>([])
  const leftBracket = useRef<SVGTextElement>(null)
  const rightBracket = useRef<SVGTextElement>(null)
  const lines = useRef<SVGGElement>(null)
  const orbEl = useRef<HTMLDivElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const orb = useRef<Orb | null>(null)

  const s = useRef({
    layout,
    widths: FEELINGS.map(() => 90), average: 90,
    rotation: 0, previous: 0, speed: 0,
    tween: null as null | { from: number; to: number; start: number; transition: Transition; done?: () => void },
    drag: null as null | { id: number; raw: number; startX: number; startY: number; lastY: number; samples: Sample[]; moved: boolean; anchored: boolean; pressed: number | null },
    direction: null as null | { x: number; y: number },
    // Placement of the list: shift keeps the selected word at the origin, anchor is the point the jelly holds still.
    place: [0, 0, 0], placeTween: null as null | { from: number[]; to: number[]; start: number; transition: Transition },
    matrix: [1, 0, 0, 1],
    stretch: { x: 0, y: 0, xy: 0 }, grow: 0, dim: 0.65,
    bracket: null as null | { left: number; right: number; open: number },
    lineDim: 1,
    playing: null as null | { feeling: number; time: number }, lastSpoken: -1,
    voice: 0,
    color: rgb(FEELINGS[0].color), tint: [] as { color: number[]; glow: number }[],
    selected: 0, tick: { age: 1e4, direction: 1, last: -1e4 },
    reduced: false,
  })

  /** Draw one frame. `dt` is the time since the last one in ms (0 = just redraw). */
  const frame = useCallback((dt: number, now: number) => {
    const m = s.current, L = m.layout
    const reduced = m.reduced

    // The wheel's own animation (snaps, throws, taps).
    if (m.tween) {
      const p = Math.min(1, (now - m.tween.start) / (m.tween.transition.duration * 1000))
      m.rotation = m.tween.from + (m.tween.to - m.tween.from) * m.tween.transition.ease(p)
      if (p >= 1) { const done = m.tween.done; m.tween = null; done?.() }
    }
    if (m.placeTween) {
      const p = Math.min(1, (now - m.placeTween.start) / (m.placeTween.transition.duration * 1000)), e = m.placeTween.transition.ease(p)
      m.place = m.placeTween.from.map((v, i) => v + (m.placeTween!.to[i] - v) * e)
      if (p >= 1) m.placeTween = null
    }
    if (dt > 0) m.speed = (m.rotation - m.previous) / (dt / 1000)
    m.previous = m.rotation
    const browsing = !!m.drag || !!m.tween

    // The simulated voice.
    let level = 0
    if (m.playing) {
      m.playing.time += dt / 1000
      const spoken = SPOKEN[m.playing.feeling], t = m.playing.time
      const word = spoken.words.find((w) => t >= w.start && t < w.end)
      if (word) level = Math.sin((Math.PI * (t - word.start)) / (word.end - word.start)) ** 0.5 * (0.8 + 0.2 * Math.sin(47 * t))
      if (t >= spoken.duration) { m.lastSpoken = m.playing.feeling; m.playing = null }
    }
    m.voice += (level * 0.8 - m.voice) * toward(level * 0.8 > m.voice ? 65 : 180, dt)
    if (reduced || (level === 0 && m.voice < 0.002)) m.voice = 0

    // Everything that eases behind the wheel.
    m.grow += ((m.drag && !reduced ? -0.025 : 0) - m.grow) * toward(m.drag ? 120 : 280, dt)
    const dim = dimming(m.speed)
    m.dim += (dim - m.dim) * toward(dim < m.dim ? 80 : 220, dt)
    const pull = m.direction && !reduced ? stretch(m.direction.x, m.direction.y, m.speed, L.compact ? 0.12 : 0.3) : { x: 0, y: 0, xy: 0 }
    const k = toward(pull.x + pull.y > m.stretch.x + m.stretch.y ? 90 : 240, dt)
    for (const axis of ['x', 'y', 'xy'] as const) { const v = m.stretch[axis] + (pull[axis] - m.stretch[axis]) * k; m.stretch[axis] = Math.abs(v) < 1e-5 ? 0 : v }
    m.lineDim += ((browsing ? 0.4 : 1) - m.lineDim) * toward(browsing ? 50 : 80, dt)

    // The arc straightens a touch (4%) and shifts 5px with the voice.
    const straightness = L.compact ? 1 : reduced ? 0 : 0.04 * m.voice
    const bend = Math.min(1, Math.abs(1 - straightness))
    m.matrix = jellyMatrix(m.stretch.x * bend, m.stretch.y * bend, m.stretch.xy * bend)
    const scale = 1 - m.grow, [a, b, c, d] = m.matrix
    const reachOut = L.radius + m.average / 2
    const hold = holdStill(m.matrix, m.place[1], m.place[2])
    const pivotX = m.place[0] + hold.x + (1 - scale) * a * reachOut, pivotY = -scale * b * reachOut
    pivot.current!.setAttribute('transform', `translate(${pivotX} ${pivotY})`)
    jelly.current!.setAttribute('transform', `matrix(${a * scale} ${b * scale} ${c * scale} ${d * scale} 0 0)`)
    voiceShift.current!.setAttribute('transform', `translate(${L.compact || reduced ? 0 : 5.2 * m.voice} 0)`)

    // The words.
    const selected = selectedIndex(m.rotation, L.count)
    const feeling = selected % FEELINGS.length
    const target = rgb(FEELINGS[feeling].color)
    m.color = m.color.map((v, i) => v + (target[i] - v) * (reduced ? 1 : toward(60, dt)))
    const alignment = L.compact ? 0.5 : 0
    for (let i = 0; i < L.count; i++) {
      const el = wordEls.current[i]
      if (!el) continue
      const angle = wordAngle(m.rotation, i, L.count)
      const width = m.widths[i % FEELINGS.length], size = falloff(angle, L.radius, 0.05)
      const at = place(angle, L.radius, straightness, (m.average - width * size) * alignment)
      const opacity = clamp((L.reach - Math.abs(place(angle, L.radius, straightness).y)) / 28, 0, 1) * (i === selected ? 1 : m.dim)
      el.setAttribute('transform', `translate(${at.x} ${at.y}) rotate(${at.tilt}) scale(${size})`)
      el.style.opacity = `${opacity}`
      el.style.visibility = opacity > 0 ? 'visible' : 'hidden'
      // The selected word takes the feeling's colour at once and lets go of it over 0.85s.
      const tint = (m.tint[i] ??= { color: [0, 0, 0], glow: 0 })
      if (i === selected) { tint.color = m.color; tint.glow = 1 } else tint.glow = reduced ? 0 : Math.max(0, tint.glow - dt / 850)
      el.style.fill = mix([0, 0, 0], tint.color, tint.glow < 0.5 ? 2 * tint.glow ** 2 : 1 - (-2 * tint.glow + 2) ** 2 / 2)
    }

    // The brackets follow the selected word's two ends, 65ms behind, and open while the wheel moves.
    const angle = wordAngle(m.rotation, selected, L.count)
    const width = m.widths[feeling] * falloff(angle, L.radius, 0.05)
    const from = place(angle, L.radius, straightness, (m.average - width) * alignment)
    const tilt = (from.tilt * Math.PI) / 180
    const wordStart = pivotX + scale * (a * from.x + c * from.y)
    const wordEnd = pivotX + scale * (a * (from.x + width * Math.cos(tilt)) + c * (from.y + width * Math.sin(tilt)))
    const br = (m.bracket ??= { left: wordStart, right: wordEnd, open: browsing ? 1 : 0 })
    const follow = reduced ? 1 : toward(65, dt)
    br.left += (wordStart - br.left) * follow
    br.right += (wordEnd - br.right) * follow
    br.open += ((browsing ? 1 : 0) - br.open) * (reduced ? 1 : toward(browsing ? 65 : 100, dt))
    const gap = Math.max(6, 0.25 * FONT_SIZE) + br.open * FONT_SIZE * 0.6
    const ink = mix(m.color, m.color, 0)
    for (const [el, x] of [[leftBracket.current!, br.left - gap], [rightBracket.current!, br.right + gap]] as const) {
      el.setAttribute('x', `${x}`)
      el.setAttribute('opacity', `${0.85 - 0.45 * br.open}`)
      el.style.fill = ink
    }

    // The spoken line: grey before a word is said, the feeling's colour as it is said, ink afterwards.
    const away = Math.abs(m.rotation / L.step - Math.round(m.rotation / L.step))
    const lineEls = lines.current!.children
    for (let f = 0; f < lineEls.length; f++) {
      const el = lineEls[f] as SVGTextElement
      const on = f === feeling
      el.style.display = on ? '' : 'none'
      if (!on) continue
      const lineWidth = Number(el.dataset.width) || 0
      el.setAttribute('transform', L.compact ? `translate(${-lineWidth / 2} ${1.5 * L.pitch + 34})` : `translate(${br.right + gap + 26} 0)`)
      el.setAttribute('opacity', `${(1 - smooth((away - 0.08) / 0.82)) * m.lineDim}`)
      const spoken = SPOKEN[f], time = m.playing?.feeling === f ? m.playing.time : null
      for (let w = 0; w < el.children.length; w++) {
        const word = spoken.words[w], span = el.children[w] as SVGTSpanElement
        let fill = m.lastSpoken === f ? mix(INK, INK, 0) : mix(GREY, GREY, 0)
        if (time !== null) {
          const length = word.end - word.start, since = time - word.start
          const rise = Math.min(0.08, 0.2 * length), hold = Math.max(rise, 0.3 * length)
          const tail = w === spoken.words.length - 1 ? Math.min(0.24, spoken.duration - word.end) : 0
          fill = since < 0 ? mix(GREY, GREY, 0) : since < rise ? mix(GREY, m.color, smooth(since / rise)) : since <= hold ? mix(m.color, m.color, 0) : since < length + tail ? mix(m.color, INK, smooth((since - hold) / (length + tail - hold))) : mix(INK, INK, 0)
        }
        span.style.fill = fill
      }
    }

    // The orb: a tick for every word that passes, a swell with the voice.
    if (selected !== m.selected) {
      if (now - m.tick.last >= 120 && !reduced) m.tick = { age: 0, direction: Math.sign(m.speed) || 1, last: now }
      m.selected = selected
    }
    m.tick.age += dt
    const settle = (1 - Math.min(1, m.tick.age / 260)) ** 2
    orbEl.current!.style.transform = `translate(-50%, -50%) translateY(${m.tick.direction * 4 * settle}px) scale(${(1 - 0.02 * settle) * (1 + 0.045 * m.voice)})`
    const v = m.voice / 0.8
    orb.current?.render(reduced ? 0 : dt, { turns: m.rotation / L.step, speed: m.speed / L.step, count: L.count, voice: [0.55 * v, 0.4 * v, 0.15 * v, 0.3 * v] })
  }, [])

  /** Under reduced motion (or when the tile is not hovered) nothing loops, so state changes redraw by hand. */
  const redraw = useCallback(() => {
    if (pivot.current) frame(0, performance.now())
  }, [frame])

  // Sizes changed: keep the same feeling selected, put the list back in place.
  useLayoutEffect(() => {
    const m = s.current
    const feeling = selectedIndex(m.rotation, m.layout.count) % FEELINGS.length
    m.layout = layout
    m.reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
    const read = () => {
      if (!measure.current) return
      m.widths = Array.from(measure.current.querySelectorAll('text'), (t) => t.getComputedTextLength())
      m.average = m.widths.reduce((a, b) => a + b, 0) / m.widths.length
      for (const line of Array.from(lines.current!.children) as SVGTextElement[]) {
        line.style.display = '' // hidden text measures as 0
        line.dataset.width = `${line.getComputedTextLength()}`
      }
      m.tween = m.placeTween = m.drag = null
      m.rotation = m.previous = -feeling * layout.step
      m.place = [-(layout.radius + m.average / 2), 0, 0]
      m.bracket = null
      m.selected = selectedIndex(m.rotation, layout.count)
      redraw()
    }
    read()
    let alive = true
    document.fonts.ready.then(() => alive && read())
    return () => { alive = false }
  }, [layout, redraw])

  // The orb lives as long as the component; the loop only while the demo is active.
  useEffect(() => {
    orb.current = createOrb(canvas.current!)
    return () => { orb.current?.dispose(); orb.current = null }
  }, [])
  useEffect(() => {
    orb.current?.resize(layout.orb)
    if (!active || s.current.reduced) orb.current?.showNow()
    redraw()
  }, [layout.orb, active, redraw])
  useEffect(() => {
    if (!active || s.current.reduced) return
    let id = 0, last = performance.now()
    const loop = (now: number) => { frame(Math.min(now - last, 50), now); last = now; id = requestAnimationFrame(loop) }
    id = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(id)
  }, [active, frame])

  /* ------------------------------------------------------------ interaction */

  // A touch that starts on the words turns the wheel; anywhere else it scrolls the page as usual.
  // (touch-action on elements inside an SVG is not honoured everywhere, so this says it again in script.)
  useEffect(() => {
    const el = stage.current!
    const keep = (e: TouchEvent) => { if (s.current.drag && (e.target as Element).closest?.('.touch-none')) e.preventDefault() }
    el.addEventListener('touchmove', keep, { passive: false })
    return () => el.removeEventListener('touchmove', keep)
  }, [])

  const speak = useCallback((rotation: number) => {
    const m = s.current
    const feeling = selectedIndex(rotation, m.layout.count) % FEELINGS.length
    if (m.reduced) m.lastSpoken = feeling
    else m.playing = { feeling, time: 0 }
  }, [])

  /** Put the list back where it rests (it is shifted and anchored elsewhere while being pulled). */
  const settle = useCallback((transition: Transition = SNAP) => {
    const m = s.current
    const to = [-(m.layout.radius + m.average / 2), 0, 0]
    if (m.reduced) { m.place = to; m.placeTween = null } else m.placeTween = { from: m.place, to, start: performance.now(), transition }
  }, [])

  const turnTo = useCallback((to: number, transition: Transition, done?: () => void) => {
    const m = s.current
    if (m.reduced) { m.rotation = to; m.tween = null; done?.(); redraw(); return }
    m.tween = { from: m.rotation, to, start: performance.now(), transition, done }
  }, [redraw])

  const select = useCallback((index: number) => {
    const m = s.current
    if (m.drag) return
    m.playing = null
    m.direction = null
    const to = m.rotation - wordAngle(m.rotation, index, m.layout.count)
    settle()
    if (Math.abs(to - m.rotation) < 1e-3) { m.tween = null; speak(to); redraw() } else turnTo(to, { ...SNAP, duration: 0.55 }, () => speak(to))
  }, [settle, turnTo, speak, redraw])

  const nudge = useCallback((steps: number) => {
    const m = s.current
    if (m.drag) return
    m.playing = null
    const to = snap(m.tween ? m.tween.to : m.rotation, m.layout.step) + steps * m.layout.step
    settle({ ...SNAP, duration: 0.6 })
    turnTo(to, { ...SNAP, duration: 0.6 }, () => speak(to))
  }, [settle, turnTo, speak])

  const onPointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    const m = s.current
    if (!e.isPrimary || e.button !== 0 || m.drag) return
    const word = (e.target as Element).closest('[data-index]')
    m.tween = m.placeTween = null
    m.playing = null
    m.direction = null
    m.drag = { id: e.pointerId, raw: m.rotation, startX: e.clientX, startY: e.clientY, lastY: e.clientY, samples: [{ time: e.timeStamp, angle: m.rotation }], moved: false, anchored: false, pressed: word ? Number(word.getAttribute('data-index')) : null }
    e.currentTarget.setPointerCapture(e.pointerId)
    setGrabbing(true)
    redraw()
  }

  const onPointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    const m = s.current, drag = m.drag
    if (!drag || drag.id !== e.pointerId) return
    const zoom = stage.current!.getBoundingClientRect().width / stage.current!.offsetWidth || 1
    let turned = false
    for (const event of [...(e.nativeEvent.getCoalescedEvents?.() ?? []), e.nativeEvent]) {
      // Pixels along the arc become degrees: the word under the finger stays under the finger.
      const degrees = ((event.clientY - drag.lastY) / zoom / Math.max(1, m.layout.radius)) * (180 / Math.PI)
      drag.lastY = event.clientY
      drag.raw += degrees
      turned ||= degrees !== 0
      drag.samples.push({ time: event.timeStamp, angle: drag.raw })
      while (drag.samples.length > 2 && drag.samples[1].time < event.timeStamp - 200) drag.samples.shift()
    }
    const dx = e.clientX - drag.startX, dy = e.clientY - drag.startY, distance = Math.hypot(dx, dy)
    if (distance > 5) drag.moved = true
    if (distance >= 2) {
      m.direction = { x: dx, y: dy }
      if (!drag.anchored) {
        // Anchor the jelly one radius away, opposite the pull, without letting the list jump.
        drag.anchored = true
        const x = (-m.layout.radius * dx) / distance, y = (-m.layout.radius * dy) / distance
        m.place = [m.place[0] + holdStill(m.matrix, m.place[1], m.place[2]).x - holdStill(m.matrix, x, y).x, x, y]
      }
    }
    if (turned) turnTo(magnet(drag.raw, m.layout.step), SNAP)
  }

  const onPointerUp = (e: ReactPointerEvent<HTMLDivElement>, released = true) => {
    const m = s.current, drag = m.drag
    if (!drag || drag.id !== e.pointerId) return
    m.drag = null
    setGrabbing(false)
    if (e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId)
    if (!released) m.direction = null
    if (released && drag.pressed !== null && !drag.moved) return select(drag.pressed)
    const speed = released && !m.reduced ? releaseSpeed(drag.samples, e.timeStamp) : 0
    if (speed !== 0) {
      const { target, transition } = fling(m.rotation, speed, m.layout.step)
      settle(transition)
      turnTo(target, transition, () => released && speak(target))
      return
    }
    const to = snap(drag.raw, m.layout.step)
    settle()
    turnTo(to, SNAP, () => released && speak(to))
  }

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.altKey || e.ctrlKey || e.metaKey) return
    const m = s.current
    const steps = { ArrowRight: 1, ArrowUp: 1, ArrowDown: -1, ArrowLeft: -1 }[e.key]
    if (steps) {
      e.preventDefault()
      nudge(steps * (e.shiftKey ? 3 : 1))
    } else if (e.key === 'Home' || e.key === 'Escape') {
      e.preventDefault()
      m.tween = null
      m.playing = null
      m.direction = null
      m.rotation = e.key === 'Home' ? 0 : snap(m.rotation, m.layout.step)
      settle()
      redraw()
    }
  }

  useAutoplay(autoplay, async ({ wait }) => {
    nudge(2)
    await wait(2300)
    nudge(-1)
    await wait(2100)
  })

  const words = useMemo(() => Array.from({ length: count }, (_, i) => FEELINGS[i % FEELINGS.length].label), [count])
  const stageStyle = compact ? { height: layout.compactHeight } : undefined
  return (
    <div ref={stage} className={`relative w-full touch-pan-y overflow-hidden text-black ${compact ? '' : 'h-[min(40rem,80dvh)]'}`} style={stageStyle}>
      <div
        tabIndex={0}
        aria-label="Feelings wheel. Use the arrow keys to turn it."
        className="absolute inset-0 select-none outline-none focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-black/50"
        style={{ cursor: grabbing ? 'grabbing' : 'grab' }}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={(e) => onPointerUp(e, false)}
        onKeyDown={onKeyDown}
      >
        <div className="pointer-events-none absolute" style={compact ? { left: 0, right: 0, top: layout.orbTop, height: layout.orb } : { left: size.width / 2 - layout.orb / 2, width: layout.orb, top: 0, bottom: 0 }}>
          <div ref={orbEl} aria-hidden="true" className="absolute left-1/2 top-1/2 aspect-square overflow-hidden rounded-full bg-[#e9603f]" style={{ width: layout.orb, transform: 'translate(-50%, -50%)' }}>
            <canvas ref={canvas} className="absolute inset-0 h-full w-full" />
          </div>
        </div>

        <svg role="group" aria-label={`Feelings: ${FEELINGS.map((f) => f.label).join(', ')}`} className="absolute inset-0 h-full w-full font-display" fontSize={FONT_SIZE} fontWeight={400} letterSpacing="0.25">
          {/* Vertical drags inside this strip turn the wheel instead of scrolling the page. */}
          <rect {...layout.hit} fill="transparent" pointerEvents="all" aria-hidden="true" className="touch-none" />
          <g ref={measure} visibility="hidden" aria-hidden="true" pointerEvents="none">
            {FEELINGS.map((f) => <text key={f.label}>{f.label}</text>)}
          </g>
          <g transform={`translate(${layout.wheelX} ${layout.wheelY})`} className="touch-none">
            <g ref={voiceShift}>
              <g ref={pivot}>
                <g ref={jelly}>
                  {words.map((label, i) => (
                    <g key={i} ref={(el) => { wordEls.current[i] = el }}>
                      {compact && <rect x={-12} y={-24} width={140} height={48} fill="transparent" data-index={i} pointerEvents="all" aria-hidden="true" />}
                      <text
                        role="button"
                        tabIndex={0}
                        aria-label={`Select ${label}`}
                        data-index={i}
                        pointerEvents="all"
                        dominantBaseline="central"
                        className="outline-none focus-visible:outline-1 focus-visible:outline-offset-4 focus-visible:outline-gray-400"
                        style={{ cursor: grabbing ? 'grabbing' : 'pointer' }}
                        onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); select(i) } }}
                      >
                        {label}
                      </text>
                    </g>
                  ))}
                </g>
              </g>
              <g aria-hidden="true" pointerEvents="none">
                <text ref={leftBracket} y="0" textAnchor="end" dominantBaseline="central">[</text>
                <text ref={rightBracket} y="0" dominantBaseline="central">]</text>
              </g>
              <g ref={lines} aria-hidden="true" pointerEvents="none">
                {SPOKEN.map((spoken, f) => (
                  <text key={f} dominantBaseline="central" style={{ display: 'none' }}>
                    {spoken.words.map((w, i) => <tspan key={i}>{w.text}{i < spoken.words.length - 1 ? ' ' : ''}</tspan>)}
                  </text>
                ))}
              </g>
            </g>
          </g>
        </svg>
      </div>
    </div>
  )
}
