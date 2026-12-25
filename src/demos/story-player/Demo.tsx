import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from 'react'
import { useInView, useReducedMotion } from 'motion/react'
import { landscapes, people, room } from '../../shared/photos'
import type { DemoProps } from '../../shell/registry'
import { useAutoplay } from '../../shell/useAutoplay'
import './story-player.css'

/**
 * STORY PLAYER
 * A big film with a line you can drag, and three texts below. The dark text is the one that plays. Copied from the
 * customer stories block on elevenlabs.io/agents.
 *
 * MEASURED
 * 1. The line is the clock: 600 x 4px, no easing, because it shows time. The three films there are 39, 128 and 69
 *    seconds long. When one ends the next starts, and after the last comes the first.
 * 2. Picking a story puts the line back to zero and swaps the picture in a single frame. Only the colour of the texts is
 *    animated (150ms). Nothing slides.
 * 3. The line goes to the exact place you press, stops while you hold it and goes on when you let go.
 * 4. Picking another story always starts it, even if you had paused.
 * 5. Phone: play sits in the middle and the arrows are gone. Play and the line fade out after 3 seconds, a tap on the
 *    picture brings them back. Swiping the texts picks the one you stop on.
 *
 * HOW IT WORKS
 * The white line is one animation from empty to full and it is the only timer. Play, pause and drag only touch that
 * animation, and its end asks for the next story, so the line and the clock can never disagree.
 *
 * To use real films: put a <video> in place of the <img> and set the line from video.currentTime / video.duration.
 *
 * Differs from the original: still photos with a light shade instead of films (so the sound button only changes its
 * icon), my words and mark, and the clock also stops while the block is off screen. The line can be moved with arrow
 * keys, 5 seconds at a time. Reduced motion: it starts paused.
 */
const STORIES = [
  { photo: landscapes[6], focus: '50% 60%', seconds: 39, line: 'A mountain lodge took bookings in the dark', quote: 'At the front desk you only get one chance to make a good start. When people are greeted by a clear and friendly voice, they stay, ask and come back with more questions.', name: 'Front desk lead', role: 'Mountain lodge, open for the whole year' },
  { photo: people[2], focus: '50% 22%', seconds: 128, line: 'A city library opened its desk all night', quote: 'We wanted the phone to be answered by someone who listens. Now our reading rooms sound the same on a quiet Monday and on the busiest Friday.', name: 'Head of services', role: 'City library with three branches and a garden' },
  { photo: room, focus: '50% 70%', seconds: 69, line: 'A small cafe answered every caller', quote: 'A calm tone and a human feeling matter a lot in a small room. We want our guests to feel expected, and not only counted when they come in.', name: 'Cafe manager', role: 'Family cafe with twelve tables' },
]
const N = STORIES.length

const PATH = {
  back: 'M14.5 18.25 8.25 12l6.25-6.25',
  next: 'm9.5 18.25 6.25-6.25L9.5 5.75',
  play: 'M20.2 10.3 8.8 3C7.5 2.1 5.8 3.1 5.8 4.7v14.6c0 1.6 1.7 2.6 3 1.7l11.4-7.3c1.2-.8 1.2-2.6 0-3.4Z',
  pause: 'M8.25 4.5C9.2 4.5 10 5.3 10 6.25v11.5a1.75 1.75 0 0 1-3.5 0V6.25c0-.95.8-1.75 1.75-1.75Zm7.5 0c.95 0 1.75.8 1.75 1.75v11.5a1.75 1.75 0 0 1-3.5 0V6.25c0-.95.8-1.75 1.75-1.75Z',
  sound: 'M11.5 4.3 7.4 7.7H5a2 2 0 0 0-2 2v4.6a2 2 0 0 0 2 2h2.4l4.1 3.4c.7.6 1.7.1 1.7-.8V5.1c0-.9-1-1.4-1.7-.8Z',
}
const Icon = ({ name, extra }: { name: keyof typeof PATH; extra?: string }) => (
  <svg viewBox="0 0 24 24" aria-hidden="true" data-line={name === 'back' || name === 'next'}><path d={PATH[name]} />{extra && <path className="story-player-stroke" d={extra} />}</svg>
)

export default function Demo({ active = true, autoplay }: DemoProps) {
  const still = useReducedMotion()
  const stage = useRef<HTMLDivElement>(null)
  const fill = useRef<HTMLSpanElement>(null)
  const row = useRef<HTMLDivElement>(null)
  const clock = useRef<Animation>(null)
  const seen = useInView(stage, { amount: 0.3 })
  const [at, setAt] = useState(0)
  const [wanted, setWanted] = useState<boolean>() // undefined until somebody asks
  const [held, setHeld] = useState(false) // a finger is on the line
  const [muted, setMuted] = useState(true)
  const [awake, setAwake] = useState(0) // phone: goes up with every tap, restarts the 3 seconds
  const [asleep, setAsleep] = useState(false)
  const on = wanted ?? !still
  const running = on && active && seen && !held

  const pick = (to: number) => { setAt(to % N); setWanted(true); setAwake((n) => n + 1) }
  const step = (by: number) => { setAt((now) => (now + by + N) % N); setWanted(true); setAwake((n) => n + 1) }
  useAutoplay(autoplay, async ({ wait }) => { for (let i = 1; i <= N; i++) { await wait(1600); pick(i) } })

  /** Tell screen readers where the line is. */
  const report = (at: number) => fill.current?.closest('[role=slider]')?.setAttribute('aria-valuenow', String(Math.round(Number(clock.current?.currentTime) / STORIES[at].seconds / 10)))

  // One animation per story. It fills the line and it is the clock.
  useEffect(() => {
    const line = fill.current!, slider = line.closest('[role=slider]')!
    const run = line.animate({ transform: ['translateX(-100%)', 'none'] }, { duration: STORIES[at].seconds * 1000, fill: 'both' })
    run.pause()
    run.onfinish = () => { setAt((now) => (now + 1) % N); setWanted(true) }
    clock.current = run
    slider.setAttribute('aria-valuenow', '0')
    return () => { run.onfinish = null; run.cancel() }
  }, [at])
  useEffect(() => {
    if (!running) { clock.current?.pause(); return }
    clock.current?.play()
    const tell = setInterval(() => report(at), 1000)
    return () => clearInterval(tell)
  }, [running, at])

  // Phone: the controls fade after 3 seconds of playing.
  useEffect(() => {
    setAsleep(false)
    if (!on) return
    const t = setTimeout(() => setAsleep(true), 3000)
    return () => clearTimeout(t)
  }, [awake, on, held])

  const seek = (ms: number) => { const run = clock.current; if (run) run.currentTime = Math.min(STORIES[at].seconds * 1000 - 50, Math.max(0, ms)); report(at) }
  const seekTo = (e: PointerEvent<HTMLElement>) => { const r = e.currentTarget.getBoundingClientRect(); seek(((e.clientX - r.x) / r.width) * STORIES[at].seconds * 1000) }
  const onLineKey = (e: KeyboardEvent) => {
    const by = { ArrowRight: 5000, ArrowUp: 5000, ArrowLeft: -5000, ArrowDown: -5000 }[e.key]
    if (!by) return
    e.preventDefault()
    seek(Number(clock.current?.currentTime) + by)
  }

  // Phone: the texts are a row you swipe. Keep the picked one at its start, and pick the one a swipe stops on.
  const timer = useRef(0)
  useEffect(() => () => clearTimeout(timer.current), [])
  const nearest = () => {
    const el = row.current!, off = ([...el.children] as HTMLElement[]).map((t) => Math.abs(t.offsetLeft - el.offsetLeft - 16 - el.scrollLeft))
    return off.indexOf(Math.min(...off))
  }
  useEffect(() => {
    const el = row.current!
    if (el.scrollWidth > el.clientWidth + 1) el.scrollTo({ left: (el.children[at] as HTMLElement).offsetLeft - el.offsetLeft - 16, behavior: still ? 'auto' : 'smooth' })
  }, [at, still])
  const onScroll = () => {
    clearTimeout(timer.current)
    timer.current = window.setTimeout(() => {
      const el = row.current!
      if (el.scrollWidth > el.clientWidth + 1 && nearest() !== at) pick(nearest())
    }, 120)
  }
  const onTabKey = (e: KeyboardEvent) => {
    const to = { ArrowRight: (at + 1) % N, ArrowLeft: (at + N - 1) % N, Home: 0, End: N - 1 }[e.key]
    if (to === undefined) return
    e.preventDefault()
    pick(to)
    ;(row.current!.children[to] as HTMLElement).focus({ preventScroll: true })
  }

  return (
    <section className="story-player">
      <div className="story-player-frame">
        <header>
          <h2>Three teams talking about their everyday guests</h2>
          <a className="story-player-pill" href="#" onClick={(e) => e.preventDefault()}>View case studies</a>
        </header>

        <div ref={stage} className="story-player-stage" role="tabpanel" id="story-player-panel" aria-labelledby={`story-player-tab-${at}`} data-asleep={asleep}>
          {STORIES.map((s, i) => <img key={s.name} src={s.photo.src} alt={i === at ? s.photo.alt : ''} decoding="sync" draggable={false} data-on={i === at} style={{ objectPosition: s.focus }} />)}
          <button type="button" className="story-player-wake" aria-label="Show controls" tabIndex={-1} onClick={() => setAwake((n) => n + 1)} />
          <div className="story-player-title">
            <svg viewBox="0 0 31 40" aria-hidden="true"><path d="M15.5 4c0 7.5 4 12 11.5 12-7.5 0-11.5 4.5-11.5 12 0-7.5-4-12-11.5-12 7.5 0 11.5-4.5 11.5-12ZM4 32.5h23V36H4z" /></svg>
            <p>{STORIES[at].line}</p>
          </div>
          <div className="story-player-top">
            <button type="button" aria-label="Previous" onClick={() => step(-1)}><Icon name="back" /></button>
            <button type="button" aria-label="Next" onClick={() => step(1)}><Icon name="next" /></button>
            <button type="button" aria-label={muted ? 'Unmute' : 'Mute'} onClick={() => setMuted(!muted)}><Icon name="sound" extra={muted ? 'm17 10 4 4m0-4-4 4' : 'M16.5 9.5c1.3 1.5 1.3 3.5 0 5m2.5-7.5c2.7 3 2.7 7 0 10'} /></button>
          </div>
          <button type="button" className="story-player-play" aria-label={on ? 'Pause' : 'Play'} onClick={() => setWanted(!on)}><Icon name={on ? 'pause' : 'play'} /></button>
          <div className="story-player-bar">
            <div className="story-player-line" role="slider" tabIndex={0} aria-label="Seek playback position" aria-valuemin={0} aria-valuemax={100} aria-valuenow={0} onKeyDown={onLineKey}
              onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); setHeld(true); clock.current?.pause(); seekTo(e) }}
              onPointerMove={(e) => held && seekTo(e)} onPointerUp={() => setHeld(false)} onPointerCancel={() => setHeld(false)}>
              <span><span ref={fill} /></span>
            </div>
            <a className="story-player-pill" href="#" onClick={(e) => e.preventDefault()}>Read story</a>
          </div>
        </div>

        <div ref={row} className="story-player-texts" role="tablist" aria-label="Stories" onKeyDown={onTabKey} onScroll={onScroll} style={{ '--n': N } as CSSProperties}>
          {STORIES.map((s, i) => (
            <button key={s.name} type="button" role="tab" id={`story-player-tab-${i}`} aria-selected={i === at} aria-controls="story-player-panel" tabIndex={i === at ? 0 : -1} onClick={() => pick(i)}>
              <span className="story-player-quote">{s.quote}</span>
              <strong>{s.name}</strong>
              <small>{s.role}</small>
            </button>
          ))}
        </div>
      </div>
    </section>
  )
}
