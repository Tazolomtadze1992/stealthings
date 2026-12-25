import { useCallback, useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent } from 'react'
import type { DemoProps } from '../../shell/registry'
import { Mark, OUTPUTS, SENDERS, WALLETS } from './marks'
import './ag-hub.css'

/**
 * EVERYTHING MEETS IN THE MIDDLE
 * A map of what connects to what. Small lights run along the dashed lines, so you read it as one path: something comes
 * in from the top, reaches the hub, and goes out to everything else.
 *
 * HOW IT WORKS
 * 1. The three sources take turns, 3.4s each. The white thumb slides to the next one in 0.38s and its word darkens.
 * 2. At 0.42s one light leaves that word and takes 1s to the hub, easing off and easing in.
 * 3. The moment it lands, a soft grey halo grows out from behind the white circle to 2.4 times its size and fades, and
 *    three lights leave the hub on that same frame: left, right and down. They start fast and slow into the cards.
 *    Cause and effect share one frame, that is why it feels like the hub did it.
 * 4. A light is nine dashes on the same line, all with their fronts together: the longest (96px) is the faintest, the
 *    shortest (3px) is the bright head. That gives a tail that fades without any gradient, also round a bend.
 * 5. The lights run under the hub, the labels and the cards, so they slip in and out of sight by themselves.
 * 6. The whole map is drawn at 946 by 490 and scaled to fit, so on a phone it is the same drawing, only smaller.
 *
 * Spam-safe: a click picks the source at once. Lights already on their way finish, the ones that had not left never do.
 * Reduced motion: no lights. The thumb moves at once.
 * Differs from the original: there the switch is only a picture that runs by itself, here you can also press it (and use
 * the arrow keys). Names and marks are made up, Inter Tight stands in for ABC Diatype.
 */
const TURN = 3400, SLIDE = 380, IN_AT = 420, IN_FOR = 1000, OUT_FOR = 1000, HALO_FOR = 1000
const SOURCES = ['In-house', 'ACS', 'Identity manager']
const IN = ['M333 48C333 136 453 67.8 453 162', 'M473 48V161', 'M611 48C611 136 493 67.8 493 162']
const OUT = ['M421 214H210', 'M525 214H736', 'M473 266V423']
const DRAWN = [...IN, 'M473 266V330', 'M473 358V423', 'M210 214H421', 'M525 214H736']
const TAIL = [[96, 0.08], [74, 0.12], [56, 0.18], [42, 0.26], [30, 0.36], [20, 0.48], [12, 0.64], [6, 0.85], [3, 1]] // length, strength
const LONG = TAIL[0][0]

export default function Demo({ active = true }: DemoProps) {
  const root = useRef<HTMLDivElement>(null)
  const map = useRef<HTMLDivElement>(null)
  const routes = useRef<(SVGGElement | null)[]>([]) // three in, then three out
  const halo = useRef<HTMLElement>(null)
  const flying = useRef<Animation[]>([])
  const first = useRef(true)
  const [seen, setSeen] = useState(false)
  const [run, setRun] = useState({ source: 0, n: 0 }) // n goes up with every turn, so pressing the same one starts again
  const on = active && seen
  const go = useCallback((source: number) => setRun((r) => ({ source, n: r.n + 1 })), [])

  useLayoutEffect(() => {
    const fit = new ResizeObserver(([box]) => map.current!.style.setProperty('--scale', String(box.contentRect.width / 946)))
    fit.observe(map.current!)
    const watch = new IntersectionObserver((list) => setSeen(list[list.length - 1].isIntersecting), { threshold: 0.2 })
    watch.observe(map.current!)
    // Each dash waits just before the start of its line.
    for (const g of routes.current) for (const [i, p] of ([...g!.children] as SVGPathElement[]).entries()) {
      p.style.strokeDasharray = `${TAIL[i][0]} ${p.getTotalLength() + LONG * 2}`
      p.style.strokeDashoffset = String(TAIL[i][0])
    }
    return () => { fit.disconnect(); watch.disconnect() }
  }, [])

  // One turn.
  useEffect(() => {
    if (!on || matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const ahead = first.current ? SLIDE : 0 // the very first time the thumb is already there
    first.current = false
    const light = (route: number, delay: number, duration: number, easing: string) => {
      const paths = [...routes.current[route]!.children] as SVGPathElement[], len = paths[0].getTotalLength()
      return paths.map((p, i) => p.animate([{ strokeDashoffset: TAIL[i][0] }, { strokeDashoffset: TAIL[i][0] - len - LONG }], { delay, duration, easing }))
    }
    const lands = IN_AT + IN_FOR - ahead
    flying.current = [
      ...flying.current.filter((a) => a.playState === 'running'),
      ...light(run.source, IN_AT - ahead, IN_FOR, 'cubic-bezier(0.45, 0, 0.55, 1)'),
      ...OUT.flatMap((_, i) => light(IN.length + i, lands, OUT_FOR, 'cubic-bezier(0.25, 0.6, 0.4, 1)')),
      halo.current!.animate([{ transform: 'none', opacity: 1 }, { transform: 'scale(2.4)', opacity: 0 }], { delay: lands, duration: HALO_FOR, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' }),
    ]
    const next = setTimeout(() => go((run.source + 1) % SOURCES.length), TURN - ahead)
    return () => {
      clearTimeout(next)
      for (const a of flying.current) if (Number(a.currentTime) < Number(a.effect!.getTiming().delay)) a.cancel()
    }
  }, [run, on, go])
  // Switched off or out of sight: everything stops.
  useEffect(() => { if (on) return () => { flying.current.forEach((a) => a.cancel()); first.current = true } }, [on])

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]
    if (!step) return
    e.preventDefault()
    const to = (run.source + step + SOURCES.length) % SOURCES.length
    go(to)
    ;(e.currentTarget.querySelectorAll('button')[to] as HTMLElement).focus({ preventScroll: true })
  }

  return (
    <div ref={root} className="ag-hub">
      <section className="ag-hub-section">
        <header>
          <h2>Connect to existing systems.<span>Everything you like.</span></h2>
          <p>We make it easy to issue and manage mobile keys for every phone wallet via API for startups, access control integrators, and large enterprises.</p>
        </header>
        <div ref={map} className="ag-hub-map">
          <div className="ag-hub-drawing">
            <svg className="ag-hub-lines" width="946" height="490" viewBox="0 0 946 490" aria-hidden="true">
              {[84, 108, 132].map((r) => <circle key={r} cx="473" cy="214" r={r} />)}
              {DRAWN.map((d) => <path key={d} className="is-dashed" d={d} />)}
              {[...IN, ...OUT].map((d, i) => <g key={d} ref={(el) => { routes.current[i] = el }}>{TAIL.map(([l, o]) => <path key={l} d={d} opacity={o} className={l === 3 ? 'is-head' : ''} />)}</g>)}
            </svg>
            <div className="ag-hub-switch" role="radiogroup" aria-label="Where requests come from" onKeyDown={onKeyDown}>
              <i style={{ transform: `translateX(${run.source * 144}px)` }} />
              {SOURCES.map((s, i) => <button key={s} type="button" role="radio" aria-checked={i === run.source} tabIndex={i === run.source ? 0 : -1} onClick={() => go(i)}>{s}</button>)}
            </div>
            <div className="ag-hub-tray is-left"><ul>{SENDERS.map((m, i) => <li key={i}>{m}</li>)}</ul></div>
            <div className="ag-hub-tray is-right"><ul>{OUTPUTS.map((m, i) => <li key={i}>{m}</li>)}</ul></div>
            <i ref={halo} className="ag-hub-halo" />
            <div className="ag-hub-core"><Mark /></div>
            <span className="ag-hub-label" style={{ left: 266, top: 200 }}>Integrations</span>
            <span className="ag-hub-label" style={{ left: 589, top: 200 }}>Webhooks</span>
            <span className="ag-hub-label" style={{ left: 401, top: 330 }}>Platform integrations</span>
            <ul className="ag-hub-wallets">{WALLETS.map((m, i) => <li key={i}>{m}</li>)}</ul>
          </div>
        </div>
      </section>
    </div>
  )
}
