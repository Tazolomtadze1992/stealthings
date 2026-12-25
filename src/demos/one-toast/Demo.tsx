import { useEffect, useId, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import type { DemoProps } from '../../shell/registry'
import { useAutoplay } from '../../shell/useAutoplay'
import { Backdrop } from './Backdrop'
import './one-toast.css'

/**
 * ONE MESSAGE FOR THREE JOBS
 * Three things load in the background. Before: each shows its own message. After: one message counts them together.
 *
 * HOW IT WORKS
 * 1. Both versions read the same little list of jobs: queued, loading, done or failed. One job runs at a time.
 * 2. After shows a count, "1 of 3 channels done". Who is who waits behind the small i: point at it, tab to it or tap it.
 * 3. Good news is grouped, bad news is not. A failure shows at once, in amber, in the same line, while the rest goes on.
 * 4. Retry appears only when everything else has finished, and it runs only the one that failed.
 * 5. The message stands on its bottom edge. When it needs a line more it grows upwards, and the old and new words
 *    fade through each other with a little blur. Only the part that changed fades: in "1 of 3" that is the 1.
 *
 * The switch below starts the whole thing again, also when you click the side you are already on.
 * Timings read from the video: a job takes about 2.3s, words change in about 250ms, the height in about 300ms.
 * Reduced motion: short fades only, the ring stands still.
 * Differs from the original: neutral channel names, font is Inter. It starts on After, the video starts on Before.
 * The video never shows the moment a job finishes in Before, here its message just leaves. The page behind is redrawn.
 */

const CHANNELS = ['Social', 'Videos', 'Search Ads']
const WORK = 2300
type Job = 'queued' | 'loading' | 'done' | 'failed'
type State = { run: number; jobs: Job[]; retry: boolean; closed: boolean[] }
const SAY: Record<Job, string> = { queued: 'Queued', loading: 'Loading', done: 'Done', failed: 'Failed' }
const fresh = (run: number): State => ({ run, jobs: ['loading', 'queued', 'queued'], retry: false, closed: [false, false, false] })

/** The job that is running ends, the next one starts. Videos fail the first time. */
const advance = (s: State): State => {
  const at = s.jobs.indexOf('loading')
  if (at < 0) return s
  const jobs = [...s.jobs]
  jobs[at] = at === 1 && !s.retry ? 'failed' : 'done'
  const next = jobs.indexOf('queued')
  if (next >= 0) jobs[next] = 'loading'
  return { ...s, jobs }
}

/** Old content fades out, new content fades in on the same spot, and the width follows. */
function Swap({ id, className = '', children }: { id: string | number; className?: string; children: ReactNode }) {
  const still = !!useReducedMotion()
  const box = useRef<HTMLSpanElement>(null), now = useRef<HTMLSpanElement>(null)
  useLayoutEffect(() => {
    const el = now.current!
    const fit = () => { box.current!.style.width = `${el.offsetWidth}px` }
    const watch = new ResizeObserver(fit)
    watch.observe(el); fit()
    return () => watch.disconnect()
  }, [id])
  const gone = { opacity: 0, filter: still ? 'blur(0px)' : 'blur(4px)' }
  return (
    <span ref={box} className={`one-toast-swap ${className}`}>
      <AnimatePresence initial={false}>
        <motion.span key={id} ref={(el) => { if (el) now.current = el }} initial={gone} animate={{ opacity: 1, filter: 'blur(0px)' }} exit={gone} transition={{ duration: 0.25, ease: 'easeOut' }}>{children}</motion.span>
      </AnimatePresence>
    </span>
  )
}

type Sign = 'busy' | 'bad' | 'good'
const SignIcon = ({ kind }: { kind: Sign }) => kind === 'busy'
  ? <span className="one-toast-ring" />
  : <svg className="one-toast-sign" data-kind={kind} viewBox="0 0 14 14"><circle cx="7" cy="7" r="7" /><path d={kind === 'bad' ? 'M7 3.6v4M7 10.2v.1' : 'M4.2 7.2l2 2 3.7-4.1'} /></svg>

function Toast({ sign, title, titleId, sub, retry, onClose }: { sign: Sign; title: string; titleId: string; sub?: ReactNode; retry?: () => void; onClose: () => void }) {
  return (
    <div className="one-toast-card" data-size={`${sub ? 'two' : 'one'}${retry ? '-retry' : ''}`}>
      <span className="one-toast-icon" aria-hidden="true"><Swap id={sign}><SignIcon kind={sign} /></Swap></span>
      <div className="one-toast-title"><Swap id={titleId}>{title}</Swap></div>
      {sub && <div className="one-toast-sub">{sub}</div>}
      <AnimatePresence>
        {retry && <motion.button type="button" className="one-toast-retry" onClick={retry} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }}>Retry</motion.button>}
      </AnimatePresence>
      <button type="button" className="one-toast-close" aria-label="Dismiss" onClick={onClose}><svg viewBox="0 0 10 10" aria-hidden="true"><path d="M1.5 1.5l7 7M8.5 1.5l-7 7" /></svg></button>
    </div>
  )
}

/** The small i and the list behind it. Opens on hover, on keyboard focus and on tap. */
function Details({ jobs, force }: { jobs: Job[]; force: boolean }) {
  const id = useId(), still = !!useReducedMotion()
  const [open, setOpen] = useState(false)
  const show = open || force
  return (
    <span className="one-toast-info" onPointerEnter={(e) => e.pointerType === 'mouse' && setOpen(true)} onPointerLeave={(e) => e.pointerType === 'mouse' && setOpen(false)}>
      <button type="button" aria-label="Show each channel" aria-describedby={show ? id : undefined} data-open={show}
        onFocus={(e) => e.currentTarget.matches(':focus-visible') && setOpen(true)} onBlur={() => setOpen(false)}
        onPointerUp={(e) => e.pointerType !== 'mouse' && setOpen((o) => !o)}
        onKeyDown={(e) => { if (e.key === 'Escape') setOpen(false); else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setOpen((o) => !o) } }}>
        <svg viewBox="0 0 12 12" aria-hidden="true"><circle cx="6" cy="6" r="6" /><path d="M6 5.4v3.3M6 3.3v.1" /></svg>
      </button>
      <AnimatePresence>
        {show && (
          <motion.span role="tooltip" id={id} className="one-toast-tip" initial={still ? { opacity: 0 } : { opacity: 0, y: 4, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={still ? { opacity: 0 } : { opacity: 0, y: 2, scale: 0.98 }} transition={{ duration: 0.15, ease: 'easeOut' }}>
            {CHANNELS.map((name, i) => <span key={name}><b>{name}</b><i data-job={jobs[i]}>{jobs[i] === 'failed' && <svg viewBox="0 0 14 14" aria-hidden="true"><circle cx="7" cy="7" r="7" /><path d="M7 3.6v4M7 10.2v.1" /></svg>}{SAY[jobs[i]]}</i></span>)}
          </motion.span>
        )}
      </AnimatePresence>
    </span>
  )
}

export default function Demo({ active = true, autoplay }: DemoProps) {
  const still = !!useReducedMotion()
  const [side, setSide] = useState<'before' | 'after'>('after')
  const [state, setState] = useState(() => fresh(0))
  const [peek, setPeek] = useState(false) // only used when it plays by itself
  const { jobs, retry, closed } = state

  useEffect(() => {
    if (!active || !jobs.includes('loading')) return
    const t = setTimeout(() => setState(advance), WORK)
    return () => clearTimeout(t)
  }, [active, jobs])

  const start = (to: 'before' | 'after') => { setSide(to); setState((s) => fresh(s.run + 1)) }
  const again = () => setState((s) => (s.jobs[1] === 'failed' ? { ...s, retry: true, jobs: s.jobs.map((j) => (j === 'failed' ? 'loading' : j)) } : s))
  const close = (i: number) => setState((s) => ({ ...s, closed: s.closed.map((c, k) => c || k === i) }))
  useAutoplay(autoplay, async ({ wait }) => {
    try {
      start('before'); await wait(1900); start('after'); await wait(WORK + 500)
      setPeek(true); await wait(1500); setPeek(false); await wait(2 * WORK - 400); again(); await wait(WORK + 1600)
    } finally { setPeek(false) }
  })

  const done = jobs.filter((j) => j === 'done').length, failed = jobs.includes('failed'), busy = jobs.includes('loading')
  const ended = !busy && failed
  const title = ended ? '2 of 3 channels synced' : !busy ? 'Ad data synced' : retry ? `Syncing ${CHANNELS[1]}` : 'Syncing ad data'
  const line = ended ? `${CHANNELS[1]} couldn’t sync.` : failed ? `${done} of 3 · ${CHANNELS[1]} failed` : `${done} of 3 channels done`
  const pose = { initial: still ? { opacity: 0 } : { opacity: 0, y: 14, scale: 0.97 }, animate: { opacity: 1, y: 0, scale: 1 }, exit: still ? { opacity: 0 } : { opacity: 0, scale: 0.96, filter: 'blur(3px)' }, transition: { duration: still ? 0.15 : 0.28, ease: [0.22, 1, 0.36, 1] as const } }

  return (
    <div className="one-toast" data-active={active}>
      <div className="one-toast-page">
        <Backdrop />
        <div className="one-toast-stack">
          <AnimatePresence mode="popLayout" initial={false}>
            {side === 'before' && CHANNELS.map((name, i) => !closed[i] && jobs[i] !== 'done' && (
              <motion.div key={`${name}-${state.run}`} layout={still ? false : 'position'} {...pose}>
                <Toast sign={jobs[i] === 'failed' ? 'bad' : 'busy'} titleId={jobs[i] === 'failed' ? 'bad' : 'busy'} title={jobs[i] === 'failed' ? `Couldn’t load ${name} data` : `Loading ${name} data...`} retry={jobs[i] === 'failed' ? again : undefined} onClose={() => close(i)} />
              </motion.div>
            ))}
            {side === 'after' && !closed[0] && (
              <motion.div key={`one-${state.run}`} {...pose}>
                <Toast sign={busy ? 'busy' : failed ? 'bad' : 'good'} title={title} titleId={title} retry={ended ? again : undefined} onClose={() => close(0)}
                  sub={<>
                    <Swap id={ended ? 'end' : 'count'}>
                      {ended ? line : <><Swap id={done} className="one-toast-count">{done}</Swap> of 3 <Swap id={failed ? 'failed' : 'fine'}>{failed ? <>· <em>{CHANNELS[1]} failed</em></> : 'channels done'}</Swap></>}
                    </Swap>
                    <Details jobs={jobs} force={peek} />
                  </>} />
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
      <div className="one-toast-switch" role="group" aria-label="Version" data-side={side}>
        {(['before', 'after'] as const).map((s) => <button key={s} type="button" aria-pressed={side === s} onClick={() => start(s)}>{s === 'before' ? 'Before' : 'After'}</button>)}
      </div>
      <p className="one-toast-said" role="status">{side === 'after' && !closed[0] ? `${title}. ${line}` : ''}</p>
    </div>
  )
}
