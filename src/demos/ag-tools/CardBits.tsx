import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react'
import { ToolCard, type CardProps } from './ToolCard'
import './card-bits.css'

/**
 * A row of 26 cells, brackets under its four parts and a pill that names one part. While it plays the next part lights
 * every 1.2s: its cells turn blue one after another (30ms apart), the old ones go out together, the name changes and
 * the pill's width springs to fit. Leaving puts it back on the first part. Reduced motion: stands on the second part.
 */
const PARTS = [{ name: 'Check', from: 0, to: 0 }, { name: 'Branch code', from: 1, to: 8 }, { name: 'Card number', from: 9, to: 24 }, { name: 'Check', from: 25, to: 25 }]
const STEP = 1200, STAGGER = 30, SPRING = 'cubic-bezier(0.34, 1.4, 0.64, 1)'

function Art({ on }: { on: boolean }) {
  const pill = useRef<HTMLSpanElement>(null), word = useRef<HTMLSpanElement>(null)
  const [still] = useState(() => matchMedia('(prefers-reduced-motion: reduce)').matches)
  const [step, setStep] = useState(0)
  const part = still ? 1 : step % PARTS.length
  const { name, from, to } = PARTS[part]

  const played = useRef(false)
  useEffect(() => {
    if (!on || still) return
    played.current = true
    const next = () => setStep((s) => s + 1)
    const first = setTimeout(next), timer = setInterval(next, STEP)
    return () => { clearTimeout(first); clearInterval(timer); setStep(0) }
  }, [on, still])

  // The pill springs from the width it has now to the width of the new name.
  const width = useRef(0)
  useLayoutEffect(() => {
    const el = pill.current!
    const before = el.getAnimations().length ? el.offsetWidth : width.current
    el.getAnimations().forEach((a) => a.cancel())
    width.current = el.offsetWidth
    if (!played.current || before === width.current) return
    el.animate([{ width: `${before}px` }, { width: `${width.current}px` }], { duration: 360, easing: SPRING })
    word.current!.animate([{ opacity: 0, transform: 'translateY(2px)' }, { opacity: 1, transform: 'none' }], { duration: 220, easing: 'ease-out' })
  }, [name])

  return (
    <>
      <span ref={pill} className="ag-tools-bits-pill"><span ref={word}>{name}</span></span>
      <span className="ag-tools-bits">
        <span className="ag-tools-bits-first">1</span><span className="ag-tools-bits-last">26</span>
        <span className="ag-tools-bits-row">
          {Array.from({ length: 26 }, (_, i) => {
            const lit = i >= from && i <= to
            return <i key={i} data-lit={lit || undefined} style={{ '--wait': `${lit && !still && played.current ? (i - from) * STAGGER : 0}ms` } as CSSProperties} />
          })}
        </span>
        <span className="ag-tools-bits-marks">
          {PARTS.map((p, i) => <i key={i} data-lit={i === part || undefined} style={{ width: `calc(${p.to - p.from + 1} * var(--cell) + ${(p.to - p.from) * 4}px)` }} />)}
        </span>
      </span>
    </>
  )
}

export function CardBits(props: CardProps) {
  return (
    <ToolCard {...props} title="Bit format details." text="Walk through a card format part by part, then turn your own numbers into hex and binary.">
      {(on) => <Art on={on} />}
    </ToolCard>
  )
}
