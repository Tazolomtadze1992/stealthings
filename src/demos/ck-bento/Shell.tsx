import { useInView } from 'motion/react'
import { useRef, useState, type CSSProperties, type PointerEvent, type ReactNode } from 'react'
import './shell.css'

export type CardProps = { active: boolean; play?: boolean }

/**
 * The dark card that ck-otp, ck-session, ck-code, ck-fraud and ck-social share: colour, thin light rim, words, and the
 * one question every drawing asks: am I on? On = the pointer is over the card, or `play` says so. Touch screens have no
 * pointer, so there it is on while the whole card is in view. `tall` is the double-height card with its words on top.
 */
export function Shell({ active, play = false, title, text, tall = false, className, children }: CardProps & { title: string; text: string; tall?: boolean; className: string; children: (on: boolean) => ReactNode }) {
  const ref = useRef<HTMLDivElement>(null), [over, setOver] = useState(false), seen = useInView(ref, { amount: 0.95 })
  const [touch] = useState(() => matchMedia('(hover: none)').matches)
  const on = active && (over || play || (touch && seen))
  return (
    <div
      ref={ref} className={`ck-bento-card ${className}`} data-ck-card="" data-tall={tall || undefined} data-on={on || undefined}
      onPointerEnter={(e: PointerEvent) => { if (e.pointerType !== 'touch') setOver(true) }} onPointerLeave={() => setOver(false)}
    >
      <div className="ck-bento-words"><h3>{title}</h3><p>{text}</p></div>
      <div className="ck-bento-art" aria-hidden="true">{children(on)}</div>
    </div>
  )
}

/** One card alone on the background of the section. */
export const Stage = ({ children, tall }: { children: ReactNode; tall?: boolean }) => <div className="ck-bento-stage" style={{ '--ck-tall': tall ? '528px' : '260px' } as CSSProperties}>{children}</div>
