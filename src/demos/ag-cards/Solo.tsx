import { useState, type ReactNode } from 'react'
import { useReducedMotion } from 'motion/react'
import './ag-cards.css'

type Props = {
  active: boolean
  title: string
  text: string
  icon: ReactNode
  /** How long one round lasts before the picture plays again, in ms. Leave it out for pictures that loop by themselves. */
  hold?: number
  children: (active: boolean) => ReactNode
}

/** One picture of the dark section by itself: the panel, and under it the feature it belongs to. The little ring is the clock. */
export default function Solo({ active, title, text, icon, hold, children }: Props) {
  const [round, setRound] = useState(0)
  const still = useReducedMotion()
  return (
    <section className="ag-cards-solo">
      <div className="ag-cards-panel" key={round}>{children(active)}</div>
      <div className="ag-cards-item"><div>
        {icon}
        {hold && active && !still && (
          <svg key={round} className="ag-cards-ring" viewBox="0 0 16 16" aria-hidden>
            <circle cx="8" cy="8" r="6.5" />
            <circle cx="8" cy="8" r="6.5" pathLength={1} style={{ animationDuration: `${hold}ms` }} onAnimationEnd={() => setRound((r) => r + 1)} />
          </svg>
        )}
        <p><strong>{title}</strong> {text}</p>
      </div></div>
    </section>
  )
}
