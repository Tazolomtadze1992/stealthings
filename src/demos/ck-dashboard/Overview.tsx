import { useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { Icon } from './parts'

/** Twelve weeks: new, reactivated, retained, and what was lost: retained, reactivated, new. */
const WEEKS = [
  [285, 769, 3931, 528, 322, 118],
  [304, 815, 4231, 545, 301, 109],
  [310, 849, 4220, 540, 333, 115],
  [299, 876, 4148, 539, 362, 103],
  [325, 806, 4346, 553, 305, 105],
  [334, 827, 4522, 603, 352, 109],
  [330, 848, 4438, 693, 423, 122],
  [314, 819, 4230, 623, 384, 117],
  [334, 871, 4338, 690, 427, 139],
  [331, 885, 4511, 717, 433, 143],
  [236, 835, 4928, 1115, 445, 121],
  [276, 877, 5049, 900, 365, 101],
]
const DAYS = ['March 2nd', 'March 9th', 'March 16th', 'March 23rd', 'March 30th', 'April 6th', 'April 13th', 'April 20th', 'April 27th', 'May 4th', 'May 11th', 'May 18th']
const NAMES = ['New', 'Reactivated', 'Retained', 'Retained churned', 'Reactivated churned', 'New churned']
const INKS = ['#ccc8ff', '#9280ff', '#6c47ff', '#232328', '#90909d', '#c7c7cf']
const LINE = 70.65, UNIT = LINE / 2000 // two thousand people are 70.65px high
const n = (v: number) => v.toLocaleString('en-US')
export type Over = { week: number; lost: boolean } | null

/** The chart. Pointing at a column opens a card, pressing it keeps that week: the row of numbers changes and the others fade. */
export function Overview({ demo, demoPick }: { demo?: Over; demoPick?: number | null }) {
  const [own, setOwn] = useState<Over>(null), [ownPick, setPick] = useState<number | null>(null)
  const over = own ?? demo ?? null, pick = ownPick ?? demoPick ?? null
  const week = WEEKS[pick ?? WEEKS.length - 1], day = `Week of ${DAYS[pick ?? DAYS.length - 1]}`
  const sum = (w: number[], lost = false) => (lost ? w[3] + w[4] + w[5] : w[0] + w[1] + w[2])
  const card = over && { ...over, title: `Week of ${DAYS[over.week]}, 2026`, total: sum(WEEKS[over.week], over.lost), rows: over.lost ? [3, 4, 5] : [0, 1, 2], left: over.week < 6 }
  return (
    <div className="ck-dash-overview">
      <div className="ck-dash-top"><h3>Overview</h3><b>Date Range</b><span className="ck-dash-pick">Last 3 months<Icon name="down" size={18} /></span><b>Interval</b><span className="ck-dash-pick">Weekly<Icon name="down" size={18} /></span><span className="ck-dash-two"><i>Users</i><i>Orgs</i></span></div>
      <div className="ck-dash-panel">
        <div className="ck-dash-stats">
          {[['Active this week', sum(week)], ['New this week', week[0]], ['Reactivated this week', week[1]], ['Retained this week', week[2]]].map(([label, value]) => (
            <div key={label}><span>{label}<Icon name="info" size={15} /></span><b>{n(value as number)}</b><small>{day}</small></div>
          ))}
        </div>
        <div className="ck-dash-chart">
          <div className="ck-dash-legend">{NAMES.map((name, i) => <span key={name}><i style={{ background: INKS[i] }} />{name}</span>)}</div>
          <div className="ck-dash-plot" onPointerLeave={() => setOwn(null)}>
            {['8k', '6k', '4k', '2k', '0', '-2k'].map((label, i) => <div key={label} className="ck-dash-rule" data-zero={i === 4} style={{ top: i * LINE }}><span>{label}</span></div>)}
            {WEEKS.map((w, i) => (
              <button key={i} type="button" className="ck-dash-week" aria-pressed={ownPick === i} aria-label={`Week of ${DAYS[i]}: ${n(sum(w))} active, ${n(sum(w, true))} lost`} data-over={over?.week === i}
                onPointerMove={(e) => { if (e.pointerType === 'touch') return; const r = e.currentTarget.getBoundingClientRect(), lost = (e.clientY - r.top) / r.height > 0.8; if (own?.week !== i || own.lost !== lost) setOwn({ week: i, lost }) }}
                onFocus={(e) => e.currentTarget.matches(':focus-visible') && setOwn({ week: i, lost: false })} onBlur={() => setOwn(null)} onClick={() => setPick(ownPick === i ? null : i)}>
                <span className="ck-dash-bar" data-dim={pick !== null && pick !== i}>{[0, 1, 2].map((k) => <i key={k} style={{ height: w[k] * UNIT - 1.500, background: INKS[k] }} />)}</span>
                <span className="ck-dash-bar is-lost" data-dim={pick !== null}>{[3, 4, 5].map((k) => <i key={k} style={{ height: w[k] * UNIT - 1.500, background: INKS[k] }} />)}</span>
                <small>{DAYS[i].slice(0, 3)} {DAYS[i].match(/\d+/)}</small>
              </button>
            ))}
            <AnimatePresence>
              {card && (
                <motion.div key={card.week} className="ck-dash-tip" style={card.left ? { left: (card.week + 1) * 80.6 } : { right: (12 - card.week) * 80.6 }} aria-hidden="true"
                  initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.9 }} transition={{ type: 'spring', stiffness: 400, damping: 25 }}>
                  <b>{card.title}</b>
                  <p>{card.lost ? 'Total churned users' : 'Total active users'}<em>{card.lost && '-'}{n(card.total)}</em></p>
                  {card.rows.map((k) => <span key={k}><i style={{ background: INKS[k] }} />{NAMES[k]}<em>{card.lost && '-'}{n(WEEKS[card.week][k])}</em></span>)}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>
    </div>
  )
}
