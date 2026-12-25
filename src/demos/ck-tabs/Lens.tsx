import { useEffect, useLayoutEffect, useRef, useState, type PointerEvent } from 'react'
import { animate, motionValue, useReducedMotion } from 'motion/react'

/**
 * The switch inside the stage. The white pill is a lens: its two ends run on their own springs, the front end is quicker
 * (stiffness 630, the back one 385), so it stretches on the way and closes up when it arrives. The dark words are a second
 * copy that only shows inside the pill. You can also take the pill and pull it, past the ends it gives way less and less.
 */
const spring = (stiffness: number) => ({ type: 'spring' as const, stiffness, damping: 1.840 * Math.sqrt(stiffness), mass: 1 })
type Props = { label: string; options: string[]; value: number; onChange: (i: number) => void }
export function Lens({ label, options, value, onChange }: Props) {
  const box = useRef<HTMLDivElement>(null), row = useRef<HTMLDivElement>(null), calm = useReducedMotion(), placed = useRef(false)
  const [ends] = useState(() => ({ l: motionValue(0), r: motionValue(0) })), grab = useRef<{ x: number; l: number; w: number; moved: boolean } | null>(null)
  const spots = () => [...row.current!.children].map((c) => ({ l: (c as HTMLElement).offsetLeft, r: (c as HTMLElement).offsetLeft + (c as HTMLElement).offsetWidth }))
  // Both ends are handed to the stylesheet as --l and --r, which places the pill and cuts out the dark words.
  const draw = () => { box.current?.style.setProperty('--l', `${ends.l.get()}px`); box.current?.style.setProperty('--r', `${ends.r.get()}px`) }
  const settle = (i: number, jump = false) => {
    const to = spots()[i], right = to.l >= ends.l.get()
    if (jump) { ends.l.jump(to.l); ends.r.jump(to.r); return draw() }
    animate(ends.l, to.l, spring(right ? 385 : 630)); animate(ends.r, to.r, spring(right ? 630 : 385))
  }
  useLayoutEffect(() => { const off = [ends.l.on('change', draw), ends.r.on('change', draw)]; return () => off.forEach((f) => f()) }, []) // eslint-disable-line react-hooks/exhaustive-deps
  useLayoutEffect(() => { settle(value, !placed.current || !!calm); placed.current = true }, [value, calm]) // eslint-disable-line react-hooks/exhaustive-deps
  // The words get their real width only when the font is there.
  useEffect(() => { const watch = new ResizeObserver(() => { if (row.current && !grab.current) settle(value, true) }); watch.observe(row.current!); return () => watch.disconnect() }, [value]) // eslint-disable-line react-hooks/exhaustive-deps
  // On a phone the strip can be wider than the screen: bring the chosen one into view.
  useEffect(() => { const el = box.current!, to = spots()[value]; if (el.scrollWidth > el.clientWidth) el.scrollTo({ left: (to.l + to.r - el.clientWidth) / 2, behavior: calm ? 'auto' : 'smooth' }) }, [value, calm])

  const down = (e: PointerEvent<HTMLElement>) => { if (e.pointerType === 'touch') return; ends.l.stop(); ends.r.stop(); grab.current = { x: e.clientX, l: ends.l.get(), w: ends.r.get() - ends.l.get(), moved: false } }
  const move = (e: PointerEvent<HTMLElement>) => {
    const g = grab.current, max = row.current!.offsetWidth - (g?.w ?? 0)
    if (!g || (!g.moved && Math.abs(e.clientX - g.x) < 4)) return
    if (!g.moved) { g.moved = true; e.currentTarget.setPointerCapture(e.pointerId) }
    const want = g.l + (e.clientX - g.x) / (box.current!.getBoundingClientRect().width / box.current!.offsetWidth), over = want < 0 ? want : Math.max(0, want - max)
    const give = Math.sign(over) * 10 * (1 - 1 / (Math.abs(over) * 0.0025 + 1)), l = Math.min(max, Math.max(0, want)) + give
    ends.l.set(l); ends.r.set(l + g.w)
  }
  const up = () => {
    const g = grab.current; grab.current = null
    if (!g?.moved) return settle(value)
    const mid = (ends.l.get() + ends.r.get()) / 2, near = spots().map((s) => Math.abs((s.l + s.r) / 2 - mid)), i = near.indexOf(Math.min(...near))
    if (i === value) settle(i); else onChange(i)
  }
  const face = (lit: boolean) => options.map((o, i) => <span key={o} className={`ck-tabs-option${lit && i === value ? ' is-on' : ''}`}><i />{o}</span>)
  return (
    <div className="ck-tabs-lens" ref={box}>
      <div className="ck-tabs-lens-row" ref={row} role="radiogroup" aria-label={label}>
        {options.map((o, i) => <label key={o} className="ck-tabs-option"><input type="radio" name={label} checked={i === value} onChange={() => onChange(i)} /><i />{o}</label>)}
      </div>
      <span className="ck-tabs-lens-pill" aria-hidden="true" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} />
      <div className="ck-tabs-lens-dark" aria-hidden="true">{face(true)}</div>
    </div>
  )
}
