import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import type { DemoProps } from '../../shell/registry'
import { useAutoplay } from '../../shell/useAutoplay'
import { Stack, type Status } from './Stack'
import './connect-sources.css'

/**
 * CONNECT SOURCES
 * Four places with knowledge, and a drawing that shows how much of it has arrived. Connect a row and follow it up there.
 *
 * HOW IT WORKS
 * 1. The drawing is the status. Each row owns one corner icon. Its line runs into the stack when you press
 *    Connect, so you see at once that something left and where it went.
 * 2. Everything in the drawing exists from the start, only pale. Waking up is a change of line colour plus fine details
 *    that fade in. Nothing is added, so nothing jumps.
 * 3. There is one number per row, from 0 to 1. The percentage, the thin line under the row and the counters in the header and
 *    footer are all worked out from it, so they can never disagree. Four rows can run together.
 * 4. The number runs fast first and slow at the end, which makes a wait of 2.6 seconds feel shorter.
 * 5. While something is indexing the three layers breathe and small dots travel along the lines. Each source that is
 *    done lets the layers sink a little closer together.
 * 6. The last state of a row is also its way back: point at "Connected" and the chip offers "Disconnect".
 *
 * Read from the video: the line arrives about 500ms after the click, the stack is dark by then. One source takes about
 * 2.6s. The message at the bottom rises in about 250ms and stays a little over 3s.
 * Reduced motion: nothing travels or breathes, colours change by a short fade, the numbers still count.
 * Differs from the original: the video is small, so the fine art on the stack, the icons and most of the words are mine.
 * The chip in the last row at 16s is read as "Disconnect" under the pointer. The upload button, the two header icons
 * and the numbers behind them do nothing.
 */

const SOURCES: { name: string; about: string; chunks: number; icon: ReactNode }[] = [
  { name: 'Docs site', about: 'docs.example.com · crawled daily', chunks: 1284, icon: <><circle cx="8" cy="8" r="5.6" /><path d="M2.4 8h11.2M8 2.4c-3.6 3.6-3.6 7.6 0 11.2M8 2.4c3.6 3.6 3.6 7.6 0 11.2" /></> },
  { name: 'Code repository', about: 'main branch · README + /docs', chunks: 962, icon: <path d="M5.4 4.6 2 8l3.4 3.4M10.6 4.6 14 8l-3.4 3.4M9 3.4 7 12.6" /> },
  { name: 'Help center', about: '182 published articles · synced', chunks: 1731, icon: <><circle cx="8" cy="8" r="5.6" /><circle cx="8" cy="8" r="2.2" /><path d="m4 4 2.4 2.4M12 4 9.6 6.4M4 12l2.4-2.4M12 12 9.6 9.6" /></> },
  { name: 'Meeting notes', about: 'Drive / Product / Notes · nightly', chunks: 318, icon: <><path d="M3.6 2.4h6.2l2.6 2.6v8.6H3.6z" /><path d="M6 7.4h4M6 10.2h4" /></> },
]
const TAKES = 2600
const eased = (t: number) => 1 - (1 - t) ** 2
const num = (n: number) => n.toLocaleString('en-US')
const many = (n: number, word: string) => `${num(n)} ${word}${n === 1 ? '' : 's'}`
const OFF: Status[] = ['off', 'off', 'off', 'off'], ZERO = [0, 0, 0, 0]

export default function Demo({ active = true, autoplay }: DemoProps) {
  const still = !!useReducedMotion()
  const [status, setStatus] = useState(OFF)
  const [part, setPart] = useState(ZERO) // how much of each row is in, 0 to 1 in time
  const [toast, setToast] = useState<{ id: number; text: string } | null>(null)
  const running = useRef([...ZERO])
  const toasts = useRef(0)
  const busy = status.includes('busy')

  // One clock for every running row. It adds only the time that passed, so it can pause and go on.
  useEffect(() => {
    if (!busy || !active) return
    let frame = 0, last = performance.now()
    const tick = (now: number) => {
      const add = Math.min(64, now - last) / TAKES; last = now
      const done: number[] = []
      status.forEach((s, i) => {
        if (s !== 'busy') return
        running.current[i] = Math.min(1, running.current[i] + add)
        if (running.current[i] === 1) done.push(i)
      })
      setPart([...running.current])
      if (done.length) {
        setStatus((all) => all.map((s, i) => (done.includes(i) && s === 'busy' ? 'on' : s)))
        const i = done[done.length - 1]
        setToast({ id: ++toasts.current, text: `${SOURCES[i].name} connected · ${num(SOURCES[i].chunks)} chunks` })
      } else frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [busy, active, status])

  useEffect(() => {
    if (!toast) return
    const t = setTimeout(() => setToast(null), 3200)
    return () => clearTimeout(t)
  }, [toast])

  const put = (i: number, s: Status) => {
    running.current[i] = 0
    setPart([...running.current])
    setStatus((all) => all.map((old, k) => (k === i ? s : old)))
  }
  const connect = (i: number) => { if (status[i] === 'off') put(i, 'busy') }
  const press = (i: number) => (status[i] === 'on' ? put(i, 'off') : connect(i))
  const reset = () => { running.current = [...ZERO]; setPart(ZERO); setStatus(OFF); setToast(null) }
  const next = status.indexOf('off')

  const play = useRef({ connect, reset })
  useEffect(() => { play.current = { connect, reset } })
  useAutoplay(autoplay, async ({ wait }) => {
    play.current.reset(); await wait(700)
    for (const i of [0, 1, 2, 3]) { play.current.connect(i); await wait(i === 1 ? 900 : 2000) }
    await wait(3000)
  })

  const on = status.filter((s) => s === 'on').length, working = status.filter((s) => s === 'busy').length
  const chunks = SOURCES.reduce((sum, s, i) => sum + Math.round(s.chunks * (status[i] === 'on' ? 1 : eased(part[i]))), 0)
  const [title, text] = working ? [`Indexing ${many(working, 'source')}`, 'The assistant is reading, chunking and embedding the content. It can answer as soon as the first source is in.']
    : on === 4 ? ['Your knowledge is ready', 'Everything you connected is indexed and kept in sync. Answers will link back to the page they came from.']
      : on ? [`${many(on, 'source')} connected`, 'Answers can now cite what you have connected. Add the rest to cover what your team already wrote.']
        : ['Nothing indexed yet', 'Connect a source or upload a file. The assistant reads, chunks and embeds it, so answers can cite your own content.']

  return (
    <div className="connect-sources">
      <div className="connect-sources-guides">
        <section className="connect-sources-panel" aria-label="Knowledge base">
          <header><h2>Knowledge base</h2><span>Support agent</span><output className="connect-sources-count">{many(chunks, 'chunk')}</output>
            <svg width="44" height="14" viewBox="0 0 44 14" aria-hidden><path d="M8.2 2H12v3.8M5.8 12H2V8.2M12 2 8 6M2 12l4-4M33 3l8 8M41 3l-8 8" /></svg>
          </header>

          <div className="connect-sources-card">
            <div className="connect-sources-picture"><Stack status={status} /></div>
            <div className="connect-sources-words" aria-live="polite">
              <motion.div key={title} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.3, ease: 'easeOut' }}><h3>{title}</h3><p>{text}</p></motion.div>
            </div>
            <div className="connect-sources-actions">
              <button type="button" className="connect-sources-main" aria-disabled={next < 0} onClick={() => next >= 0 && connect(next)}><svg width="13" height="13" viewBox="0 0 13 13" aria-hidden><path d="M5.4 7.6 7.6 5.4M5.8 3.6l1.5-1.5a2.6 2.6 0 0 1 3.6 3.6L9.4 7.2M7.2 9.4l-1.5 1.5a2.6 2.6 0 0 1-3.6-3.6l1.5-1.5" /></svg>Connect source</button>
              <button type="button" className="connect-sources-plain"><svg width="13" height="13" viewBox="0 0 13 13" aria-hidden><path d="M6.5 8.6V2M4 4.4 6.5 2 9 4.4M2 8.6V11h9V8.6" /></svg>Upload file</button>
            </div>
          </div>

          <ul className="connect-sources-card connect-sources-list">
            {SOURCES.map((s, i) => {
              const now = status[i], p = eased(part[i])
              return (
                <li key={s.name} data-status={now} style={{ '--p': p } as CSSProperties}>
                  <span className="connect-sources-tile"><svg width="16" height="16" viewBox="0 0 16 16" aria-hidden>{s.icon}</svg></span>
                  <div><b>{s.name}</b><small>{s.about}</small></div>
                  {now !== 'off' && <span className="connect-sources-note">{now === 'busy' ? `${Math.round(p * 100)}%` : many(s.chunks, 'chunk')}</span>}
                  <button type="button" className="connect-sources-chip" data-status={now} aria-disabled={now === 'busy'}
                    aria-label={now === 'off' ? `Connect ${s.name}` : now === 'busy' ? `${s.name} is indexing` : `${s.name} is connected. Disconnect`} onClick={() => press(i)}>
                    {now === 'off' ? 'Connect' : <span key={now}><i />{now === 'busy' ? 'Indexing' : 'Connected'}</span>}
                    {now === 'on' && <em><svg width="8" height="8" viewBox="0 0 8 8" aria-hidden><path d="m1 1 6 6M7 1 1 7" /></svg>Disconnect</em>}
                  </button>
                </li>
              )
            })}
          </ul>

          <footer data-dark={on + working > 0}>
            <p>{many(on, 'source')}<i>·</i>{many(chunks, 'chunk')}<i>·</i>{working ? 'Indexing' : on ? 'Up to date' : 'Not indexed yet'}</p>
            <button type="button" className="connect-sources-plain" onClick={reset}><svg width="12" height="12" viewBox="0 0 12 12" aria-hidden><path d="M2 2v3h3M2.3 5A4.2 4.2 0 1 1 2 7.4" /></svg>Reset</button>
          </footer>
        </section>
      </div>

      <div className="connect-sources-toast" role="status">
        <AnimatePresence>
          {toast && (
            <motion.p key={toast.id} initial={{ opacity: 0, y: still ? 0 : 14 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, transition: { duration: 0.18 } }} transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}>
              <svg width="11" height="11" viewBox="0 0 11 11" aria-hidden><path d="m2 5.8 2.4 2.4L9 3.2" /></svg>{toast.text}
            </motion.p>
          )}
        </AnimatePresence>
      </div>
    </div>
  )
}
