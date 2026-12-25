import { useEffect, useId, useRef, useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import type { DemoProps } from '../../shell/registry'
import { useAutoplay } from '../../shell/useAutoplay'
import { BOARDS, centre, VIEW } from './board'
import { Lens } from './Lens'
import { Live, Still } from './Part'
import './ck-tabs.css'
import './parts.css'

/**
 * ONE BIG SHEET UNDER THE GLASS
 * Four tabs, nine parts of a product, and no picture is ever swapped. All parts lie on one very large sheet. A tab only moves
 * the sheet until its part lies in the middle. So you feel that everything belongs to one product, and you always see from which side you came.
 *
 * HOW IT WORKS
 * 1. The sheet is drawn twice. Below: every part, pale and still (60% strong, soft round mask, thin shadows). On top: only the
 *    part in the middle, sharp and alive. Both move together (board.ts holds the places, 1 second, slow at both ends).
 * 2. When you change, the sharp part fades out at once (0.5s) and the new one fades in 0.3s later, on the same spot where its
 *    pale copy lies. The pale copy fades away at the same time.
 * 3. Each sharp part plays a small film: a list of moments with a length (steps.ts). The arrow takes 0.6s from place to place and
 *    dips to 85% when it clicks. Letters come every 50ms. At the end a band of light wipes the form clean.
 * 4. Behind the sharp part is a soft cyan and violet glow with a fine field of dots.
 * 5. The switch at the bottom belongs to the tab. It leaves downwards (0.2s), then the next one comes up (0.45s). See Lens.tsx.
 *
 * Every film rests while the piece is out of sight, and starts from the top when you come back to a part. On a phone the parts
 * stand still and get their phone shape, as on the site. Reduced motion: the sheet jumps, no film plays.
 * Differs from the original: own words, names and marks, Inter instead of Suisse. The "account" film leaves out the pages where a
 * plan is bought. The parts are real text, not pictures, so they stay sharp at any size.
 */
const TABS: { id: string; title: string; parts: [string, string][] }[] = [
  { id: 'people', title: 'User Authentication', parts: [['signup', 'Sign In & Sign Up'], ['user', 'User Button'], ['profile', 'User Profile']] },
  { id: 'agents', title: 'Agent Authentication', parts: [['consent', '']] },
  { id: 'company', title: 'Enterprise Authentication', parts: [['sso', 'Enterprise SSO'], ['sync', 'Directory Sync']] },
  { id: 'teams', title: 'Multi-tenancy', parts: [['switcher', 'Organizations'], ['invite', 'Members & Invitations'], ['roles', 'Roles & Permissions']] },
]

export default function Demo({ active = true, autoplay = false }: DemoProps) {
  const [tab, setTab] = useState(0), [chosen, setChosen] = useState([0, 0, 0, 0]), name = useId(), calm = useReducedMotion()
  const frame = useRef<HTMLDivElement>(null), [width, setWidth] = useState(1097)
  useEffect(() => { const watch = new ResizeObserver(([e]) => setWidth(Math.round(e.contentRect.width))); watch.observe(frame.current!); return () => watch.disconnect() }, [])

  const phone = width < 730, scale = phone ? Math.min(1, (width * 0.8) / 352) : width < 912 ? 0.875 : width < 1080 ? 0.7 : 0.78
  const tiles = phone ? BOARDS.narrow : BOARDS.wide, view = phone ? VIEW.narrow : VIEW.wide
  const { parts, title } = TABS[tab], part = parts[chosen[tab]][0], spot = centre(tiles, part, view)
  const pick = (i: number) => setChosen((c) => c.map((v, t) => (t === tab ? i : v)))
  const sheet = { transform: `translate(${spot.x}px, ${spot.y}px)` }

  useAutoplay(autoplay, async ({ wait }) => {
    for (let t = 0; t < 4; t++) { setTab(t); setChosen([0, 0, 0, 0]); await wait(t ? 2800 : 3600); if (t === 0) { setChosen([1, 0, 0, 0]); await wait(2200) } }
  })

  return (
    <div className="ck-tabs">
      <section className="ck-tabs-section">
        <div className="ck-tabs-frame">
          <div className="ck-tabs-strip" role="radiogroup" aria-label="Products">
            {TABS.map((t, i) => (
              <label key={t.id} className={`ck-tabs-tab${i === tab ? ' is-on' : ''}`}><input type="radio" name={name} checked={i === tab} onChange={() => setTab(i)} /><i /><span>{t.title}</span></label>
            ))}
          </div>
          <div className="ck-tabs-stage" ref={frame}>
            <div className="ck-tabs-layer is-pale" aria-hidden="true" inert>
              <div className="ck-tabs-window" style={{ width: view, height: VIEW.h, scale }}><div className="ck-tabs-sheet" style={sheet}>
                {tiles.map((t, i) => <div key={`${phone}${i}`} className={`ck-tabs-tile${t.live && t.id === part ? ' is-away' : ''}`} style={{ left: t.x, top: t.y, width: t.design, height: (t.h * t.design) / t.w, scale: t.w / t.design }}><Still id={t.id} phone={phone} /></div>)}
              </div></div>
            </div>
            <div className="ck-tabs-layer" inert role="img" aria-label={`${title}: a part of the product at work`}>
              <div className="ck-tabs-window" style={{ width: view, height: VIEW.h, scale }}><div className="ck-tabs-sheet" style={sheet}>
                <AnimatePresence initial={false}>
                  {tiles.filter((t) => t.live && t.id === part).map((t) => (
                    <motion.div key={`${phone}${t.id}`} className="ck-tabs-tile" style={{ left: t.x, top: t.y, width: t.design, height: (t.h * t.design) / t.w, scale: t.w / t.design }}
                      initial={{ opacity: 0 }} animate={{ opacity: 1, transition: { duration: calm ? 0 : 0.5, delay: calm ? 0 : 0.3 } }} exit={{ opacity: 0, transition: { duration: calm ? 0 : 0.5 } }}>
                      <Live id={t.id} phone={phone} active={active && !calm} />
                    </motion.div>
                  ))}
                </AnimatePresence>
              </div></div>
            </div>
            <div className="ck-tabs-switch">
              <AnimatePresence mode="wait" initial={false}>
                {parts.length > 1 && (
                  <motion.div key={tab} initial={{ opacity: 0, y: calm ? 0 : 10 }} animate={{ opacity: 1, y: 0, transition: { y: { duration: 0.45, ease: [0.22, 1, 0.36, 1] }, opacity: { duration: 0.22, ease: 'linear' } } }} exit={{ opacity: 0, y: calm ? 0 : 10, transition: { duration: 0.2, ease: 'easeIn' } }}>
                    <Lens label={title} options={parts.map((x) => x[1])} value={chosen[tab]} onChange={pick} />
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}
