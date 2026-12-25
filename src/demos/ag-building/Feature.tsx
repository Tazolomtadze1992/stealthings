import { useEffect, useRef, useState, type ComponentType, type ReactNode } from 'react'
import type { SceneProps } from './Scene'

/** The dark panel with its feature line under it. The little ring is the clock: when it is full the scene plays again. */
type Item = { title: string; text: string; icon: ReactNode }
type Props = { active: boolean; Scene: ComponentType<SceneProps>; items: Item[]; hold: number }

export default function Feature({ active, Scene, items, hold }: Props) {
  // Two layers at most: the new one fades in over the old one, which stays put underneath.
  const [layers, setLayers] = useState([{ n: 0, open: 0 }])
  const [held, setHeld] = useState(false)
  const [was, setWas] = useState(active)
  const ring = useRef<SVGCircleElement>(null)
  const clock = useRef<Animation>(null)
  const now = layers[layers.length - 1]
  const show = (open: number) => setLayers((l) => [l[l.length - 1], { n: l[l.length - 1].n + 1, open }])
  if (was !== active) { setWas(active); if (active) show(now.open) }

  useEffect(() => {
    if (!active || matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const a = ring.current!.animate([{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], { duration: hold, fill: 'forwards' })
    clock.current = a
    a.onfinish = () => setLayers((l) => [l[l.length - 1], { n: now.n + 1, open: (now.open + 1) % items.length }])
    return () => { a.onfinish = null; a.cancel() }
  }, [active, now.n, now.open, hold, items.length])
  useEffect(() => { if (held) clock.current?.pause(); else if (clock.current?.playState === 'paused') clock.current.play() }, [held, now.n])

  return (
    <section className="ag-building" aria-label={items[0].title}>
      <div className="ag-building-panel" aria-hidden="true">
        {layers.map((l) => (
          <div key={l.n} className="ag-building-layer"><Scene active={active && l.n === now.n} variant={l.open as 0 | 1} rest={active ? 'start' : 'end'} /></div>
        ))}
      </div>
      <ol className="ag-building-items" data-held={held || undefined} onPointerEnter={(e) => e.pointerType === 'mouse' && setHeld(true)} onPointerLeave={() => setHeld(false)}>
        {items.map((it, i) => (
          <li key={it.title} className="ag-building-item" data-open={i === now.open || undefined}>
            <svg className="ag-building-ring" viewBox="0 0 16 16" aria-hidden="true">
              <circle cx="8" cy="8" r="6.5" /><circle ref={i === now.open ? ring : undefined} cx="8" cy="8" r="6.5" pathLength="1" transform="rotate(-90 8 8)" /><path d="M6.4 6.35v3.3M9.6 6.35v3.3" />
            </svg>
            <svg className="ag-building-icon" viewBox="0 0 24 24" aria-hidden="true">{it.icon}</svg>
            <p><button type="button" aria-current={i === now.open || undefined} onClick={() => show(i)}>{it.title}</button> {it.text}</p>
          </li>
        ))}
      </ol>
    </section>
  )
}
