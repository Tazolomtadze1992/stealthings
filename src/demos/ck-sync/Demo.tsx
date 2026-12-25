import type { DemoProps } from '../../shell/registry'
import { Stage } from './Stage'
import './ck-sync.css'

/**
 * TWO BOXES, ONE CABLE
 * On the left our own device, on the right the directories of a company, between them a cable of three wires. A signal goes
 * through the wires every 3 seconds, so nobody has to explain what "sync" is.
 *
 * HOW IT WORKS
 * One round takes 3.02s and starts at the left plug:
 *    0.00s  the two slits of the left plug light up, 80ms apart (up in 0.12s, gone after 0.6s)
 *    0.70s  a train of 14 dots leaves on the first wire, 0.86s on the second, 1.02s on the third. The dots grow from 1.5 to 3px
 *           towards the head. It is the same train as on the circuit board (ck-circuit/signals.tsx).
 *    1.52s  the slits of the right plug light up
 * Beside that, two slow things: the glow behind the left device turns once in 4 seconds, and the small lights under its glass
 * change one by one (Dots.tsx). The circuit board in the background is the one of the hero, shown at 60% and fading to the sides.
 *
 * Reduced motion: all lights stand still, the slits stay lit.
 * Differs from the original: the devices are drawn as shapes (theirs is a picture), own marks and words, Inter Tight instead of
 * Suisse. The link goes nowhere.
 */
export default function Demo({ active = true }: DemoProps) {
  return (
    <div className="ck-sync">
      <section className="ck-sync-section">
        <div className="ck-sync-words">
          <h2>Synced staff list <span>SCIM</span><br /> keeps access right</h2>
          <p>People get in and lose access straight from the list their company keeps. When someone leaves, they are out of your app too. No old accounts, no clearing up by hand.</p>
          <a href="#guide" onClick={(e) => e.preventDefault()}>Read how the lists stay in sync<span aria-hidden="true">{[0, 1].map((i) => <svg key={i} viewBox="0 0 10 10" width="10" height="10"><path d="m7.250 5-3.500-2.250v4.500z" fill="currentColor" stroke="currentColor" strokeWidth="1.500" strokeLinejoin="round" /></svg>)}</span></a>
        </div>
        <Stage active={active} />
      </section>
    </div>
  )
}
