import { useEffect, useLayoutEffect, useRef, useState, type ComponentType, type CSSProperties, type KeyboardEvent, type ReactNode } from 'react'
import { useReducedMotion } from 'motion/react'
import type { DemoProps } from '../../shell/registry'
import Building from '../ag-building/Scene'
import Cards from '../ag-cards/Scene'
import Chat from '../ag-chat/Scene'
import Doors from '../ag-doors/Scene'
import Faces from '../ag-face/Scene'
import Hotel from '../ag-hotel/Scene'
import Ident from '../ag-ident/Scene'
import { END as IDENT_END } from '../ag-ident/draw'
import Keys from '../ag-keys/Scene'
import Watch from '../ag-watch/Scene'
import { Battery, Bill, Dots, Expand, Face, Key, Pass, Person, Reader, Share } from './icons'
import './ag-dark.css'

/**
 * TABS THAT RUN BY THEMSELVES
 * Three tabs, four features in each, one big picture on top. The features take turns by themselves, and every picture plays a
 * little scene of its own.
 *
 * HOW IT WORKS
 * 1. The tiny ring is not decoration, it is the clock. It fills in 6 seconds and the next feature opens when it is full. Two
 *    pictures have longer stories, so they simply ask for more time (7.8s and 8.5s).
 * 2. Put the pointer on the features and the clock waits, so you can read. Two small bars fade in inside the ring to say so.
 *    The picture above keeps moving: only the turn is held.
 * 3. On a touch screen one tap means "I am driving": the clock stops until the section has left the screen.
 * 4. The new picture fades in over the old one (300ms, from a 2px blur). The old one stays put underneath until it is covered,
 *    so the panel is never empty.
 * 5. A new tab brings its features in one after another, 70ms apart. The white mark slides and stretches to the new tab in
 *    250ms, and it is one bar that gets scaled, so it costs nothing.
 * 6. The open feature is only a bit special: full strength and 8px higher. The others sit at half strength.
 * 7. Phones get their own answer: nothing takes turns, every feature has its picture under it, and each plays when you reach it.
 *
 * Only the open picture exists on the page (plus the one that is being covered), so twelve scenes cost as much as one.
 * Keyboard: arrows, Home and End move along the tabs; every feature is a button.
 * Reduced motion: no clock, pictures finished and still, you move on by choosing.
 * Differs from the original: my words, marks, names and pictures, Inter and Inter Tight instead of ABC Diatype. The sizes, colours,
 * timings and the order of the pictures are the site's own.
 */

type Scene = ComponentType<{ active: boolean; variant?: 0 | 1; rest?: 'start' | 'end' }>
type Feature = { icon: ReactNode; title: string; text: string; Scene: Scene; variant?: 0 | 1; hold?: number }
const HOLD = 6000
const TABS: { name: string; features: Feature[] }[] = [
  { name: 'Corporate ID', features: [
    { icon: <Expand />, title: 'Expand at your pace.', text: 'Start with one team or one floor and grow. Every card moved to a phone is one less to print or replace.', Scene: Cards },
    { icon: <Person />, title: 'Identity integrated.', text: 'Set up from your staff list; access follows the record, so it is there before day one and gone the moment somebody leaves.', Scene: Ident, hold: IDENT_END + 1200 },
    { icon: <Key />, title: 'Mobile is additive.', text: "It doesn't have to be all or nothing. Keep the access system you have and move the keys to the phone.", Scene: Keys },
    { icon: <Face />, title: 'Biometrics on device.', text: 'Your face unlocks the key on your own phone, so there is no face database to own, defend or manage.', Scene: Faces },
  ] },
  { name: 'Multifamily', features: [
    { icon: <Pass />, title: 'One credential.', text: 'Give people a single key for the front door, the gym, the garage, and the parcel room.', Scene: Doors },
    { icon: <Share />, title: 'Sharing made easy.', text: 'Residents can send a key that runs out by itself, right from the phone. No spare keys, no lockboxes.', Scene: Chat },
    { icon: <Battery />, title: 'Out of juice.', text: 'No problem. Keys live on the watch too, and work when the phone is locked or needs a charge.', Scene: Watch },
    { icon: <Dots />, title: 'Seamless integration.', text: 'Connects to the system you run the building with, so leases and keys always say the same thing.', Scene: Building, hold: 8500 },
  ] },
  { name: 'Hospitality', features: [
    { icon: <Reader />, title: 'Self check-in.', text: 'Keys arrive before the guest does, update by themselves, and end at checkout.', Scene: Hotel },
    { icon: <Share />, title: 'Sharing made easy.', text: 'Share a key with everybody in the booking without a second trip to the front desk.', Scene: Chat, variant: 1 },
    { icon: <Bill />, title: 'Elevated experience.', text: 'Put room charges and the final bill on the same key, so the phone works at the spa, the pool bar, and the lift.', Scene: Hotel, variant: 1 },
    { icon: <Battery />, title: 'Out of juice.', text: 'No problem. Keys live on the watch too, and work when the phone is locked or needs a charge.', Scene: Watch, variant: 1 },
  ] },
]

type Layer = { n: number; tab: number; item: number }

/** Phones: one picture under its feature. It plays while enough of it is on screen. */
function Below({ feature, active }: { feature: Feature; active: boolean }) {
  const box = useRef<HTMLDivElement>(null), [seen, setSeen] = useState(false)
  useEffect(() => {
    const io = new IntersectionObserver((e) => setSeen(e[e.length - 1].isIntersecting), { threshold: 0.35 })
    io.observe(box.current!)
    return () => io.disconnect()
  }, [])
  return <div ref={box} className="ag-dark-panel is-below" aria-hidden><feature.Scene active={active && seen} variant={feature.variant} rest="end" /></div>
}

export default function Demo({ active = true }: DemoProps) {
  const still = !!useReducedMotion()
  const [stacked, setStacked] = useState(() => matchMedia('(max-width: 767px)').matches)
  const [layers, setLayers] = useState<Layer[]>([{ n: 0, tab: 0, item: 0 }]) // the last one is open, the ones before it are being covered
  const [last, setLast] = useState([0, 0, 0]) // each tab's open feature, so a tab that leaves does not change while it fades
  const [held, setHeld] = useState(false) // the pointer is on the features
  const [driving, setDriving] = useState(false) // somebody tapped: no more turns by itself
  const [seen, setSeen] = useState(false)
  const root = useRef<HTMLElement>(null), panel = useRef<HTMLDivElement>(null), row = useRef<HTMLDivElement>(null), mark = useRef<HTMLElement>(null), clock = useRef<Animation>(null)
  const open = layers[layers.length - 1], { n, tab, item } = open

  const show = (t: number, i: number) => {
    setLayers((l) => [...l.slice(-2), { n: l[l.length - 1].n + 1, tab: t, item: i }])
    setLast((l) => l.map((v, k) => (k === t ? i : v)))
  }
  const choose = (t: number, i: number) => {
    if (t === tab && i === item) return
    if (matchMedia('(hover: none)').matches) setDriving(true)
    show(t, i)
  }
  const onKey = (e: KeyboardEvent, i: number) => {
    const to = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: TABS.length - 1 }[e.key]
    if (to === undefined) return
    e.preventDefault()
    if (e.repeat) return // a held key moves one tab, not a run of them
    const k = (to + TABS.length) % TABS.length
    ;(row.current!.children[k] as HTMLElement).focus()
    choose(k, k === tab ? item : 0)
  }

  useEffect(() => {
    const q = matchMedia('(max-width: 767px)'), on = () => setStacked(q.matches)
    q.addEventListener('change', on)
    return () => q.removeEventListener('change', on)
  }, [])
  useEffect(() => {
    if (stacked) return
    const io = new IntersectionObserver((e) => { const s = e[e.length - 1].isIntersecting; setSeen(s); if (!s) setDriving(false) }, { threshold: 0.35 })
    io.observe(panel.current!)
    return () => io.disconnect()
  }, [stacked])
  // covered pictures go once the new one has faded in
  useEffect(() => { const t = setTimeout(() => setLayers((l) => (l.length > 1 ? l.slice(-1) : l)), 300); return () => clearTimeout(t) }, [n])

  // the mark: one 80px bar, moved and stretched to the tab's width plus 1px on each side
  const placed = useRef(false)
  useLayoutEffect(() => {
    const place = (slide: boolean) => {
      const b = row.current!.children[tab] as HTMLElement, m = mark.current!
      m.style.transition = slide ? '' : 'none'
      m.style.transform = `translateX(${b.offsetLeft - 1}px) scaleX(${(b.offsetWidth + 2) / 80})`
    }
    place(placed.current)
    placed.current = true
    let first = true // a new width (a font that arrives late, a turned phone) puts it in place at once, without a slide
    const watch = new ResizeObserver(() => { if (!first) place(false); first = false })
    for (const el of [row.current!, ...row.current!.children]) watch.observe(el)
    return () => watch.disconnect()
  }, [tab])

  // the clock is the ring itself: when it is full, the next feature opens
  const hold = TABS[tab].features[item].hold ?? HOLD
  const next = useRef(show)
  useEffect(() => { next.current = show })
  useEffect(() => {
    if (still || stacked || !active) return
    const ring = root.current!.querySelector('.ag-dark-set.is-open .ag-dark-item.is-open .ag-dark-fill')!
    ring.getAnimations().forEach((a) => a.cancel())
    const a = ring.animate([{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], { duration: hold, fill: 'forwards' })
    a.pause()
    a.onfinish = () => next.current(tab, (item + 1) % 4)
    clock.current = a
    return () => { a.onfinish = null; if (a.playState !== 'finished') a.pause(); clock.current = null } // it keeps its place while it fades out
  }, [n, tab, item, hold, active, still, stacked])
  useEffect(() => {
    const sync = () => { if (clock.current) { if (seen && !held && !driving && !document.hidden) clock.current.play(); else clock.current.pause() } }
    sync()
    document.addEventListener('visibilitychange', sync)
    return () => document.removeEventListener('visibilitychange', sync)
  }, [n, seen, held, driving, active, still, stacked])

  return (
    <section ref={root} className={`ag-dark ${held && !driving ? 'is-held' : ''} ${driving ? 'is-driving' : ''}`} aria-labelledby="ag-dark-title">
      <div className="ag-dark-in">
        <h2 id="ag-dark-title"><span>Never look for your keys</span><span>wherever you go.</span></h2>
        <div className="ag-dark-tabs">
          <div ref={row} role="tablist" aria-label="Who it is for">
            {TABS.map((t, i) => (
              <button key={t.name} type="button" role="tab" id={`ag-dark-tab-${i}`} aria-controls={`ag-dark-set-${i}`} aria-selected={i === tab} tabIndex={i === tab ? 0 : -1} onClick={() => { if (i !== tab) choose(i, 0) }} onKeyDown={(e) => onKey(e, i)}>{t.name}</button>
            ))}
          </div>
          <i ref={mark} aria-hidden />
        </div>
        {!stacked && (
          <div ref={panel} className="ag-dark-panel" aria-hidden>
            {layers.map((l) => {
              const f = TABS[l.tab].features[l.item]
              return <div key={l.n} className="ag-dark-visual"><f.Scene active={active} variant={f.variant} rest="end" /></div>
            })}
          </div>
        )}
        <div className="ag-dark-sets" onPointerEnter={(e) => e.pointerType === 'mouse' && setHeld(true)} onPointerLeave={() => setHeld(false)}>
          {TABS.map((t, ti) => (
            <ol key={t.name} id={`ag-dark-set-${ti}`} role="tabpanel" aria-labelledby={`ag-dark-tab-${ti}`} className={`ag-dark-set ${ti === tab ? 'is-open' : ''}`}>
              {t.features.map((f, i) => (
                <li key={i} className={`ag-dark-item ${last[ti] === i ? 'is-open' : ''}`} style={{ '--i': i } as CSSProperties}>
                  <svg className="ag-dark-ring" viewBox="0 0 16 16" aria-hidden>
                    <circle cx="8" cy="8" r="6.5" />
                    <circle className="ag-dark-fill" cx="8" cy="8" r="6.5" pathLength={1} transform="rotate(-90 8 8)" />
                    <path d="M6.4 6.35v3.3M9.6 6.35v3.3" />
                  </svg>
                  <div className="ag-dark-words">
                    {f.icon}
                    <p><button type="button" aria-current={last[ti] === i || undefined} onClick={() => choose(ti, i)}>{f.title}</button> {f.text}</p>
                  </div>
                  {stacked && ti === tab && <Below feature={f} active={active} />}
                </li>
              ))}
            </ol>
          ))}
        </div>
      </div>
    </section>
  )
}
