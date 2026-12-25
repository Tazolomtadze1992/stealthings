import { useEffect, useRef, useState } from 'react'
import { useReducedMotion } from 'motion/react'
import type { DemoProps } from '../../shell/registry'
import { useAutoplay } from '../../shell/useAutoplay'

/**
 * RUNAWAY CHEVRON
 * An ordinary select. Open and close it too fast and the chevron has had enough: it flaps off like a bird.
 *
 * HOW IT WORKS
 * 1. The chevron is a pair of wings with two joints. The inner half of each wing follows a bouncy spring
 *    (it overshoots from 45 to about 62 degrees); the outer half follows the inner one a moment later.
 *    That delay bends the line while it moves, and is why it already feels alive on the first click.
 * 2. Every click adds 1 to a restlessness count that drains by 1.1 a second. Past 4 it takes off, so normal
 *    use never triggers it.
 * 3. In the air the spring gets a new job: the target swings up and down every 270ms. Each downstroke pushes
 *    the body up, so height comes in small steps instead of a straight line. About 250px a second, drifting
 *    a little to the right.
 * 4. The select keeps working without it. The joke never blocks the job.
 *
 * Reduced motion: the chevron flips without a spring and never leaves.
 * Differs from his: after a few seconds it flies back in and lands, so you can do it again.
 */

const SIZES = ['Small', 'Medium', 'Large']
const HALF = 6.4 // each wing is two segments of this length
const rad = Math.PI / 180

/** inner and outer wing angles in degrees, positive = tips up (a "v"). */
function bird(inner: number, outer: number) {
  const kx = HALF * Math.cos(inner * rad), ky = HALF * Math.sin(inner * rad)
  const ex = kx + HALF * Math.cos(outer * rad), ey = ky + HALF * Math.sin(outer * rad)
  const body = ey / 2 // keep the middle of the icon still
  return `M${-ex} ${body - ey}Q${-kx} ${body - ky} 0 ${body}Q${kx} ${body - ky} ${ex} ${body - ey}`
}

export default function Demo({ autoplay }: DemoProps) {
  const [open, setOpen] = useState(false)
  const [size, setSize] = useState<string | null>(null)
  const [away, setAway] = useState(false)
  const reduced = useReducedMotion()
  const g = useRef<SVGGElement>(null), path = useRef<SVGPathElement>(null), stage = useRef<HTMLDivElement>(null), root = useRef<HTMLDivElement>(null)
  const s = useRef({ a: 45, va: 0, b: 45, vb: 0, x: 0, y: 0, mode: 'rest' as 'rest' | 'fly' | 'gone' | 'land', t: 0, rest: 0, last: 0, open: false, raf: 0, prev: 0 })

  useEffect(() => {
    const st = s.current
    return () => { cancelAnimationFrame(st.raf); st.raf = 0 }
  }, [])

  const frame = (now: number) => {
    const st = s.current
    const dt = Math.min((now - st.prev) / 1000, 1 / 30)
    st.prev = now
    st.t += dt
    const flying = st.mode === 'fly' || st.mode === 'land'
    const beat = Math.sin((st.t / 0.27) * Math.PI * 2)
    const target = flying ? -6 + beat * 46 : st.open ? -45 : 45
    // Two small steps per frame keep the stiff springs stable.
    for (let i = 0; i < 2; i++) {
      const h = dt / 2
      st.va += ((target - st.a) * (flying ? 900 : 520) - st.va * (flying ? 34 : 19)) * h
      st.a += st.va * h
      st.vb += ((st.a - st.b) * 1500 - st.vb * 46) * h
      st.b += st.vb * h
    }
    if (st.mode === 'fly') {
      const push = Math.max(0, st.va / -900) // only the downstroke lifts
      st.y -= (130 + push * 260 + Math.min(st.t, 1) * 60) * dt
      st.x += (14 + Math.sin(st.t * 2.3) * 22) * dt
      const top = (stage.current?.getBoundingClientRect().top ?? 0) - (root.current?.getBoundingClientRect().top ?? 0)
      if (st.y < top - 50) { st.mode = 'gone'; st.t = 0; setAway(true) }
    } else if (st.mode === 'gone') {
      if (st.t > 2.2) { st.mode = 'land'; st.t = 0; st.x = -120; setAway(false) }
    } else if (st.mode === 'land') {
      const k = 1 - Math.exp(-2.6 * dt)
      st.x -= st.x * k; st.y -= st.y * k
      if (Math.abs(st.y) < 3) { st.mode = 'rest'; st.rest = 0 }
    } else { st.x *= 0.8; st.y *= 0.8 }
    path.current?.setAttribute('d', bird(st.a, st.b))
    g.current?.setAttribute('transform', `translate(${st.x} ${st.y})`)
    const still = st.mode === 'rest' && Math.abs(st.va) < 0.5 && Math.abs(st.a - target) < 0.1 && Math.abs(st.b - st.a) < 0.1 && Math.abs(st.y) < 0.05
    st.raf = still ? 0 : requestAnimationFrame(frame)
  }
  const wake = () => { const st = s.current; if (!st.raf) { st.prev = performance.now(); st.raf = requestAnimationFrame(frame) } }

  const toggle = (next = !s.current.open) => {
    const st = s.current
    if (next === st.open) return
    st.open = next
    setOpen(next)
    const now = performance.now()
    st.rest = Math.max(0, st.rest - ((now - st.last) / 1000) * 1.1) + 1
    st.last = now
    if (reduced) { path.current?.setAttribute('d', bird(next ? -45 : 45, next ? -45 : 45)); return }
    if (st.mode === 'rest' && st.rest > 4) { st.mode = 'fly'; st.t = 0 }
    wake()
  }

  useAutoplay(autoplay, async ({ wait }) => {
    toggle(); await wait(700); toggle(); await wait(700)
    for (let i = 0; i < 6; i++) { toggle(); await wait(190) }
    toggle(false); await wait(5200)
  })

  return (
    <div ref={stage} className="relative grid h-[min(64vh,460px)] max-h-full w-[calc(100%-2rem)] max-w-[620px] place-items-center overflow-hidden rounded-2xl bg-[#16151b] text-[15px] text-white">
      <div
        ref={root}
        className="relative w-[275px]"
        onKeyDown={(e) => {
          if (e.key === 'Escape' && open) { e.preventDefault(); e.stopPropagation(); toggle(false); (root.current?.querySelector('button') as HTMLElement).focus() }
          if (open && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) {
            e.preventDefault()
            const o = [...root.current!.querySelectorAll<HTMLElement>('[role=option]')]
            const i = o.indexOf(document.activeElement as HTMLElement)
            o[(i + (e.key === 'ArrowDown' ? 1 : i < 0 ? 0 : -1) + o.length) % o.length].focus()
          }
        }}
      >
        <button type="button" aria-haspopup="listbox" aria-expanded={open} onClick={() => toggle()} className="flex h-[47px] w-full cursor-pointer items-center rounded-lg bg-[#20202a] px-4 text-left shadow-[inset_0_0_0_1px_#2c2c38] outline-none focus-visible:shadow-[inset_0_0_0_2px_#8f8fb0]">
          {size ?? 'Select a size'}
        </button>
        <svg viewBox="-12 -12 24 24" className="pointer-events-none absolute top-[11.5px] right-3.5 z-10 size-6 overflow-visible" aria-hidden="true" style={{ visibility: away ? 'hidden' : 'visible' }}>
          <g ref={g}><path ref={path} d={bird(45, 45)} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></g>
        </svg>
        <div role="listbox" aria-label="Size" inert={!open} className={`absolute inset-x-0 top-[52px] rounded-lg bg-[#20202a] p-1 shadow-[inset_0_0_0_1px_#2c2c38] transition-opacity duration-120 ${open ? 'opacity-100' : 'pointer-events-none opacity-0'}`}>
          {SIZES.map((n) => (
            <button key={n} type="button" role="option" aria-selected={n === size} onClick={() => { setSize(n); toggle(false) }} className="block h-10 w-full cursor-pointer rounded-md px-3 text-left outline-none hover:bg-white/6 focus-visible:bg-white/10">{n}</button>
          ))}
        </div>
      </div>
    </div>
  )
}
