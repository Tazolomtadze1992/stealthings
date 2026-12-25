import { useEffect, useState, type CSSProperties, type PointerEvent } from 'react'
import { animate, motion, useMotionTemplate, useMotionValue, useReducedMotion } from 'motion/react'
import { colour, figures, flowers, landscapes, people, room, type Photo } from '../../shared/photos'

/** What is inside the five cards. Sizes are in cqw, percent of the card's width, so a card looks the same at any size. */
export type Player = { playing: string; toggle: (id: string) => void }

const PlayIcon = ({ on }: { on: boolean }) => (
  <svg className="card-rail-icon" viewBox="0 0 12 12" aria-hidden="true">{on ? <path d="M3.2 1.7v8.6M8.8 1.7v8.6" strokeWidth="2.4" /> : <path d="M3 2v8l6.5-4z" strokeWidth="2" />}</svg>
)
const PlayButton = ({ id, label, playing, toggle }: Player & { id: string; label: string }) => (
  <button type="button" className="card-rail-play" aria-label={`${playing === id ? 'Pause' : 'Play'} ${label}`} onClick={() => toggle(id)}><PlayIcon on={playing === id} /></button>
)
const Status = () => {
  const [time] = useState(() => new Date().toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }))
  return (
    <span className="card-rail-status">
      <b>{time}</b><i />
      <svg viewBox="0 0 12 8"><path d="M0 6h2v2H0zM3.3 4.5h2V8h-2zM6.6 2.5h2V8h-2zM9.9 0h2v8h-2z" /></svg>
      <svg viewBox="0 0 11 8"><path d="M5.5 8 3.7 6a2.6 2.6 0 0 1 3.6 0zM2.5 4.7a4.4 4.4 0 0 1 6 0l-.9 1a3 3 0 0 0-4.2 0zM.3 2.4a7.5 7.5 0 0 1 10.4 0l-1 1a6 6 0 0 0-8.4 0z" /></svg>
      <svg viewBox="0 0 18 9"><rect width="15.5" height="9" rx="2.2" /><path d="M16.5 3v3q1-.4 1-1.5t-1-1.5" /></svg>
    </span>
  )
}
/** A book cover: a photo with the title and author on it. */
const Cover = ({ photo, title, by, style }: { photo: Photo; title: string; by: string; style?: CSSProperties }) => (
  <span className="card-rail-cover" style={{ ...style, backgroundImage: `linear-gradient(rgb(0 0 0 / .35), transparent 45%, rgb(0 0 0 / .4)), url(${photo.thumb})` }}><b>{title}</b><i>{by}</i></span>
)

/** 1. A phone with a shelf of books. */
export const Shelf = () => (
  <div className="card-rail-card card-rail-smoke" aria-hidden="true">
    <div className="card-rail-phone card-rail-shelf">
      <Status />
      <strong>Explore</strong>
      <div className="card-rail-chips"><span><svg viewBox="0 0 12 12"><path d="M1.5 3h9M3.2 6h5.6M4.8 9h2.4" /></svg></span><span>Romance</span><span>True Crime</span><span>Self Help</span></div>
      <p>Top picks<small>What listeners are loving</small></p>
      <div className="card-rail-row">
        <Cover photo={flowers[1]} title="Low Tide" by="Nora Marsh" />
        <div><b>Low Tide</b><span>Nora Marsh</span><em>9h 40m</em></div>
        <Cover photo={landscapes[1]} title="The Last Ridge" by="Ivo Calder" />
      </div>
      <p>Recent bestsellers<small>What everyone is talking about</small></p>
      <div className="card-rail-row"><div><Cover photo={flowers[5]} title="Blue Hour" by="Lena Hart" /></div><div><Cover photo={colour[3]} title="House of Clay" by="Tom Arden" style={{ width: '34.83cqw' }} /></div></div>
    </div>
  </div>
)

const orb = (a: string, b: string, c: string) => `radial-gradient(circle at 70% 25%, #fff9, transparent 40%), radial-gradient(circle at 30% 75%, ${a}, transparent 60%), linear-gradient(200deg, ${b}, ${c})`
const face = (p: Photo, at = '50% 20%') => `url(${p.thumb}) ${at} / cover`
const VOICES = [
  ['Theo', orb('#f2b98b', '#f3a7a0', '#e8624a')], ['Isabella', orb('#ffd9a8', '#f7b7a3', '#ee8e7c')], ['Mr. Winter', face(people[2], '62% 30%')],
  ['Barnaby', orb('#f6a9c4', '#c9a6f2', '#f58f9c')], ['Iris', orb('#f28a2e', '#d9b23a', '#5f8a3c')], ['Otto Lindgren', face(figures[3], '50% 35%')],
  ['Marisol', orb('#f7d3bd', '#f3e3d6', '#d88f6e')], ['Edgar Finch', face(people[3])], ['Wally Brook', orb('#f5b7a0', '#e8836a', '#b5533f')],
]
const STEP = 15.78 // from one row to the next
const REACH = 18.3 // how far the list goes up or down

/**
 * 2. A column of voices. The list answers the mouse: near the top edge it comes down, near the bottom edge it goes up,
 * so every row can be reached without scrolling. It always has half of the way left after 66ms.
 */
export function Voices({ playing, toggle }: Player) {
  const still = useReducedMotion()
  const y = useMotionValue(0)
  const transform = useMotionTemplate`translateY(${y}cqw)`
  const to = (v: number) => { if (still) y.set(v); else animate(y, v, { duration: 0.66, ease: (t) => 1 - 2 ** (-10 * t) }) }
  const onPointerMove = (e: PointerEvent<HTMLElement>) => {
    if (e.pointerType !== 'mouse') return
    const r = e.currentTarget.getBoundingClientRect()
    const off = Math.max(-1, Math.min(1, ((e.clientY - r.y) / r.height) * 2 - 1)) // -1 at the top, 1 at the bottom
    to(-REACH * Math.sign(off) * (1 - (1 - Math.abs(off)) ** 3))
  }
  // Pressing hands the mouse to the row (it may be a drag), which looks like leaving. Wait for the release to be sure.
  const onPointerLeave = (e: PointerEvent<HTMLElement>) => {
    const card = e.currentTarget
    if (!e.buttons) to(0)
    else addEventListener('pointerup', () => requestAnimationFrame(() => { if (!card.matches(':hover')) to(0) }), { once: true })
  }
  return (
    <div className="card-rail-card card-rail-voices" role="group" aria-label="Voice options" onPointerMove={onPointerMove} onPointerLeave={onPointerLeave} onBlur={() => to(0)}>
      <motion.div style={{ '--shift': transform } as CSSProperties}>
        {VOICES.map(([name, look], i) => {
          const far = Math.abs(i - 4), on = playing === name
          return (
            <button key={name} type="button" aria-label={`Play ${name}`} aria-pressed={on} data-pill={on || (far === 0 && !VOICES.some(([n]) => n === playing))}
              style={{ '--row': `${(i - 4) * STEP}cqw`, '--seen': far > 3 ? 0 : 1 - far * 0.2 } as CSSProperties} onClick={() => toggle(name)}
              onFocus={(e) => { if (e.currentTarget.matches(':focus-visible')) to(Math.max(-REACH, Math.min(REACH, (4 - i) * STEP))) }}>
              <i style={{ background: look }} />{name}<span><PlayIcon on={on} /></span>
            </button>
          )
        })}
      </motion.div>
    </div>
  )
}

const PROMPTS = [
  { words: 'A * young, gentle woman who reads like a close and patient friend sitting beside you', card: '#f58971', ink: '#000', orb: orb('#2b5bff', '#e9b7ff', '#3ba7ff') },
  { words: 'An * older man with a deep voice who is calm, curious, and never in a hurry.', card: '#2a7482', ink: '#fff', orb: orb('#ffb13d', '#ffe79a', '#f2994a') },
  { words: 'A * playful storyteller with quick changes of mood and a small laugh', card: '#735760', ink: '#fff', orb: orb('#ff8fb1', '#ffd3c2', '#b77bff') },
]
const Words = ({ n }: { n: number }) => PROMPTS[n].words.split(' ').map((w, i, all) => (
  <span key={i} style={{ '--i': i } as CSSProperties}>{w === '*' ? <i style={{ background: PROMPTS[n].orb }} /> : `${i ? '' : '\u201C'}${w}${i === all.length - 1 ? '\u201D' : ''}`} </span>
))

/** 3. One sentence on a coloured card. The old words leave one after another, the new ones come up out of a blur. */
export function Prompt(player: Player) {
  const [{ now, old, key }, set] = useState({ now: 0, old: -1, key: 0 })
  const turn = (by: number) => { set((s) => ({ now: (s.now + by + PROMPTS.length) % PROMPTS.length, old: s.now, key: s.key + 1 })); if (player.playing === 'narrator') player.toggle('narrator') }
  return (
    <div className="card-rail-card card-rail-prompt" role="group" aria-label="Narrator prompts" style={{ background: PROMPTS[now].card }}>
      <div aria-live="polite">
        {old >= 0 && <p key={key - 1} className="card-rail-out" aria-hidden="true" style={{ color: PROMPTS[old].ink }}><Words n={old} /></p>}
        <p key={key} className={old >= 0 ? 'card-rail-in' : undefined} style={{ color: PROMPTS[now].ink }}><Words n={now} /></p>
      </div>
      <PlayButton id="narrator" label="narrator" {...player} />
      <div className="card-rail-turn" style={{ color: PROMPTS[now].ink }}>
        <button type="button" aria-label="Previous narrator" onClick={() => turn(-1)}><svg viewBox="0 0 7 22"><path d="M6.2 1 1 11l5.2 10" /></svg></button>
        <button type="button" aria-label="Next narrator" onClick={() => turn(1)}><svg viewBox="0 0 7 22"><path d="m.8 1 5.2 10L.8 21" /></svg></button>
      </div>
    </div>
  )
}

const SOUNDS = ['Morning at the Harbour', 'Rain on a Tin Roof All Night', 'Slow Train to the North', 'Wind over an Open Field']

/** 4. A page that is being read, with a background sound to choose. */
export function Sound(player: Player) {
  const [{ at, from, key }, set] = useState({ at: 0, from: 0, key: 0 })
  const [quiet, setQuiet] = useState(false)
  const on = player.playing === 'sound'
  const [begun, setBegun] = useState(false)
  useEffect(() => { if (on) setBegun(true) }, [on])
  const turn = (by: number) => set((s) => ({ at: (s.at + by + SOUNDS.length) % SOUNDS.length, from: by, key: s.key + 1 }))
  return (
    <div className="card-rail-card card-rail-smoke card-rail-sound" role="group" aria-label="Background sounds">
      <div className="card-rail-phone">
        <div className="card-rail-page" data-on={begun}>
          <p>The Quiet Tide</p>
          <p>The boat came back without a light. Ines saw it because the gulls went still. She had been counting waves since noon, a habit from the years when the radio worked and people still called to ask about the weather. That was her job on the pier: to notice what others did not hear.</p>
          <p>Most people think the sea is loud. It is not. It hums, then waits. Tonight it was waiting for her.</p>
        </div>
        <span className="card-rail-bar">{begun && <i style={{ animationPlayState: on ? undefined : 'paused' }} onAnimationEnd={() => { setBegun(false); player.toggle('sound') }} />}</span>
        <i className="card-rail-orb" style={{ background: VOICES[8][1] }} />
        <PlayButton id="sound" label="preview" {...player} />
        <button type="button" className="card-rail-volume" aria-label="Background sound" aria-pressed={!quiet} onClick={() => setQuiet(!quiet)}>
          <svg viewBox="0 0 16 16"><path d="M8.3 3.2 5.6 5.5H4A1.3 1.3 0 0 0 2.7 6.8v2.4A1.3 1.3 0 0 0 4 10.5h1.6l2.7 2.3z" fill="currentColor" /><path d={quiet ? 'm11 6.5 3 3m0-3-3 3' : 'M12 3.5v3M10.5 5h3M12 9.5v3M10.5 11h3'} /></svg>
        </button>
      </div>
      <div className="card-rail-track-name">
        <button type="button" aria-label="Previous background sound" onClick={() => turn(-1)}><svg viewBox="0 0 24 24"><path d="M14.5 18.25 8.25 12l6.25-6.25" /></svg></button>
        <span aria-live="polite"><span key={key} data-moved={key > 0} style={{ '--from': `${from * 12.5}px` } as CSSProperties}>{SOUNDS[at]}</span></span>
        <button type="button" aria-label="Next background sound" onClick={() => turn(1)}><svg viewBox="0 0 24 24"><path d="m9.5 18.25 6.25-6.25-6.25-6.25" /></svg></button>
      </div>
    </div>
  )
}

/** 5. The same book on a computer and on a phone. */
export const Devices = () => (
  <div className="card-rail-card card-rail-devices" aria-hidden="true">
    <div className="card-rail-browser">
      <i /><i /><i /><span>example.com</span>
      <div><h4>THE LONG AFTERNOON</h4><small>Mira Solberg</small><b>The waiting room has no clock</b><p>People think waiting is doing nothing.</p><p>It is not.</p><p>Waiting has a shape. It sits next to you, close to the window, and it looks at the same door that you look at. After an hour you know the sound of every step in the corridor, and which of them will pass by without stopping.</p></div>
    </div>
    <div className="card-rail-phone">
      <Status />
      <div className="card-rail-tools"><span><svg viewBox="0 0 12 12"><path d="M7 3.5 4.5 6 7 8.5" /></svg></span><span><svg viewBox="0 0 12 12"><path d="M2.3 6h0M6 6h0M9.7 6h0" /></svg></span></div>
      <Cover photo={room} title="The Long Afternoon" by="Mira Solberg" />
      <p>The Long Afternoon<small>By Mira Solberg</small></p>
      <span className="card-rail-bar"><i /></span>
    </div>
  </div>
)
