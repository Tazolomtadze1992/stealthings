import { useEffect, useState, type ReactNode } from 'react'
import { motion, useReducedMotion } from 'motion/react'

/** Small line icons, all on a 16 x 16 board. */
const ART: Record<string, ReactNode> = {
  chart: <><path d="m2.500 11.500 3-3.500 2.700 2 4-5.500" /><g fill="currentColor" stroke="none"><circle cx="2.500" cy="11.500" r="1.300" /><circle cx="5.500" cy="8" r="1.300" /><circle cx="8.200" cy="10" r="1.300" /><circle cx="12.200" cy="4.500" r="1.300" /></g><path d="M12.500 9.500v3M11 11h3" strokeWidth="1.100" /></>,
  people: <><circle cx="5.500" cy="5.500" r="2.300" /><path d="M1.700 13c.2-2.600 1.500-3.800 3.800-3.800M8 13v-2.500h6V13zM9.500 10.300V9.200a1.500 1.500 0 0 1 3 0v1.100M9.800 3.300c1.300.3 2 1.200 2 2.400" /></>,
  shield: <><path d="M8 1.800 13.200 3.700V8c0 2.900-1.900 5.100-5.200 6.200C4.700 13.100 2.800 10.900 2.800 8V3.700Z" /><path d="m6 8 1.500 1.500L10.200 6.500" /></>,
  key: <path d="M1.500 13.500h13M3 13.500v-10l6-1.500v11.500M9 6.500h4v7M5 5.500h2M5 8h2M5 10.500h2" />,
  down: <path d="m4.500 6.300 3.500 3.500 3.500-3.500" />, up: <path d="m4.500 9.700 3.500-3.500 3.500 3.500" />, both: <path d="m5.500 6 2.500-2.500L10.500 6M5.500 10l2.500 2.500 2.500-2.500" strokeWidth="1.200" />,
  info: <><circle cx="8" cy="8" r="5.500" strokeWidth="1.200" /><path d="M8 7.500v3M8 5.300v.1" strokeWidth="1.200" /></>,
  search: <><circle cx="7" cy="7" r="4.200" /><path d="m10.200 10.200 3.300 3.300" /></>, plus: <path d="M8 3.500v9M3.500 8h9" />, close: <path d="m4 4 8 8M12 4l-8 8" />, back: <path d="M13 8H3.500M7 4.500 3.500 8 7 11.500" />,
  filter: <path d="M3 3.500h10L9.500 8v4.500l-3-1.500V8Z" />, dots: <path d="M3.500 8h.1M8 8h.1M12.500 8h.1" strokeWidth="1.800" />,
  gear: <><path d="M8 1.800 13.400 4.900v6.200L8 14.200 2.600 11.100V4.900Z" /><circle cx="8" cy="8" r="1.800" /></>, copy: <><rect x="3" y="3.500" width="10" height="10" rx="1.500" /><path d="M6 2.500h4v2H6z" fill="currentColor" /></>,
  print: <path d="M3.500 11.500V8a4.500 4.500 0 0 1 9 0v3M6 13V8.200a2 2 0 0 1 4 0V13M8 8.500V14" />, card: <path d="M3 5.500 10 3v7.500L3 13ZM10 4.500h3V12l-3-1.500" />, house: <path d="M3 13.500v-11h7v11M10 6.500h3v7H3M5.500 5.500h2M5.500 8.500h2" />,
  bill: <path d="M3 2.500h10v11H3zM6 5.500h4M6 8h4M6 10.500h2" />, guard: <path d="M13 7V4L8 2 3 4v4c0 3 2 5 5 6M10 11l1.500 1.500L14 10" />, door: <path d="M3 13.500h10M4.500 13.500v-11h7v11M9.500 8v.1" />,
  grid: <><circle cx="4.500" cy="4.500" r="1.800" /><circle cx="11.500" cy="4.500" r="1.800" /><circle cx="4.500" cy="11.500" r="1.800" /><circle cx="11.500" cy="11.500" r="1.800" /></>, brush: <path d="M3 2.500h4v11H3zM7 5l3-1.500 3.500 7L7 13.500" />, code: <path d="M5.500 4.500 2 8l3.500 3.500M10.500 4.500 14 8l-3.500 3.500" />, send: <path d="M8 10.500v-8M5 5l3-3 3 3M2.500 9.500v4h11v-4" />,
}
export const Icon = ({ name, size = 16 }: { name: string; size?: number }) => (
  <svg className="ck-dash-icon" viewBox="0 0 16 16" width={size} height={size} fill="none" stroke="currentColor" strokeWidth="1.300" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{ART[name]}</svg>
)
/** A person: a photo if there is one, else a head and shoulders on violet. */
export const Face = ({ size, src }: { size: number; src?: string }) => (
  <span className="ck-dash-face" style={{ width: size, height: size }}>
    {src ? <img src={src} alt="" /> : <svg viewBox="0 0 32 32"><circle cx="16" cy="13" r="5.500" fill="#fff" /><path d="M4 32c.8-7 5.500-10.500 12-10.500S27.200 25 28 32Z" fill="#fff" /></svg>}
  </span>
)

/**
 * A story is a list of moments with a length each. The screen asks which moment it is and looks accordingly.
 * It plays once, stops while the piece is out of view, and jumps to its last picture if the reader asked for less motion.
 */
export function useStory<T extends string>(steps: readonly (readonly [T, number])[], active: boolean) {
  const [at, setAt] = useState(0), still = !!useReducedMotion(), last = steps.length - 1, now = still ? last : at
  useEffect(() => {
    if (!active || now >= last) return
    const t = setTimeout(() => setAt(now + 1), steps[now][1])
    return () => clearTimeout(t)
  }, [active, now, last, steps])
  const name = steps[now][0]
  return { name, still, since: (moment: T) => now >= steps.findIndex(([n]) => n === moment) }
}

/** The hand of the story. `to` counts from the middle of the page, like the original. A press is a quick shrink. */
export function Cursor({ top, to, gone, press }: { top: number; to: [number, number]; gone: boolean; press: boolean }) {
  return (
    <motion.svg className="ck-dash-cursor" style={{ top }} viewBox="0 0 23 23" width="23" height="23" aria-hidden="true" initial={{ x: 40, y: 40, opacity: 1 }}
      animate={{ x: to[0], y: to[1], opacity: gone ? 0 : 1, scale: press ? [1, 0.85, 1] : 1 }}
      transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1], opacity: { duration: 0.2, delay: gone ? 0.4 : 0 }, scale: { duration: 0.3 }, delay: gone ? 0.4 : 0 }}>
      <path d="M4.500 3.300 19 9.800c.9.4.8 1.700-.1 2l-5.400 1.700-2.400 5.300c-.4.9-1.700.8-2-.1L3.200 4.600c-.3-.9.500-1.700 1.300-1.300Z" fill="#111" stroke="#fff" strokeWidth="1.300" />
    </motion.svg>
  )
}

type Row = [icon: string, label: string, kids?: string[]]
const MENU: [string, Row[]][] = [
  ['Configure', [['print', 'User & authentication', ['User & authentication', 'SSO Connections', 'Wallets', 'Multi-factor', 'Access mode', 'Legal']], ['card', 'Sessions', []], ['house', 'Organizations', []], ['bill', 'Billing', []], ['guard', 'Protect', ['Rules', 'Blocklist']], ['door', 'Account portal'], ['grid', 'Features'], ['brush', 'Customization', []], ['code', 'Developers', []]]],
  ['Instance', [['gear', 'Settings'], ['code', 'API Keys'], ['send', 'Updates']]],
  ['Application', [['gear', 'Settings'], ['bill', 'Plan and billing']]],
]
/** The menu on the left of the settings screens. `open` is the unfolded row, `here` the page we are on. */
export const Side = ({ open, here }: { open: string; here: string }) => (
  <div className="ck-dash-side">
    <span className="ck-dash-field is-low"><Icon name="search" size={14} />Search...</span>
    {MENU.map(([title, rows]) => (
      <div key={title}>
        <b>{title}</b>
        {rows.map(([icon, label, kids]) => (
          <div key={label}>
            <span className="ck-dash-item"><Icon name={icon} />{label}{kids && <Icon name={open === label ? 'up' : 'down'} />}</span>
            {open === label && kids?.map((k) => <span key={k} className="ck-dash-item is-kid" data-here={k === here}>{k}</span>)}
          </div>
        ))}
      </div>
    ))}
  </div>
)
