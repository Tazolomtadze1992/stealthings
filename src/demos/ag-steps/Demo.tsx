import { useCallback, useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type ReactNode } from 'react'
import type { DemoProps } from '../../shell/registry'
import { useAutoplay } from '../../shell/useAutoplay'
import { cubes } from './cubes'
import { Configure, Connect, Credential, Material, Template } from './Screens'
import './ag-steps.css'

/**
 * STEPS WITH A PICTURE
 * Five steps on the left, one picture on the right. Open a step and its picture takes the place of the old one.
 *
 * HOW IT WORKS
 * 1. One step is always open. Its line unfolds in 0.36s while the old one folds, on the same curve, so the list keeps its
 *    total height and nothing below it moves. The words fade in 40ms after the fold has started.
 * 2. The old picture goes first and fast: up 24px and gone in 0.16s, speeding up. The new one starts 0.14s later, from
 *    16px below, and settles in 0.42s. Both travel upwards, so it reads as one push. They hardly overlap, so two
 *    screens are never readable on top of each other.
 * 3. The picture that has left goes back to waiting below without being seen. So every picture always comes from below,
 *    also when you go back a step.
 * 4. Behind the picture dashed squares turn into cubes and drift away. They start in the middle of the open picture and
 *    come out from under its edges (cubes.ts).
 * 5. Between a phone and a laptop the steps are a row of tabs and one blue pill slides between them in 0.2s. It keeps
 *    chasing the tab it goes to, because that tab is still getting wider while its icon comes in.
 * 6. On a phone there is nothing to open: every step is shown with its picture, in order.
 *
 * Spam-safe: the state is one number. Every move is a CSS transition, so it turns around from where it is.
 * Reduced motion: a plain fade and no cubes.
 * Differs from the original: own drawn screens, words and marks, Inter Tight instead of ABC Diatype. The film is left
 * out, so the play button only switches to pause. Arrow keys move between the steps. The row of tabs can scroll when it
 * does not fit, on the live page it runs off the side.
 */
const I = { fill: 'none', stroke: 'currentColor', strokeWidth: 1.25, strokeLinecap: 'round', strokeLinejoin: 'round' } as const
type Step = { name: string; strong: string; rest: string; phone: string; icon: ReactNode; shot: ReactNode }
const STEPS: Step[] = [
  { name: 'Create a card template', strong: 'Put your brand front and center', rest: ' using our template builder, with live previews for both phone platforms', phone: 'Put your brand front and center using our template builder, with previews for both platforms', shot: <Template />,
    icon: <><path d="M5.25 3.500h9M3.5 5.250v9" {...I} /><rect x="1.75" y="1.75" width="3.5" height="3.5" {...I} className="ag-steps-tint" /><path d="M7.25 6.75 13.75 9.5 10.75 10.5 9.75 13.750Z" {...I} className="ag-steps-tint" /></> },
  { name: 'Select & configure your reader', strong: 'Free support', rest: ' to get your readers configured to read both phone wallets and plastic card credentials', phone: 'Free support to get your readers configured to read both phone and plastic card credentials', shot: <Configure />,
    icon: <path d="M2 3h5M10 1.750v2.500M10 3h4M2 8h4M6 6.750v2.500M9 8h5M2 13h5M10 11.750v2.500M10 13h4" {...I} /> },
  { name: 'Integrate your access control system', strong: 'Connect your access control system', rest: ' in a few clicks, so the doors, groups and schedules you already manage carry over to every phone.', phone: 'Connect your access control system in a few clicks, so the doors, groups and schedules you already manage carry over to every phone.', shot: <Connect />,
    icon: <><rect x="1.75" y="1.75" width="12.5" height="12.5" rx="1.5" {...I} className="ag-steps-tint" /><path d="M8 5v6M5.5 8.75 8 11.250l2.5-2.5" {...I} /></> },
  { name: 'Collect pre-launch material', strong: 'Ready-made videos, posters and FAQs', rest: ' tell people what’s changing and how to set up their phone before day one.', phone: 'Ready-made videos, posters and FAQs tell people what’s changing and how to set up their phone before day one.', shot: <Material />,
    icon: <path d="M1.75 4.250a1.5 1.5 0 0 1 1.5-1.500h4.500l2 2.500h3a1.5 1.5 0 0 1 1.5 1.500v5a1.5 1.5 0 0 1-1.5 1.500h-9.500a1.5 1.5 0 0 1-1.5-1.500Z" {...I} className="ag-steps-tint" /> },
  { name: 'Deploy your credentials to your users!', strong: 'Go live on one door at a time', rest: ', or every site at once, and see who has installed their key as your launch progresses.', phone: 'Go live on one door at a time, or every site at once, and see who has installed their key as your launch progresses.', shot: <Credential />,
    icon: <><path d="M3.75 8.75 9 3.200a5 5 0 0 1 3.6-1.450h1.650V3.400A5 5 0 0 1 12.8 7L7.25 12.250C7 10.5 5.5 9 3.75 8.750Z" {...I} className="ag-steps-tint" /><path d="M4 11.250c-1.25.500-2 1.75-2.25 3 1.25-.25 2.5-1 3-2.250M6.25 6H3.500L1.75 8l2 .750M10 9.750v2.750L8 14.250l-.75-2" {...I} /></> },
]
const SLIDE = 200
const ease = (p: number) => (p < 0.5 ? 4 * p ** 3 : 1 - (-2 * p + 2) ** 3 / 2)

/** The blue pill behind the row of tabs. Only seen at in-between widths. */
function Pill({ open }: { open: number }) {
  const pill = useRef<HTMLSpanElement>(null)
  const now = useRef<number[] | null>(null)
  useLayoutEffect(() => {
    const el = pill.current!, list = el.parentElement!, tab = list.querySelectorAll<HTMLElement>('.ag-steps-tab')[open]
    const place = (x: number, w: number) => { now.current = [x, w]; el.style.transform = `translateX(${x}px)`; el.style.width = `${w}px` }
    const from = now.current, t0 = performance.now(), quick = !from || !el.offsetParent || matchMedia('(prefers-reduced-motion: reduce)').matches
    let raf = 0
    const frame = () => {
      const p = quick ? 1 : Math.min(1, (performance.now() - t0) / SLIDE), e = ease(p)
      const [x, w] = from ?? [0, 0]
      place(x + (tab.offsetLeft - x) * e, w + (tab.offsetWidth - w) * e)
      raf = p < 1 ? requestAnimationFrame(frame) : 0
    }
    frame()
    const watch = new ResizeObserver(() => { if (!raf) place(tab.offsetLeft, tab.offsetWidth) })
    watch.observe(list); watch.observe(tab)
    return () => { cancelAnimationFrame(raf); watch.disconnect() }
  }, [open])
  return <span ref={pill} className="ag-steps-pill" aria-hidden="true" />
}

export default function Demo({ active = true, autoplay = false }: DemoProps) {
  const root = useRef<HTMLDivElement>(null)
  const stage = useRef<HTMLDivElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const [{ open, left }, set] = useState({ open: 0, left: -1 }) // left is the picture on its way out
  const [stacked, setStacked] = useState(false)
  const show = useCallback((to: number) => set((now) => (to === now.open ? now : { open: to, left: now.open })), [])
  useAutoplay(autoplay, async ({ wait }) => { for (const i of [1, 2, 3, 4, 0]) { await wait(1400); show(i) } })

  useEffect(() => {
    const watch = new ResizeObserver(([box]) => setStacked(box.contentRect.width < 768))
    watch.observe(root.current!)
    return () => watch.disconnect()
  }, [])
  useEffect(() => {
    if (!active || stacked || matchMedia('(prefers-reduced-motion: reduce)').matches) return
    let stop = () => {}
    // New cubes come from the middle of whatever picture is open.
    const middle = (): [number, number] => {
      const s = stage.current!, shot = s.querySelector<HTMLElement>('.is-on')!
      return [s.offsetLeft + shot.offsetLeft + shot.offsetWidth / 2, s.offsetTop + shot.offsetTop + shot.offsetHeight / 2]
    }
    const watch = new IntersectionObserver((list) => { stop(); stop = list[list.length - 1].isIntersecting ? cubes(canvas.current!, middle) : () => {} })
    watch.observe(canvas.current!)
    return () => { watch.disconnect(); stop() }
  }, [active, stacked])

  const onKeyDown = (e: KeyboardEvent<HTMLOListElement>) => {
    const to = { ArrowDown: (open + 1) % 5, ArrowRight: (open + 1) % 5, ArrowUp: (open + 4) % 5, ArrowLeft: (open + 4) % 5, Home: 0, End: 4 }[e.key]
    if (to === undefined || stacked) return
    e.preventDefault()
    show(to)
    ;(e.currentTarget.querySelectorAll('button')[to] as HTMLElement).focus({ preventScroll: true })
  }
  const order = (i: number) => ({ '--i': i }) as CSSProperties

  return (
    <div ref={root} className="ag-steps">
      <section className="ag-steps-section">
        <div className="ag-steps-page">
          <div className="ag-steps-left">
            <header><h2><span>A few simple steps</span> <span>to get started.</span></h2><a className="ag-steps-cta" href="#readers" onClick={(e) => e.preventDefault()}>Choose your reader</a></header>
            <ol className="ag-steps-list" onKeyDown={onKeyDown}>
              <Pill open={open} />
              {STEPS.map((s, i) => (
                <li key={s.name} className={i === open ? 'is-open' : ''} style={order(i)}>
                  <button type="button" className="ag-steps-tab" aria-expanded={stacked || i === open} aria-controls={`ag-steps-${i}`} tabIndex={stacked ? -1 : 0} onClick={() => show(i)}>
                    <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">{s.icon}</svg><span>{i + 1}. {s.name}</span>
                  </button>
                  <div className="ag-steps-more" id={`ag-steps-${i}`} inert={!stacked && i !== open}><div>
                    {stacked ? <p><strong>{i + 1}. {s.name}{s.name.endsWith('!') ? '' : '.'}</strong> {s.phone}</p> : <p><strong>{s.strong}</strong>{s.rest}</p>}
                  </div></div>
                </li>
              ))}
            </ol>
          </div>
          <div className="ag-steps-panel">
            <canvas ref={canvas} className="ag-steps-cubes" aria-hidden="true" />
            <div ref={stage} className="ag-steps-stage">
              {STEPS.map((s, i) => (
                <div key={s.name} className={`ag-steps-shot ${i === open ? 'is-on' : i === left ? 'is-off' : ''}`} style={order(i)} inert={!stacked && i !== open}
                  onTransitionEnd={(e) => { if (e.target === e.currentTarget && e.propertyName === 'opacity') set((now) => (now.left === i ? { ...now, left: -1 } : now)) }}>{s.shot}</div>
              ))}
            </div>
          </div>
        </div>
        <ul className="ag-steps-protocols" aria-label="Protocols">
          <li><svg width="77" height="53" viewBox="0 0 77 53" role="img" aria-label="Triad"><circle cx="20" cy="26.5" r="19.5" fill="#e8467c" /><circle cx="57" cy="26.5" r="19.5" fill="#ffb224" /><circle cx="38.5" cy="26.5" r="26" fill="#6a4fd8" opacity=".85" /><text x="38.5" y="33" textAnchor="middle" fontSize="17.5" fontWeight="500" fill="#fff" stroke="#fff" strokeWidth=".7" textLength="60">TRIAD</text></svg></li>
          <li><svg width="118" height="40" viewBox="0 0 118 40" role="img" aria-label="Orbito"><circle cx="17" cy="20" r="13" fill="none" stroke="#16a37b" strokeWidth="5.5" /><circle cx="27" cy="9" r="6.5" fill="#ffb224" /><text x="41" y="32" fontSize="33" fontWeight="500" fill="#16a37b" textLength="76">rbito</text></svg></li>
          <li className="is-words"><p>Works with the protocols <span>you already love and use</span></p></li>
          <li><svg width="123" height="36" viewBox="0 0 123 36" role="img" aria-label="elara"><circle cx="17" cy="18" r="14.5" fill="none" stroke="#111114" strokeWidth="4.5" /><circle cx="17" cy="18" r="4.5" /><text x="46" y="31" fontSize="36" textLength="76">elara</text></svg></li>
          <li><svg width="70" height="28" viewBox="0 0 70 28" role="img" aria-label="NXO"><rect width="66" height="28" rx="3" fill="#0f4c8a" /><text x="33" y="21" textAnchor="middle" fontSize="20" fontWeight="500" fill="#fff" stroke="#fff" textLength="50">NXO</text></svg></li>
        </ul>
      </section>
    </div>
  )
}
