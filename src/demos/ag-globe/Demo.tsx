import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react'
import type { DemoProps } from '../../shell/registry'
import { createGlobe } from './globe'
import './ag-globe.css'

/**
 * GLOBE WITH NUMBERS
 * A quiet globe made of about 4,800 fine dots on the left, the promise on the right, four numbers below.
 *
 * HOW IT WORKS
 * 1. Dots only where there is land, 1.6 degrees apart. The far side shows through, about four times paler, and that
 *    is all the depth it needs: no shading, no outline.
 * 2. It turns 10 degrees a second. You can take it and throw it: it keeps your speed, finds its own pace again in
 *    under a second, and tips back upright by itself.
 * 3. Four rings are always on their way. A ring starts on a random piece of land facing you and spreads for 6.9s,
 *    getting weaker. It is not drawn: dots under it grow by up to two thirds and turn dark. One ring in four is blue.
 * 4. At most every 3.5s the middle of a new ring takes off. It climbs for 0.7s, then goes round the globe twice,
 *    faster and faster, on a path that swings as it goes, with a short fading tail. It passes behind the globe.
 * 5. The bottom of the globe fades into the page, so it needs no edge of its own.
 *
 * The first number goes up while you watch. Only the digits that change roll.
 * Runs only while `active` and on screen. Arrow keys turn the globe too. Reduced motion: it stands still, but you can
 * still turn it.
 * Differs from the original: my own land map, so some coasts are one dot off. Canvas, not SVG. The numbers are made
 * up, and theirs do not go up while you watch: that was added on request.
 */

const FIRST = 3481902
const NUMBERS = [['100%', 'Uptime this year'], ['6', 'Credential protocols supported'], ['14+', 'Countries with active users']]

/** One digit. When it changes, the old one leaves upwards and the new one comes from below. */
function Digit({ value }: { value: string }) {
  const [[now, before], set] = useState([value, ''])
  if (value !== now) set([value, now])
  return <span className="ag-globe-digit"><span key={now} data-new={before ? '' : undefined}>{now}</span>{before && <span key={`${before}>${now}`} data-old="">{before}</span>}</span>
}

export default function Demo({ active = true }: DemoProps) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const ball = useRef<HTMLDivElement>(null)
  const globe = useRef<ReturnType<typeof createGlobe>>(null)
  const grip = useRef<{ x: number; y: number; at: number; speed: number } | null>(null)
  const [served, setServed] = useState(FIRST)
  const [running, setRunning] = useState(false)

  useEffect(() => {
    const el = canvas.current!, made = (globe.current = createGlobe(el, ball.current!)), calm = matchMedia('(prefers-reduced-motion: reduce)')
    let seen = false
    const sync = () => { const on = seen && active && !calm.matches; made.run(on); setRunning(on) }
    const see = new IntersectionObserver((e) => { seen = e[e.length - 1].isIntersecting; sync() })
    const size = new ResizeObserver(() => made.resize())
    see.observe(el); size.observe(el); calm.addEventListener('change', sync)
    return () => { see.disconnect(); size.disconnect(); calm.removeEventListener('change', sync); made.run(false) }
  }, [active])

  useEffect(() => {
    if (!running) return
    const timer = setInterval(() => setServed((n) => n + 1 + Math.floor(Math.random() * 4)), 1300)
    return () => clearInterval(timer)
  }, [running])

  const zoom = () => ball.current!.getBoundingClientRect().width / ball.current!.offsetWidth || 1
  const down = (e: PointerEvent<HTMLDivElement>) => {
    if (e.button) return
    e.currentTarget.setPointerCapture(e.pointerId)
    grip.current = { x: e.clientX, y: e.clientY, at: e.timeStamp, speed: 0 }
    globe.current!.hold()
  }
  const move = (e: PointerEvent) => {
    const g = grip.current
    if (!g) return
    const z = zoom(), turned = globe.current!.drag((e.clientX - g.x) / z, (e.clientY - g.y) / z), dt = (e.timeStamp - g.at) / 1000
    grip.current = { x: e.clientX, y: e.clientY, at: e.timeStamp, speed: dt > 0 ? g.speed * 0.6 + (turned / dt) * 0.4 : g.speed }
  }
  const up = (e: PointerEvent) => {
    if (!grip.current) return
    globe.current!.letGo(e.timeStamp - grip.current.at > 90 ? 0 : grip.current.speed) // you stopped before letting go: no throw
    grip.current = null
  }
  const onKeyDown = (e: KeyboardEvent) => {
    const step = { ArrowLeft: [-40, 0], ArrowRight: [40, 0], ArrowUp: [0, -40], ArrowDown: [0, 40] }[e.key]
    if (!step) return
    e.preventDefault()
    globe.current!.drag(step[0], step[1])
  }

  return (
    <div className="ag-globe">
      <section className="ag-globe-section" aria-labelledby="ag-globe-title">
        <div className="ag-globe-words">
          <h2 id="ag-globe-title"><span>Built for reliability</span> <span>at any scale</span></h2>
          <p>Infrastructure spans providers and regions, protected by intrusion detection, DDoS mitigation, firewalls, and load balancing.</p>
          <a href="#ag-globe" onClick={(e) => e.preventDefault()}>
            View status page
            <svg viewBox="0 0 16 16" fill="none" aria-hidden="true"><g><path pathLength="1" d="M8 8.5H2.5" /><path d="M6.5 11.5 9.5 8.5 6.5 5.5" /></g></svg>
          </a>
        </div>
        <div className="ag-globe-view">
          <canvas ref={canvas} aria-hidden="true" />
          <div ref={ball} className="ag-globe-ball" tabIndex={0} role="img" aria-label="Globe. Turn it with the arrow keys." onKeyDown={onKeyDown}
            onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} />
        </div>
        <dl>
          <div>
            <dt>API requests served</dt>
            <dd><span className="ag-globe-said">{FIRST.toLocaleString('en-US')}</span><span aria-hidden="true">{served.toLocaleString('en-US').split('').map((c, i) => (c === ',' ? ',' : <Digit key={i} value={c} />))}</span></dd>
          </div>
          {NUMBERS.map(([n, name]) => <div key={name}><dt>{name}</dt><dd>{n}</dd></div>)}
        </dl>
      </section>
    </div>
  )
}
