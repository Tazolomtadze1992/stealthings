import { useEffect, useRef } from 'react'
import { ToolCard, type CardProps } from './ToolCard'
import './card-art.css'

/**
 * One pass, two phones. While it plays, right away and then every 4s: the front phone and the pass drop 20px on a
 * spring (0.45s), the phone slides on down out of sight (0.4s, gathering speed) and shows the other phone behind it,
 * the pass springs back up into that one (0.5s) and a ring of light spreads from behind it.
 * A swap that has begun always finishes, so quick visits cannot leave it half way. Reduced motion: nothing moves.
 */
const EVERY = 4000
const SPRING = 'cubic-bezier(0.34, 1.56, 0.64, 1)' // goes a little past its mark and comes back
const DOWN = 'translate(12px, 20px)'

/** A rectangle whose corners bend gradually, the way phone corners do. `r` is how far the bend reaches. */
function soft(x: number, y: number, w: number, h: number, r: number) {
  const a = 0.35 * r, b = 0.525 * r, c = 0.659 * r, d = 0.776 * r, e = 0.872 * r, f = 0.932 * r
  const s = r - c, t = r - d, u = r - e, v = r - f, near = 0.068 * r, n2 = 0.128 * r, n3 = 0.224 * r, n4 = 0.341 * r
  const R = x + w, B = y + h, p = (...n: number[]) => n.map((k) => k.toFixed(2)).join(' ')
  return `M${p(x + r, y)}H${p(R - r)}C${p(R - r + a, y, R - r + b, y, R - s, y + near, R - t, y + n2, R - u, y + n3, R - v, y + n4, R, y + r - b, R, y + r - a, R, y + r)}`
    + `V${p(B - r)}C${p(R, B - r + a, R, B - r + b, R - near, B - s, R - n2, B - t, R - n3, B - u, R - n4, B - v, R - r + b, B, R - r + a, B, R - r, B)}`
    + `H${p(x + r)}C${p(x + r - a, B, x + r - b, B, x + s, B - near, x + t, B - n2, x + u, B - n3, x + v, B - n4, x, B - r + b, x, B - r + a, x, B - r)}`
    + `V${p(y + r)}C${p(x, y + r - a, x, y + r - b, x + near, y + s, x + n2, y + t, x + n3, y + u, x + n4, y + v, x + r - b, y, x + r - a, y, x + r, y)}Z`
}
const Key = ({ x, y, h }: { x: number; y: number; h: number }) => <rect x={x} y={y} width="1.6" height={h} rx="0.8" fill="#fff" stroke="#cdcdd3" strokeWidth="0.6" />

const PhoneA = () => (
  <svg width="316" height="600" viewBox="0 0 316 600" fill="none">
    <Key x={46.9} y={194.3} h={21.4} /><Key x={46.9} y={231.3} h={33} /><Key x={46.9} y={274.7} h={33} /><Key x={267} y={243} h={54.4} />
    <path d={soft(48.5, 100.8, 218.2, 453.6, 62.2)} fill="#fff" stroke="#d3d3d9" strokeWidth="0.65" />
    <path d={soft(50.5, 103.1, 214.2, 449, 60.1)} stroke="#e3e3e7" strokeWidth="0.5" />
    <path d={soft(52, 104.7, 211.1, 446, 58.4)} stroke="#b4b5be" strokeWidth="0.9" />
    <rect x="126.7" y="113.3" width="62.2" height="18.15" rx="9.07" fill="#d9d9de" />
    <text x="80" y="125.2" className="ag-tools-phone-time">9:41</text>
    <g fill="#d9d9de">
      {[3.6, 5.1, 6.8, 8.7].map((h, i) => <rect key={h} x={207.1 + i * 3.3} y={126.6 - h} width="2.2" height={h} rx="0.7" />)}
      <rect x="225.2" y="119.1" width="11.5" height="6" rx="1.5" /><rect x="239.2" y="120.8" width="1.1" height="2.6" rx="0.5" />
    </g>
    <rect x="224" y="117.9" width="13.9" height="8.4" rx="2.5" stroke="#d9d9de" strokeWidth="0.6" />
  </svg>
)
const PhoneB = () => (
  <svg width="316" height="600" viewBox="0 0 316 600" fill="none">
    <Key x={267.3} y={182.2} h={57} /><Key x={267.3} y={266} h={38} />
    <rect x="49.4" y="101.4" width="218" height="458.8" rx="28.8" fill="#fff" stroke="#d3d3d9" strokeWidth="0.65" />
    <path d="M49 141h219M127 101v219M87.6 342v219M230.4 342v219" stroke="#eeeef0" strokeWidth="2.6" />
    <rect x="52.1" y="104.1" width="212.5" height="453.4" rx="26" fill="#eeeef0" stroke="#b8b9c1" />
    <circle cx="159" cy="118" r="4.6" fill="#d4d4da" />
    <text x="77.8" y="121.2" className="ag-tools-phone-time" opacity="0.6">9:41</text>
    <g fill="#d4d4da">
      <path d="M220.1 123.2l-6.6-7.1a9.3 9.3 0 0 1 13.2 0z" /><path d="M229.9 123.2h8.5v-8.5z" /><rect x="241.6" y="115" width="5.3" height="8.2" rx="1.3" /><rect x="243" y="113.5" width="2.5" height="2" rx="0.5" />
    </g>
  </svg>
)

function Art({ on }: { on: boolean }) {
  const root = useRef<HTMLSpanElement>(null)
  const busy = useRef(false), front = useRef(0)

  useEffect(() => {
    if (!on || matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const swap = async () => {
      if (busy.current || !root.current) return
      busy.current = true
      const phones = [...root.current.querySelectorAll<HTMLElement>('.ag-tools-phone')]
      const old = phones[front.current], next = phones[1 - front.current], moving = old.firstElementChild!
      const pass = root.current.querySelector('.ag-tools-pass')!, pulse = root.current.querySelector('.ag-tools-pulse')!
      const go = (el: Element, from: string, to: string, duration: number, easing: string) => el.animate([{ transform: from }, { transform: to }], { duration, easing, fill: 'forwards' })
      const show = (el: HTMLElement, z: string, opacity: string) => { el.style.zIndex = z; el.style.opacity = opacity }

      show(old, '2', '1'); show(next, '1', '1')
      const steps = [go(moving, 'none', DOWN, 450, SPRING), go(pass, 'none', DOWN, 450, SPRING)]
      await steps[1].finished
      steps.push(go(moving, DOWN, 'translate(20px, 380px)', 400, 'cubic-bezier(0.55, 0, 0.9, 0.4)'))
      await steps[2].finished
      show(old, '1', '0'); show(next, '2', '1')
      pulse.animate([{ transform: 'scale(0.3)', opacity: 0.9 }, { transform: 'none', opacity: 0 }], { duration: 1000, delay: 160, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' })
      steps.push(go(pass, DOWN, 'none', 500, SPRING))
      await steps[3].finished
      steps.forEach((s) => s.cancel())
      front.current = 1 - front.current
      busy.current = false
    }
    const first = setTimeout(swap), timer = setInterval(swap, EVERY)
    return () => { clearTimeout(first); clearInterval(timer) }
  }, [on])

  return (
    <span ref={root} className="ag-tools-phones">
      <span className="ag-tools-phone" style={{ zIndex: 2 }}><span><PhoneA /></span></span>
      <span className="ag-tools-phone" style={{ opacity: 0 }}><span><PhoneB /></span></span>
      <span className="ag-tools-glow"><i className="ag-tools-pulse" /></span>
      <span className="ag-tools-pass">
        <svg width="192" height="129" viewBox="0 0 192 129" fill="none">
          <g fill="#fff">
            <path d="M14.5 12h14a2.5 2.5 0 0 1 2.5 2.5v5a2.5 2.5 0 0 1-2.5 2.5h-14a2.5 2.5 0 0 1-2.5-2.5v-5a2.5 2.5 0 0 1 2.5-2.5z" />
            <rect x="33" y="12" width="10" height="10" rx="2.5" fill="#bcd7ff" /><rect x="45" y="12" width="10" height="10" rx="2.5" opacity="0.55" />
          </g>
          {/* The same three tiles again, very large and only as a hairline. */}
          <g stroke="#fff" strokeWidth="0.5" opacity="0.3"><rect x="-70" y="62" width="126" height="90" rx="22" /><rect x="66" y="34" width="90" height="118" rx="22" /><rect x="166" y="34" width="90" height="90" rx="22" /></g>
          <path d="M171.4 101.5a13.5 13.5 0 0 1 0 8.3M174.2 98.8a15 15 0 0 1 0 13.7M177 96a19.5 19.5 0 0 1 0 19.2" stroke="#fff" strokeWidth="1.3" />
        </svg>
        <span className="ag-tools-pass-who"><small>Name</small>Alex Marlow</span>
      </span>
    </span>
  )
}

export function CardArt(props: CardProps) {
  return (
    <ToolCard {...props} title="Card art preview." text="See how your card art looks on both kinds of phone, then share one link to the design.">
      {(on) => <Art on={on} />}
    </ToolCard>
  )
}
