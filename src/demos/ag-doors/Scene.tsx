import { useEffect, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import Card from './Card'
import './ag-doors.css'

export type SceneProps = { active: boolean; variant?: 0 | 1; rest?: 'start' | 'end' }

const DOORS = ['Main Entrance', 'Apartment Entry', 'Residential Access', 'Unit door', 'Gym', 'Package Room', 'Delivery Hub', 'Receiving Area', 'Disabled access', 'Parking Gate', 'Bike Room']
const CENTRE = 4, PITCH = 32
const EVERY = 1700, SNAP = 450
const SWING = 'cubic-bezier(0.45, 0, 0.55, 1)', JAB = 'cubic-bezier(0.23, 1, 0.32, 1)'
const x = (v: number, at?: number, easing?: string) => ({ transform: `translateX(${v}px)`, ...(at !== undefined && { offset: at }), ...(easing && { easing }) })

export default function Scene({ active }: SceneProps) {
  const root = useRef<HTMLDivElement>(null)
  const [{ top, moving }, set] = useState({ top: 0, moving: false }) // top: how many doors have gone round to the bottom
  const [was, setWas] = useState(active)
  const parts = useRef<Animation[]>([])
  if (was !== active) { setWas(active); if (active) set({ top: 0, moving: false }) } // always from the start
  const on = (top + CENTRE + (moving ? 1 : 0)) % DOORS.length

  useEffect(() => {
    const clear = () => { parts.current.forEach((a) => a.cancel()); parts.current = [] }
    if (!active) {
      // Hold still under the next picture while it fades in, then go back to the start.
      const t = setTimeout(() => { clear(); set({ top: 0, moving: false }) }, 320)
      return () => clearTimeout(t)
    }
    clear()
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const q = (s: string) => root.current!.querySelector(s)!
    let timer = 0

    const step = () => {
      flushSync(() => set((s) => ({ ...s, moving: true })))
      const list = q('.ag-doors-list')
      const slide = list.animate([{ transform: 'translateY(0)' }, { transform: `translateY(${-PITCH}px)` }], { duration: SNAP, easing: 'cubic-bezier(0.8, 0, 0.15, 1)' })
      parts.current = [
        slide,
        // The dot: 4px out, back past home, a smaller swing the other way, still.
        q('.ag-doors-dot').animate([x(0, 0, JAB), x(-4, 0.2, 'cubic-bezier(0.5, 0, 0.3, 1)'), x(1.2, 0.45, SWING), x(-0.42, 0.7, SWING), x(0)], { duration: 560, delay: 120 }),
        // It swings past home at 372ms. 40ms later the new door is at its furthest: that gap is what reads as a knock.
        list.children[CENTRE + 1].animate([x(0, 0, JAB), x(3, 90 / 350, SWING), x(-0.75, 233 / 350, SWING), x(0)], { duration: 350, delay: 322 }),
        // The tap icon: the three arcs dim together, then light one by one from the inside out.
        ...[...q('.ag-doors-tap').children].map((arc, i) => {
          const from = 90 + 90 * i, end = from + 220
          return arc.animate([
            { opacity: 1, easing: 'cubic-bezier(0.4, 0, 1, 1)' }, { opacity: 0.3, offset: 90 / end },
            { opacity: 0.3, offset: from / end, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' }, { opacity: 1 },
          ], end)
        }),
        q('.ag-doors-tap').animate([0, 0, 0.7, 0].map((a, i) => ({
          filter: `drop-shadow(0 0 4px rgb(255 255 255 / ${a}))`, offset: [0, 90 / 850, 490 / 850, 1][i],
          easing: ['linear', 'cubic-bezier(0.22, 1, 0.36, 1)', 'cubic-bezier(0.4, 0, 0.2, 1)', 'linear'][i],
        })), 850),
      ]
      // The slide ends in the same frame as the first door goes to the bottom of the list, so nothing moves on screen.
      slide.onfinish = () => {
        flushSync(() => set((s) => ({ top: (s.top + 1) % DOORS.length, moving: false })))
        timer = window.setTimeout(step, EVERY - SNAP)
      }
    }
    timer = window.setTimeout(step, EVERY)

    return () => {
      clearTimeout(timer)
      parts.current.forEach((a) => { a.onfinish = null; if (a.playState === 'running') a.pause() })
    }
  }, [active])

  return (
    <div className="ag-doors-scene" ref={root}>
      <div className="ag-doors-stage">
        <Card />
        <i className="ag-doors-divider" />
        <div className="ag-doors-window">
          <i className="ag-doors-dot" />
          <ol className="ag-doors-list">
            {DOORS.map((_, i) => (top + i) % DOORS.length).map((d) => <li key={DOORS[d]} data-on={d === on || undefined}>{DOORS[d]}</li>)}
          </ol>
        </div>
      </div>
    </div>
  )
}
