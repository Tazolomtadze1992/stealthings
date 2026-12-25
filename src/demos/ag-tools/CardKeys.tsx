import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { ToolCard, type CardProps } from './ToolCard'
import './card-keys.css'

/**
 * A card in the middle of a tilted ring of 130 small squares, drawn on two canvases: one behind the card, one in front.
 * While it plays the ring turns slowly, sixteen squares slide onto one line round the ring and turn into the characters
 * of a key (35ms apart), then thin lines join them up one after another (45ms each). The card springs up 8px, the rings
 * on it turn 45 degrees, and the name gives way to a short key that comes out of shaded blocks. Every 2.5s the key
 * scrambles into a new one. Leaving runs the same clock backwards, 1.6 times as fast, lines first, so it can be caught
 * half way. Reduced motion: the ring stands still and the finished loop shows at once.
 */
const COUNT = 130, RADIUS = 235, TILT = (18 * Math.PI) / 180, LEAN = (-22 * Math.PI) / 180, ROUND_IN = 26000, MIDDLE = 164
const DOT = [0.9, 2.4], TYPE = [7, 13], MORPH = 320, AS_DOT = [1200, 5000], AS_SIGN = [900, 2200]
const HEX = '0123456789ABCDEF', GLYPHS = ':-=+*#%@░▒▓', BLOCKS = '░▒▓'
const CODE = 16, EACH = 35, LINE = 45, SLOW = 0.35, SPACE = 7
const REKEY = 2500, REKEY_EACH = 30, REKEY_FOR = 260, SCRAMBLE = 520
const SPELLED = (CODE - 1) * EACH + MORPH, END = SPELLED + CODE * LINE
const SPRING = 'cubic-bezier(0.34, 1.4, 0.64, 1)'

const between = ([a, b]: number[]) => a + Math.random() * (b - a)
const mix = ([a, b]: number[], t: number) => a + (b - a) * t
const pick = (from: string) => from[Math.floor(Math.random() * from.length)]
const clamp = (t: number) => Math.max(0, Math.min(1, t))
const shortKey = () => Array.from({ length: 9 }, (_, i) => (i === 4 ? '…' : pick(HEX))).join('')

type Place = { x: number; y: number; depth: number }
type Dot = { at: number[]; radius: number; morphs: boolean; state: number; until: number; sign: string; code?: { i: number; sign: string; next: string; to: number[] } }

class Ring {
  dots: Dot[]
  angle = 0
  speed = 0
  clock = 0 // how far the spelling is, in ms
  spelling = false
  code: Dot[] | null = null
  rekeyAt = 0
  rekeyFrom = 0
  width = 0
  layers: CanvasRenderingContext2D[] = []
  still: boolean
  onRekey: () => void
  constructor(still: boolean, onRekey: () => void) {
    this.still = still
    this.onRekey = onRekey
    const now = performance.now()
    this.dots = Array.from({ length: COUNT }, (_, i) => {
      const round = (i / COUNT) * Math.PI * 2 + Math.random() * 0.05, up = (between([-9, 9]) * Math.PI) / 180
      return { at: [Math.cos(round) * Math.cos(up), Math.sin(up), Math.sin(round) * Math.cos(up)], radius: RADIUS * between([0.92, 1.08]), morphs: Math.random() < 0.5, state: 0, until: now + between(AS_DOT) * Math.random() * 2, sign: this.sign() }
    })
  }
  sign() { return pick(Math.random() < 0.35 ? GLYPHS : HEX) }

  resize(canvases: HTMLCanvasElement[]) {
    const sharp = Math.max(1, devicePixelRatio || 1)
    this.width = canvases[0].offsetWidth
    this.layers = canvases.map((c) => {
      c.width = Math.round(c.offsetWidth * sharp)
      c.height = Math.round(c.offsetHeight * sharp)
      const layer = c.getContext('2d')!
      layer.setTransform(sharp, 0, 0, sharp, 0, 0)
      return layer
    })
  }
  /** Where a point of the ring is on the card, and how near: -1 at the back, 1 in front. */
  place([x, y, z]: number[], radius: number): Place {
    const cos = Math.cos(this.angle), sin = Math.sin(this.angle)
    const x1 = x * cos + z * sin, z1 = z * cos - x * sin
    const x2 = x1 * Math.cos(TILT) - y * Math.sin(TILT), y2 = x1 * Math.sin(TILT) + y * Math.cos(TILT)
    return { x: this.width / 2 + x2 * radius, y: MIDDLE + (y2 * Math.cos(LEAN) - z1 * Math.sin(LEAN)) * radius, depth: y2 * Math.sin(LEAN) + z1 * Math.cos(LEAN) }
  }
  /** Sixteen squares, evenly spaced round the ring. The first is the lowest one, right under the card. */
  choose() {
    const lon = (d: Dot) => Math.atan2(d.at[2], d.at[0]), off = (a: number) => Math.abs(Math.atan2(Math.sin(a), Math.cos(a)))
    let low = this.dots[0], lowest = -Infinity
    for (const d of this.dots) { const p = this.place(d.at, d.radius); if (p.depth > 0 && p.y > lowest) { low = d; lowest = p.y } }
    const free = new Set(this.dots), first = lon(low)
    this.dots.forEach((d) => { delete d.code })
    this.code = Array.from({ length: CODE }, (_, i) => {
      const goal = first + (Math.PI * 2 * i) / CODE
      const dot = [...free].reduce((a, b) => (off(lon(b) - goal) < off(lon(a) - goal) ? b : a))
      free.delete(dot)
      dot.code = { i, sign: pick(HEX), next: '', to: [Math.cos(goal), 0, Math.sin(goal)] }
      return dot
    })
  }
  start() {
    this.spelling = true
    if (!this.clock) this.choose()
    if (this.still) this.clock = END
  }
  stop() {
    this.spelling = false
    this.rekeyAt = this.rekeyFrom = 0
    if (this.still) this.clock = 0
  }
  /** One frame. Returns false once nothing is left to move. */
  step(now: number, passed: number) {
    this.speed += ((this.spelling ? SLOW : 0) - this.speed) * Math.min(1, passed / (this.spelling ? 150 : 400))
    this.angle += (passed / ROUND_IN) * Math.PI * 2 * this.speed
    if (this.code) this.clock = Math.max(0, Math.min(END, this.clock + (this.spelling ? passed : passed * -1.6)))
    if (this.spelling && this.clock >= END) {
      this.rekeyAt ||= now + REKEY
      if (now >= this.rekeyAt) {
        this.code!.forEach((d) => { d.code!.next = pick(HEX) })
        this.rekeyFrom = now
        this.rekeyAt = now + (CODE - 1) * REKEY_EACH + REKEY_FOR + REKEY
        this.onRekey()
      }
    }
    this.draw(now)
    return this.spelling || !!this.code || this.speed > 0.002
  }
  /** Half of the squares turn into a sign now and then: 0 a square, 1 a sign. */
  morph(d: Dot, now: number) {
    if (this.still || !d.morphs) return 0
    if (now >= d.until) {
      d.state = (d.state + 1) % 4 // square, growing, sign, shrinking
      d.until = now + [between(AS_DOT), MORPH, between(AS_SIGN), MORPH][d.state]
      if (d.state === 1) d.sign = this.sign()
    }
    const t = clamp(1 - (d.until - now) / MORPH)
    return [0, t, 1, 1 - t][d.state]
  }
  signOf({ i, sign, next }: NonNullable<Dot['code']>, now: number) {
    const since = now - this.rekeyFrom - i * REKEY_EACH
    return !this.rekeyFrom || since < 0 ? sign : since < REKEY_FOR ? pick(BLOCKS) : next
  }
  draw(now: number) {
    if (!this.layers.length || !this.width) return
    const [back, front] = this.layers, quiet = this.code ? 1 - 0.5 * clamp(this.clock / 300) : 1
    const ink = (a: number) => `rgba(38, 38, 43, ${a})`, places: Place[] = []
    this.layers.forEach((l) => { l.clearRect(0, 0, this.width, 400); l.textAlign = 'center'; l.textBaseline = 'middle' })
    for (const d of this.dots) {
      const s = d.code ? clamp((this.clock - d.code.i * EACH) / MORPH) : 0
      const p = this.place(s ? d.at.map((v, i) => v + (d.code!.to[i] - v) * s) : d.at, d.radius + (RADIUS - d.radius) * s)
      const near = (p.depth + 1) / 2, layer = p.depth > 0 ? front : back, t = Math.max(this.morph(d, now), s)
      if (d.code) places[d.code.i] = p
      if (t < 1) {
        const side = mix(DOT, near) * 1.8 * (1 - t)
        layer.fillStyle = ink(s ? 0.2 + 0.55 * s : 0.2 * quiet)
        layer.fillRect(p.x - side / 2, p.y - side / 2, side, side)
      }
      if (t > 0) {
        layer.font = `500 ${(mix(TYPE, near) * (1 - s) + (8 + 6 * near) * s) * t}px ui-monospace, "SF Mono", Menlo, Consolas, monospace`
        layer.fillStyle = ink(s ? (0.15 + 0.7 * near) * s : 0.2 * quiet)
        layer.fillText(s ? this.signOf(d.code!, now) : d.sign, p.x, p.y)
      }
    }
    if (this.rekeyFrom && now - this.rekeyFrom > (CODE - 1) * REKEY_EACH + REKEY_FOR) {
      this.code!.forEach((d) => { d.code!.sign = d.code!.next })
      this.rekeyFrom = 0
    }
    if (this.code && this.clock) places.forEach((a, i) => {
      const b = places[(i + 1) % CODE], done = clamp((this.clock - SPELLED - i * LINE) / LINE), long = Math.hypot(b.x - a.x, b.y - a.y)
      if (!done || long <= SPACE * 2) return
      const ux = (b.x - a.x) / long, uy = (b.y - a.y) / long, depth = (a.depth + b.depth) / 2, reach = SPACE + (long - SPACE * 2) * done
      const layer = depth > 0 ? front : back
      layer.strokeStyle = ink(0.08 + (0.45 * (depth + 1)) / 2)
      layer.lineWidth = 0.5
      layer.beginPath()
      layer.moveTo(a.x + ux * SPACE, a.y + uy * SPACE)
      layer.lineTo(a.x + ux * reach, a.y + uy * reach)
      layer.stroke()
    })
    if (this.code && !this.clock && !this.spelling) this.code = null
  }
}

/** The card's short key: shaded blocks that turn into characters from left to right. A new `code` scrambles again. */
function CardKey({ code, wait, still }: { code: string; wait: number; still: boolean }) {
  const el = useRef<HTMLSpanElement>(null)
  useEffect(() => {
    if (!code) return
    const from = performance.now() + (still ? -SCRAMBLE : wait)
    let frame = 0
    const step = () => {
      const t = clamp((performance.now() - from) / SCRAMBLE)
      el.current!.textContent = [...code].map((c, i) => (c === '…' || t >= 1 || i / code.length < t ? c : pick(BLOCKS))).join('')
      if (t < 1) frame = requestAnimationFrame(step)
    }
    step()
    return () => cancelAnimationFrame(frame)
  }, [code, wait, still])
  return <span ref={el} className="ag-tools-keys-code" />
}

// The lines on the card: 60 equal arcs round one middle, each 6 degrees on from the last, running from an inner ring out.
const ARCS = Array.from({ length: 60 }, (_, i) => {
  const spot = (r: number, deg: number) => `${(148 + r * Math.cos((deg * Math.PI) / 180)).toFixed(1)} ${(148 + r * Math.sin((deg * Math.PI) / 180)).toFixed(1)}`
  return `M${spot(84, i * 6)}A85 85 0 0 1 ${spot(148, i * 6 + 29)}`
}).join('')

function Art({ on }: { on: boolean }) {
  const root = useRef<HTMLSpanElement>(null)
  const [still] = useState(() => matchMedia('(prefers-reduced-motion: reduce)').matches)
  const [code, setCode] = useState({ text: '', wait: 0 })
  const ring = useRef<Ring>(null)
  const frame = useRef(0)

  useEffect(() => {
    const canvases = [...root.current!.querySelectorAll('canvas')]
    const r = ring.current ??= new Ring(still, () => setCode({ text: shortKey(), wait: 0 }))
    const watch = new ResizeObserver(() => { r.resize(canvases); r.draw(performance.now()) })
    watch.observe(root.current!)
    return () => { watch.disconnect(); cancelAnimationFrame(frame.current); frame.current = 0 }
  }, [still])

  // The frame loop runs from the moment it starts playing until everything has come back to rest.
  useEffect(() => {
    if (!on) return
    const r = ring.current!
    const first = setTimeout(() => setCode({ text: shortKey(), wait: 140 }))
    r.start()
    let last = performance.now()
    const step = (now: number) => {
      const passed = Math.max(0, Math.min(now - last, 100))
      last = now
      frame.current = r.step(now, passed) && !still ? requestAnimationFrame(step) : 0
    }
    cancelAnimationFrame(frame.current)
    frame.current = requestAnimationFrame(step)
    return () => {
      clearTimeout(first)
      r.stop()
      if (still) r.draw(performance.now())
    }
  }, [on, still])

  return (
    <span ref={root} className="ag-tools-keys" data-on={on || undefined} style={{ '--spring': SPRING } as CSSProperties}>
      <canvas />
      <span className="ag-tools-keys-card">
        <svg className="ag-tools-keys-rings" width="296" height="296" viewBox="0 0 296 296" fill="none" stroke="#9be0cd"><path d={ARCS} /></svg>
        <svg className="ag-tools-keys-circle" width="143" height="143" viewBox="0 0 143 143" fill="none" stroke="#fff" strokeWidth="0.5" opacity="0.3"><circle cx="71.5" cy="71.5" r="71.25" /></svg>
        <svg className="ag-tools-keys-waves" width="12" height="21" viewBox="0 0 12 21" fill="none" stroke="#fff" strokeWidth="1.7"><path d="M1 6.3a5.8 5.8 0 0 1 0 8.2M3.7 3.5a9.8 9.8 0 0 1 0 13.8M6.5.700a13.7 13.7 0 0 1 0 19.4" /></svg>
        <span className="ag-tools-keys-who"><small>Name</small>Dorian Kestrel</span>
        <CardKey code={on ? code.text : ''} wait={code.wait} still={still} />
      </span>
      <canvas />
    </span>
  )
}

export function CardKeys(props: CardProps) {
  return (
    <ToolCard {...props} wide title="Key diversification tool." text="Work out the one key that belongs to a single card from your main key and the number printed on it.">
      {(on) => <Art on={on} />}
    </ToolCard>
  )
}
