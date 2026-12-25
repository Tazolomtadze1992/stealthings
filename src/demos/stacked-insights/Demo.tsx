import { useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import type { DemoProps } from '../../shell/registry'
import { useAutoplay } from '../../shell/useAutoplay'
import { DAYS, dayName, PROMPTS, SITES, SOURCES } from './data'
import './stacked-insights.css'

/**
 * STACKED BARS WITH A READING
 * An analytics page in one block: a two-way switch, a big number, 28 stacked bars and a table whose rows open.
 *
 * HOW IT WORKS
 * 1. Pointing at a day does not change the bar itself. The other bars go to half strength, so the one you read stays
 *    as it was. A thin track above it shows how much was possible that day.
 * 2. The reading card keeps its place next to the bar and slides from day to day, while its numbers swap at once.
 *    When you come in from outside it fades in where it belongs and does not fly in from the last day.
 * 3. The switch is two rows of the same buttons on top of each other, grey and white. Only a window in the white one
 *    moves. That is why the letters turn dark exactly where the white pill is.
 * 4. The big number is a row of columns. Only a column whose character changes rolls, so 53% to 534 moves one place.
 * 5. Pointing at a source below the chart turns the other two colours into dark grey, in all bars at once.
 * 6. One prompt is open at a time. Its part grows, then three small bars fill one after the other, 0.08s apart.
 *
 * Read from the original: switch and number about 0.4s, row opens in about 0.35s, small bars full after about 0.6s.
 * Differs from the original: flat, without its moving camera. Made-up source names and marks, Inter instead of its
 * font, and the arrow keys on the chart.
 */

const TOP = 36, AVG = 534 / 28
const Arrow = () => <svg className="stacked-insights-arrow" width="9" height="9" viewBox="0 0 9 9" fill="none" stroke="currentColor" strokeWidth="1.2" aria-hidden="true"><path d="M1.5 7.5l6-6M3 1.5h4.5V6" /></svg>
const MARKS = ['M6 .8a5.2 5.2 0 1 0 0 10.4A5.2 5.2 0 0 0 6 .8zm0 3a2.2 2.2 0 1 1 0 4.4 2.2 2.2 0 0 1 0-4.4z', 'M6 .6l1.3 3 3-1.3-1.3 3L11.4 6 9 7.3l1.3 3-3-1.3L6 11.4 4.7 9l-3 1.3L3 7.3.6 6 3 5.3l-1.3-3 3 1.3z', 'M6 .6L11.4 6 6 11.4.6 6z']
const Mark = ({ k }: { k: number }) => <svg width="12" height="12" viewBox="0 0 12 12" fillRule="evenodd" fill={`var(--insights-${k})`} aria-hidden="true"><path d={MARKS[k]} /></svg>

/** Two options with one sliding window. `at` is the chosen one. */
function Switch({ label, options, at, onPick, icons }: { label: string; options: string[]; at: number; onPick: (i: number) => void; icons?: string[] }) {
  const face = (o: string, i: number) => <>{icons && <svg width="13" height="13" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={icons[i]} /></svg>}{o}</>
  return (
    <div className="stacked-insights-switch" data-icons={!!icons} data-at={at} role="radiogroup" aria-label={label}
      onKeyDown={(e) => { if (!e.key.startsWith('Arrow')) return; e.preventDefault(); onPick(1 - at); (e.currentTarget.children[1 - at] as HTMLElement).focus() }}>
      {options.map((o, i) => <button key={o} type="button" role="radio" aria-checked={i === at} tabIndex={i === at ? 0 : -1} onClick={() => onPick(i)}>{face(o, i)}</button>)}
      <div className="stacked-insights-window" aria-hidden="true">{options.map((o, i) => <span key={o}>{face(o, i)}</span>)}</div>
    </div>
  )
}

/** A number whose changed characters roll up, one column at a time. */
function Roll({ text, still }: { text: string; still: boolean }) {
  return (
    <span className="stacked-insights-roll" aria-hidden="true">
      {[...text].map((c, i) => (
        <span key={i} className="stacked-insights-digit"><AnimatePresence initial={false}>
          <motion.span key={c} initial={{ y: still ? 0 : '85%', opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: still ? 0 : '-85%', opacity: 0 }} transition={{ duration: still ? 0.12 : 0.36, delay: still ? 0 : i * 0.03, ease: [0.3, 0.7, 0.2, 1] }}>{c}</motion.span>
        </AnimatePresence></span>
      ))}
    </span>
  )
}

export default function Demo({ autoplay = false }: DemoProps) {
  const still = !!useReducedMotion()
  const [mode, setMode] = useState(0) // 0 visibility, 1 mentions
  const [light, setLight] = useState(false)
  const [menu, setMenu] = useState(false)
  const [day, setDay] = useState({ i: 27, on: false, jump: true }) // `jump`: just came in, so no sliding
  const [source, setSource] = useState(-1)
  const [row, setRow] = useState(-1)

  const point = (i: number) => setDay((d) => (d.on && d.i === i ? d : { i, on: true, jump: !d.on }))
  const leave = () => setDay((d) => ({ ...d, on: false }))
  const onMove = (e: PointerEvent<HTMLDivElement>) => {
    const b = e.currentTarget.getBoundingClientRect()
    point(Math.min(27, Math.max(0, Math.floor(((e.clientX - b.left) / b.width) * 28))))
  }
  const onKey = (e: KeyboardEvent) => {
    const to = { ArrowRight: day.i + 1, ArrowLeft: day.i - 1, Home: 0, End: 27 }[e.key]
    if (to === undefined) return
    e.preventDefault(); point(Math.min(27, Math.max(0, to)))
  }
  useAutoplay(autoplay, async ({ wait }) => {
    setMode(0); setRow(-1); await wait(700)
    for (const i of [18, 19, 20, 22, 24, 26, 27]) { point(i); await wait(260) }
    await wait(700); leave(); await wait(300); setMode(1); await wait(900); setSource(1); await wait(800); setSource(-1); setLight(true); await wait(500); setRow(0); await wait(1700); setRow(-1); await wait(500); setLight(false); await wait(300)
  })

  const d = DAYS[day.i], sum = d[0] + d[1] + d[2], mentions = mode === 1
  const axis = mentions ? ['36', '27', '9', '0'] : ['100%', '75%', '25%', '0%']
  return (
    <div className="stacked-insights" data-theme={light ? 'light' : 'dark'}>
      <header className="stacked-insights-head">
        <span className="stacked-insights-brand"><svg width="13" height="13" viewBox="0 0 13 13" aria-hidden="true"><path fill="currentColor" d="M2 0h9a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H2a2 2 0 0 1-2-2V2a2 2 0 0 1 2-2zm1.5 3.5v6h2.5v-6zm4 0v3h2v-3z" fillRule="evenodd" /></svg>Overview</span>
        <span>Folio</span><span className="stacked-insights-push">Prompts</span><span>AI Answers <Arrow /></span>
        <div className="stacked-insights-more" onKeyDown={(e) => e.key === 'Escape' && setMenu(false)} onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && setMenu(false)}>
          <button type="button" aria-label="Appearance" aria-expanded={menu} onClick={() => setMenu(!menu)}><svg width="14" height="14" viewBox="0 0 14 14" fill="currentColor" aria-hidden="true"><circle cx="2.5" cy="7" r="1.2" /><circle cx="7" cy="7" r="1.2" /><circle cx="11.5" cy="7" r="1.2" /></svg></button>
          <div className="stacked-insights-menu" data-open={menu} inert={!menu} tabIndex={-1}>
            <b>Appearance</b>
            <Switch label="Appearance" options={['Light', 'Dark']} at={light ? 0 : 1} onPick={(i) => setLight(i === 0)} icons={['M7 4.2a2.8 2.8 0 1 0 0 5.6 2.8 2.8 0 0 0 0-5.6zM7 .8v1M7 12.2v1M.8 7h1M12.2 7h1M2.6 2.6l.7.7M10.7 10.7l.7.7M11.4 2.6l-.7.7M3.3 10.7l-.7.7', 'M11.8 8.6A5.2 5.2 0 0 1 5.4 2.2a5.2 5.2 0 1 0 6.4 6.4z']} />
          </div>
        </div>
      </header>

      <div className="stacked-insights-body">
        <h2>Insights</h2>
        <div className="stacked-insights-bar"><Switch label="Show" options={['Visibility', 'Mentions']} at={mode} onPick={setMode} /><span className="stacked-insights-range">28 days <svg width="8" height="8" viewBox="0 0 8 8" fill="none" stroke="currentColor" strokeWidth="1.3" aria-hidden="true"><path d="M1.5 2.8L4 5.3l2.5-2.5" /></svg></span></div>
        <p className="stacked-insights-big"><span className="stacked-insights-sr" role="status">{mentions ? '534 mentions' : '53% visibility'}</span><Roll text={mentions ? '534' : '53%'} still={still} /></p>
        <p className="stacked-insights-sub"><span key={mode}>{mentions ? 'Brand mentions' : 'Brand visibility'} · <em><Arrow /> {mentions ? '79' : '7.8 pts'}</em></span> vs. previous 28 days</p>

        <div className="stacked-insights-chart">
          <div className="stacked-insights-plot" data-on={day.on} data-source={source} data-jump={day.jump} style={{ '--at': `${((day.i + 0.5) / 28) * 100}%` } as CSSProperties}
            role="slider" tabIndex={0} aria-label="Day" aria-valuemin={1} aria-valuemax={28} aria-valuenow={day.i + 1} aria-valuetext={`${dayName(day.i)}: ${sum} of 36. ${SOURCES.map((s, k) => `${s.name} ${d[k]}`).join(', ')}`}
            onPointerMove={onMove} onPointerDown={onMove} onPointerLeave={leave} onPointerCancel={leave} onKeyDown={onKey} onFocus={(e) => e.currentTarget.matches(':focus-visible') && point(day.i)} onBlur={leave}>
            {[36, 27, 9, 0].map((v) => <i key={v} style={{ bottom: `${(v / TOP) * 100}%` }} />)}<i data-avg="" style={{ bottom: `${(AVG / TOP) * 100}%` }} />
            <div className="stacked-insights-slide"><div className="stacked-insights-track" /></div>
            {DAYS.map((v, i) => (
              <div key={i} className="stacked-insights-col" data-me={i === day.i}>{[2, 1, 0].map((k) => <span key={k} data-k={k} style={{ height: `${(v[k] / TOP) * 100}%`, background: `var(--insights-${k})` }} />)}</div>
            ))}
            <div className="stacked-insights-slide"><div className="stacked-insights-card" data-side={day.i < 8 ? 'right' : 'left'} aria-hidden="true">
              <p>{dayName(day.i)}<b>{sum} of 36</b></p>
              {SOURCES.map((s, k) => <p key={s.name}><i style={{ background: `var(--insights-${k})` }} />{s.name}<b>{d[k]} of 12</b></p>)}
            </div></div>
          </div>
          <div className="stacked-insights-axis" aria-hidden="true">{[36, 27, 9, 0].map((v, n) => <span key={v} style={{ bottom: `${(v / TOP) * 100}%` }}>{axis[n]}</span>)}<span data-avg="" style={{ bottom: `${(AVG / TOP) * 100}%` }}>Avg {mentions ? '19.1' : '53%'}</span></div>
          <div className="stacked-insights-days" aria-hidden="true">{[0, 4, 8, 12, 16, 20, 24, 27].map((i) => <span key={i} style={{ left: `${((i + 0.5) / 28) * 100}%` }}>{dayName(i)}</span>)}</div>
        </div>

        <div className="stacked-insights-sources">
          {SOURCES.map((s, k) => (
            <button key={s.name} type="button" style={{ '--tint': `var(--insights-${k})` } as CSSProperties} aria-label={`${s.name}: ${s.share}, ${s.count} mentions. Highlight in the chart`} aria-pressed={source === k}
              onPointerEnter={(e) => e.pointerType === 'mouse' && setSource(k)} onPointerLeave={(e) => e.pointerType === 'mouse' && setSource(-1)} onFocus={(e) => e.currentTarget.matches(':focus-visible') && setSource(k)} onBlur={() => setSource(-1)} onClick={(e) => !(e.nativeEvent instanceof window.PointerEvent && e.nativeEvent.pointerType === 'mouse') && setSource(source === k ? -1 : k)}>
              <span><Mark k={k} />{s.name}</span><b>{s.share}</b> <small>{s.count} mentions</small>
            </button>
          ))}
        </div>

        <div className="stacked-insights-tables">
          <section>
            <h3>Prompt changes<span>All prompts <Arrow /></span></h3>
            <div className="stacked-insights-cols"><span>Prompt</span><span>Visibility</span><span>Change</span></div>
            {PROMPTS.map((p, i) => (
              <div key={p.q} className="stacked-insights-row" data-open={i === row}>
                <button type="button" aria-expanded={i === row} onClick={() => setRow(i === row ? -1 : i)}><span>{p.q}</span><span>{p.share}</span><em><Arrow /> {p.up}</em>
                  <svg width="8" height="8" viewBox="0 0 8 8" fill="none" stroke="currentColor" strokeWidth="1.2" aria-hidden="true"><path d="M2.8 1.5L5.3 4 2.8 6.5" /></svg></button>
                <div className="stacked-insights-fold" inert={i !== row}><div><div className="stacked-insights-detail">
                  <p>{p.of[0] + p.of[1] + p.of[2]} of 84 answers mentioned Folio<span>View answers <Arrow /></span></p>
                  <ul>{SOURCES.map((s, k) => <li key={s.name} style={{ '--k': k } as CSSProperties}><span><Mark k={k} />{s.name}<b>{p.of[k]} of 28</b></span><i><i style={{ '--fill': p.of[k] / 28, background: `var(--insights-${k})` } as CSSProperties} /></i></li>)}</ul>
                </div></div></div>
              </div>
            ))}
          </section>
          <section>
            <h3>Top sources</h3>
            <div className="stacked-insights-cols"><span>Source</span><span>Mentions</span></div>
            {SITES.map((s) => <div key={s.name} className="stacked-insights-site"><svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true"><rect width="20" height="20" rx="5" fill={s.tint} /><path d={s.d} fill="#fff" fillRule="evenodd" /></svg>{s.name}<small>{s.url}</small><b>{s.n}</b></div>)}
          </section>
        </div>
      </div>
    </div>
  )
}
