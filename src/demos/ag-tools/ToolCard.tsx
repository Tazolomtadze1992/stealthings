import { useEffect, useRef, useState, type ReactNode } from 'react'
import './ag-tools.css'

export type CardProps = {
  /** False stops every timer in the card. */
  active?: boolean
  /** True plays the card without a pointer on it (the gallery tile does this, one card at a time). */
  turn?: boolean
}

/**
 * The plain grey box all four cards share, and the one rule for when a drawing plays:
 * with a mouse it plays while the pointer or the keyboard focus is on the card, on a touch screen (which has no
 * hovering) it plays by itself while at least 40% of the card is on screen. To take one card out, copy its .tsx and
 * .css together with this file and ag-tools.css.
 */
export function ToolCard({ active = true, turn = false, title, text, wide, children }: CardProps & { title: string; text: string; wide?: boolean; children: (on: boolean) => ReactNode }) {
  const box = useRef<HTMLAnchorElement>(null)
  const [hover, setHover] = useState(false)
  const [focus, setFocus] = useState(false)
  const [seen, setSeen] = useState(false)

  useEffect(() => {
    if (!active || !matchMedia('(hover: none)').matches) return
    const watch = new IntersectionObserver(([e]) => setSeen(e.isIntersecting), { threshold: 0.4 })
    watch.observe(box.current!)
    return () => { watch.disconnect(); setSeen(false) }
  }, [active])

  return (
    <a ref={box} href="#tool" className={`ag-tools-card${wide ? ' ag-tools-card-wide' : ''}`} onClick={(e) => e.preventDefault()}
      onPointerEnter={(e) => e.pointerType === 'mouse' && setHover(true)} onPointerLeave={() => setHover(false)}
      onFocus={(e) => setFocus(e.currentTarget.matches(':focus-visible'))} onBlur={() => setFocus(false)}>
      <span className="ag-tools-art" aria-hidden="true">{children(turn || (active && (hover || focus || seen)))}</span>
      <span className="ag-tools-text"><b>{title}</b> {text}</span>
    </a>
  )
}
