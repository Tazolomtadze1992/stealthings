import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import type { DemoProps } from '../../shell/registry'
import { useAutoplay } from '../../shell/useAutoplay'
import { playDots } from './dots'
import { Overview, type Over } from './Overview'
import { Face, Icon } from './parts'
import { Rules, Sso, Users } from './Screens'
import './ck-dashboard.css'

/**
 * FOUR LINES, FOUR SCREENS
 * Four things a dashboard can do, as a list. Press one and the window beside it shows that screen, already busy.
 *
 * HOW IT WORKS
 * 1. One window stays, only its page changes: the old page fades out while the new one fades in (0.2s). The top menu in the window
 *    follows along. The colour of the pressed line and its icon change at the same time.
 * 2. The first screen can be used. Point at a column: a card with that week's numbers opens beside it (stiffness 400, damping 25). Point
 *    at the lowest fifth and it shows the people who left. Press a column: the row of numbers takes that week, everything else fades to
 *    40%. Press again to go back.
 * 3. The other three play a short story once: wait 1s, a hand moves in 0.6s to the right spot, presses (shrinks to 85% and back), and
 *    something opens. A person's page, a dialog, or a menu and then a panel from the right (0.3s). Then they rest. Pressing the line of
 *    another screen starts that story from the beginning.
 * 4. The window is drawn 1088px wide and shrunk as a whole to the space there is. So the small text stays in proportion at any width.
 * 5. Behind it lies a soft cyan and violet light and a field of twinkling dots that fades at the edges.
 *
 * Sizes, colours, texts' sizes, positions of the hand and all times are measured on the live site.
 * Differs from the original: every name, company, logo, number and portrait is made up, the icons are redrawn, and in this gallery the
 * lines take turns by themselves while the tile is pointed at. On the site you press them yourself.
 */
const LINES = [
  { icon: 'chart', text: 'Track new sign-ups, activity and retention', tab: 0 },
  { icon: 'people', text: 'Manage user sessions', tab: 1 },
  { icon: 'shield', text: 'Configure fraud protections', tab: 4 },
  { icon: 'key', text: 'Easily set up SAML & OIDC', tab: 4 },
]
const TABS = ['Overview', 'Users', 'Organizations', 'Billing', 'Configure']
const DOTS = { colors: ['rgb(58 212 253)', 'rgb(98 72 246)'], opacities: [0.4, 0.4, 0.4, 0.4, 0.5, 0.5, 0.6, 0.6, 0.6, 0.8], gap: 2, dot: 1 }

export default function Demo({ active = true, autoplay = false }: DemoProps) {
  const [at, setAt] = useState(0), [over, setOver] = useState<Over>(null), [pick, setPick] = useState<number | null>(null)
  const canvas = useRef<HTMLCanvasElement>(null), still = !!useReducedMotion()
  useEffect(() => (active ? playDots(canvas.current!, { ...DOTS, still }) : undefined), [active, still])
  useAutoplay(autoplay, async ({ wait }) => {
    setAt(0); setPick(null); await wait(600)
    for (const week of [2, 3, 4]) { setOver({ week, lost: false }); await wait(700) }
    setPick(4); await wait(700); setOver(null); await wait(700); setPick(null)
    setAt(1); await wait(4200); setAt(2); await wait(4000); setAt(3); await wait(7000)
  })
  const showing = autoplay ? { over, pick } : { over: null, pick: null }
  return (
    <section className="ck-dashboard">
      <div className="ck-dash-page">
        <div className="ck-dash-left">
          <h2>Do more with your dashboard</h2>
          <p><strong>Easily configure and manage</strong> your authentication flow with the Tessera dashboard.</p>
          <div className="ck-dash-lines">
            {LINES.map((l, i) => <button key={l.text} type="button" aria-pressed={at === i} onClick={() => setAt(i)}><span><Icon name={l.icon} size={20} /></span>{l.text}</button>)}
          </div>
        </div>
        <div className="ck-dash-right">
          <canvas ref={canvas} className="ck-dash-dots" aria-hidden="true" /><div className="ck-dash-glow" />
          <div className="ck-dash-window" role="group" aria-label={`Picture of the dashboard: ${LINES[at].text}`}>
            <div className="ck-dash-real">
              <div className="ck-dash-bar0"><i /><i /><i /><span>dashboard.tessera.example</span></div>
              <div className="ck-dash-crumbs"><svg viewBox="0 0 18 18" width="18" height="18" aria-hidden="true"><rect width="18" height="18" rx="6" fill="#6c47ff" /><path d="M5 5h3.500v3.500H5zM9.500 5H13v3.500H9.500zM5 9.500h3.500V13H5z" fill="#fff" stroke="#fff" strokeLinejoin="round" /></svg>Northlane Studio<Icon name="both" /><s>/</s>Fernbox<Icon name="both" /><s>/</s><u />Production<Icon name="both" /><Face size={22} /></div>
              <div className="ck-dash-nav">{TABS.map((t, i) => <span key={t} data-here={LINES[at].tab === i}>{t}</span>)}</div>
              <AnimatePresence initial={false}>
                <motion.div key={at} className="ck-dash-screen" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: still ? 0 : 0.2 }}>
                  {at === 0 ? <Overview demo={showing.over} demoPick={showing.pick} /> : at === 1 ? <Users active={active} /> : at === 2 ? <Rules active={active} /> : <Sso active={active} />}
                </motion.div>
              </AnimatePresence>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
