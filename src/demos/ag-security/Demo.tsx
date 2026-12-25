import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react'
import type { DemoProps } from '../../shell/registry'
import { useAutoplay } from '../../shell/useAutoplay'
import { Curve, Net, Shield } from './Dials'
import { MarkDashed, MarkFilled } from './Mark'
import { Pointer, Redacted, Warning } from './Pictures'
import './ag-security.css'

/**
 * SCAN OVER THE MARK
 * A blue line passes over a dashed drawing and leaves it filled in behind. Below it: a list where one item is always
 * open with its round drawing, and three small pictures.
 *
 * HOW IT WORKS
 * 1. Two drawings lie exactly on top of each other: dashed below, filled above. The filled one sits in a box whose height
 *    is the only thing that changes. The line sits on that edge, so the line seems to do the work.
 * 2. It stops at 40% on purpose. Half done invites you to finish it: put the pointer there and the line follows it.
 * 3. The line has four speeds. It comes in over 1.2s. When the pointer enters it catches up in 0.25s, then follows with
 *    only 35ms of delay, so it feels tied to the hand. When the pointer leaves it walks home in 0.7s. Every one is the same
 *    transition with another length, so it can be interrupted anywhere and goes on from where it is.
 * 4. In the list the height opens in 0.4s and the drawing fades over in the same 0.4s with the same curve, so it reads as
 *    one change. A short black line on top of the open title marks the place.
 *
 * Reduced motion: the line stands at its place and follows the pointer, the list switches at once.
 * Differs from the original: my own mark, words and net of points, Inter Tight instead of their font. The three pictures
 * at the bottom are still images on the site. Here they are drawn in HTML by eye, so they are close but not exact. The
 * links in the download menu only close it.
 */
const ENTER = 250, FOLLOW = 35, REVEAL = 1200, RETURN = 700, HOME = 0.4

const ITEMS = [
  { title: 'Regular outside testing', Art: Shield, text: 'Weak spots are found early through regular tests by an outside team and nonstop scanning of hosts, networks, settings, and the source code itself.' },
  { title: 'Encryption for the future', Art: Curve, text: 'We are ready for the next kind of computer, with at least the level of encryption banks ask for on every key, and stronger encryption wherever possible.' },
  { title: 'Servers everywhere', Art: Net, text: 'Everything runs twice, with more than one provider and in more than one region, protected in layers: attack filters, several levels of firewalls, malware protection, and people who watch it all day.' },
]
const PICTURES = [
  { title: 'What we ask of you', Art: Redacted, text: 'Please do not share a problem or its details without our written consent, even when it is solved.' },
  { title: 'You are safe', Art: Pointer, text: 'Honest research under this policy is allowed. Tessera will not take legal action, and will stand by you if someone else does so.' },
  { title: 'What happens next', Art: Warning, text: 'We answer within 4 working days, sort it within 9, and fix it by how serious it is. You will hear from us all the way through.' },
]

function Scan({ active, autoplay }: { active: boolean; autoplay: boolean }) {
  const box = useRef<HTMLDivElement>(null), filled = useRef<HTMLDivElement>(null), line = useRef<HTMLDivElement>(null)
  const timer = useRef(0), entering = useRef(0)

  /** Everything goes through here: where to (0 is the top, 1 the foot) and how long it takes. */
  const go = (to: number, ms: number) => {
    const y = Math.max(0, Math.min(1, to)) * box.current!.clientHeight
    filled.current!.style.transitionDuration = line.current!.style.transitionDuration = `${ms}ms`
    filled.current!.style.height = `${y}px`
    line.current!.style.transform = `translateY(${y - 0.75}px)`
  }

  useEffect(() => {
    if (!active || matchMedia('(prefers-reduced-motion: reduce)').matches) return go(HOME, 0)
    go(0, 0)
    void line.current!.offsetHeight // let the start position land before it moves
    const fade = line.current!.animate({ opacity: [0, 1] }, { duration: 500, delay: 240, fill: 'backwards', easing: 'cubic-bezier(0.33, 1, 0.68, 1)' })
    timer.current = window.setTimeout(() => go(HOME, REVEAL), 360)
    return () => { clearTimeout(timer.current); fade.cancel() }
  }, [active, autoplay])

  useAutoplay(autoplay, async ({ wait }) => {
    await wait(2300)
    for (const [to, ms] of [[0.94, 900], [0.12, 1000], [0.7, 800], [HOME, RETURN]]) { go(to, ms); await wait(ms + 350) }
    await wait(60000)
  })

  const share = (e: PointerEvent) => { const r = box.current!.getBoundingClientRect(); return (e.clientY - r.top) / r.height }
  return (
    <div className="ag-security__scan" ref={box} aria-hidden="true"
      onPointerEnter={(e) => { clearTimeout(timer.current); entering.current = e.timeStamp + ENTER; go(share(e), ENTER) }}
      onPointerMove={(e) => go(share(e), e.timeStamp < entering.current ? ENTER : FOLLOW)}
      onPointerLeave={() => go(HOME, RETURN)}>
      <MarkDashed />
      <div className="ag-security__filled" ref={filled}><MarkFilled /></div>
      <div className="ag-security__line" ref={line} />
    </div>
  )
}

function Download() {
  const [open, setOpen] = useState(false)
  const root = useRef<HTMLDivElement>(null)
  const items = () => [...root.current!.querySelectorAll<HTMLElement>('[role=menuitem]')]
  const close = () => { setOpen(false); root.current!.querySelector('button')!.focus() }
  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'Escape' && open) { e.preventDefault(); e.stopPropagation(); return close() }
    const step = { ArrowDown: 1, ArrowUp: -1 }[e.key]
    if (!step) return
    e.preventDefault()
    setOpen(true)
    const all = items(), at = all.indexOf(document.activeElement as HTMLElement)
    all[at < 0 ? (step > 0 ? 0 : all.length - 1) : (at + step + all.length) % all.length].focus()
  }
  return (
    <div className="ag-security__download" ref={root} data-open={open || undefined} onKeyDown={onKeyDown}
      onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && setOpen(false)}>
      <button type="button" aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen(!open)}>
        <span>Download</span>
        <svg width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m5 7 3 3 3-3" /></svg>
      </button>
      <div role="menu">
        {['Answers to your questions', 'Results of the last test'].map((label) => <button key={label} type="button" role="menuitem" tabIndex={-1} onClick={close}>{label}</button>)}
      </div>
    </div>
  )
}

export default function Demo({ active = true, autoplay = false }: DemoProps) {
  const [open, setOpen] = useState(0)
  return (
    <div className="ag-security">
      <section className="ag-security__hero">
        <div className="ag-security__stage">
          <svg className="ag-security__grid" width="1008" height="672" aria-hidden="true">
            <path d={Array.from({ length: 22 }, (_, i) => `M${i * 48} 0V672`).join('') + Array.from({ length: 15 }, (_, i) => `M0 ${i * 48}H1008`).join('')} />
          </svg>
          <Scan active={active} autoplay={autoplay} />
          <svg className="ag-security__frame" width="240" height="192" fill="none" aria-hidden="true">
            <rect width="240" height="192" stroke="#f3f3f4" />
            <path d="M0 8V0h8M240 8V0h-8M0 184v8h8M240 184v8h-8" stroke="#b8b9c1" />
            <path d="M12 7.25A2.75 2.75 0 0 1 14.75 10v1a1.5 1.5 0 0 1 1.25 1.5v3a1.5 1.5 0 0 1-1.5 1.5h-5A1.5 1.5 0 0 1 8 15.5v-3A1.5 1.5 0 0 1 9.25 11v-1A2.75 2.75 0 0 1 12 7.25Zm0 1.5c-.7 0-1.25.6-1.25 1.25v1h2.5v-1c0-.7-.6-1.25-1.25-1.25Z" fill="#d9d9de" />
          </svg>
        </div>
        <h1>Safety without the hassle</h1>
        <p>Every key you hand out is protected by strict rules, systems anyone can check, and people who try to break in all year long.</p>
      </section>

      <section className="ag-security__how">
        <div className="ag-security__intro">
          <h2>This is how we<br />keep you safe. <span>Always.</span></h2>
          <div>
            <p>Your office pass, your house key, and your car key live safely in your phone, so a lost badge never again means a long trip back to the front desk.</p>
            <Download />
          </div>
        </div>
        <div className="ag-security__list">
          <div>
            {ITEMS.map(({ title, text, Art }, i) => (
              <div key={title} className="ag-security__item" data-open={open === i || undefined} onClick={() => setOpen(i)}>
                <h3><button type="button" aria-expanded={open === i}>{title}</button></h3>
                <div className="ag-security__more"><p>{text}</p></div>
                <div className="ag-security__dial ag-security__dial--inline"><Art /></div>
              </div>
            ))}
          </div>
          <div className="ag-security__dial ag-security__dial--side">
            {ITEMS.map(({ title, Art }, i) => <div key={title} data-on={open === i || undefined}><Art /></div>)}
          </div>
        </div>
      </section>

      <section className="ag-security__report">
        <h2>Reporting a problem to us</h2>
        <p>Keeping you and your doors safe comes first at Tessera. We run a reward program that pays out regularly.</p>
        <div className="ag-security__cards">
          {PICTURES.map(({ title, text, Art }) => <div key={title}><Art /><h3>{title}</h3><p>{text}</p></div>)}
        </div>
      </section>
    </div>
  )
}
