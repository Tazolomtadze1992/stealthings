import { useEffect, useRef } from 'react'
import { useSeen } from './useSeen'
import { LEFT, RIGHT, type Logo } from './logos'
import './logo-slides.css'

/**
 * Two columns of logos that slide past each other.
 * Every 2.6s the left column snaps one cell down and, 0.12s later, the right one snaps one cell up. One snap takes
 * 0.45s: slow to go, quick through, long to settle. Each column holds its logos three times over. After a whole set it
 * jumps back by one set, which looks the same, so it never ends.
 * All logos share one grey. Point at one and it shows its own colours in 0.24s.
 */
const STEP = { every: 2600, time: 450, ease: 'cubic-bezier(0.8, 0, 0.15, 1)', lag: 120 }
const PITCH = 87 // from one cell to the next: 88 high, sharing one line
const SETS = [0, 1, 2]

export default function LogoSlides({ active, autoplay }: { active: boolean; autoplay: boolean }) {
  const root = useRef<HTMLDivElement>(null)
  const seen = useSeen(root)
  const on = active && seen

  useEffect(() => {
    if (!on || matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const tracks = [...root.current!.querySelectorAll<HTMLElement>('.ag-proof-track')]
    const timers = new Set<number>()
    const later = (ms: number, fn: () => void) => { const id = window.setTimeout(() => { timers.delete(id); fn() }, ms); timers.add(id) }
    const step = (el: HTMLElement, dir: number) => {
      const set = (el.children.length / SETS.length) * PITCH
      let from = Number(el.dataset.at)
      if (Math.abs(from) >= set) from = 0 // a whole set has passed: start again, it looks the same
      const to = from + dir * PITCH
      el.dataset.at = String(to)
      el.style.transform = `translateY(${to}px)`
      el.animate([{ transform: `translateY(${from}px)` }, { transform: `translateY(${to}px)` }], { duration: STEP.time, easing: STEP.ease })
    }
    const tick = () => { step(tracks[0], 1); later(STEP.lag, () => step(tracks[1], -1)); later(STEP.every, tick) }
    later(autoplay ? 500 : STEP.every, tick)
    return () => timers.forEach(clearTimeout)
  }, [on, autoplay])

  const column = (logos: Logo[], side: string) => (
    <div className="ag-proof-col">
      <ul className={`ag-proof-track is-${side}`} data-at="0" style={{ '--set': `${logos.length * PITCH}px` } as React.CSSProperties}>
        {SETS.flatMap((s) => logos.map(({ name, w, h, colour, art }) => (
          <li key={name + s} aria-hidden={s > 0 || undefined} style={{ '--own': colour } as React.CSSProperties}>
            <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} fill="currentColor" role="img" aria-label={name}>{art}</svg>
          </li>
        )))}
      </ul>
    </div>
  )
  return <div ref={root} className="ag-proof-logos">{column(LEFT, 'down')}{column(RIGHT, 'up')}</div>
}
