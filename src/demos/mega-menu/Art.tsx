import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react'
import { MARK_H, MARK_W, OUTLINES } from '../ag-hero/mark'

/* The six drawings. Each is pale gray until `on` is true, then it does its one thing and stays there.
   `show` is true while the dropdown with this drawing is open (only the digits use it).
   When `on` ends, the blue part fades where it is (0.2s) and only then goes back to its start, unseen. */

type Art = { on: boolean; show: boolean }
const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches
const SOFT = 'cubic-bezier(0.65, 0, 0.35, 1)', OUT = 'cubic-bezier(0.33, 1, 0.68, 1)'

/** Runs `start` when the drawing wakes. What `start` returns is called `later` ms after it goes back to sleep. */
function useAwake(on: boolean, later: number, start: () => () => void) {
  const end = useRef<() => void>(undefined), timer = useRef(0), run = useRef(start)
  useEffect(() => { run.current = start })
  useEffect(() => {
    if (!on) return
    clearTimeout(timer.current); end.current?.()
    end.current = run.current()
    return () => { timer.current = window.setTimeout(() => { end.current?.(); end.current = undefined }, later) }
  }, [on, later])
  useEffect(() => () => { clearTimeout(timer.current); end.current?.() }, [])
}

/* ---- Guides: the mark is drawn in blue over its own dashes, one outline after another, the middle ones first ---- */
const DRAW = 900, NEXT = 70
export function Guides({ on }: Art) {
  const pens = useRef<SVGGElement>(null)
  useAwake(on, 220, () => {
    const far = (p: SVGPathElement) => { const b = p.getBBox(); return Math.hypot(b.x + b.width / 2 - MARK_W / 2, b.y + b.height / 2 - MARK_H / 2) }
    const order = [...pens.current!.children].map((p) => p as SVGPathElement).sort((a, b) => far(a) - far(b)), quiet = still()
    const runs = order.map((p, i) => p.animate([{ strokeDashoffset: quiet ? 0 : 1 }, { strokeDashoffset: 0 }], { duration: quiet ? 1 : DRAW, delay: quiet ? 0 : i * NEXT, easing: SOFT, fill: 'both' }))
    return () => runs.forEach((r) => r.cancel())
  })
  const fade = (id: string, x1: number, y1: number, x2: number, y2: number, a: number, b: number, c: number) => (
    <linearGradient id={`mega-menu-${id}`} gradientUnits="userSpaceOnUse" {...{ x1, y1, x2, y2 }}>{[[0, 0], [a, 1], [b, 1], [c, 0]].map(([at, o]) => <stop key={at} offset={at} stopColor="#d9d9de" stopOpacity={o} />)}</linearGradient>
  )
  return (
    <svg className="mega-menu-guides" data-on={on || undefined} width="428" height="560" viewBox="0 0 428 560">
      <defs>{fade('a', -19, 168, 696, -23, 0.09, 0.41, 1)}{fade('b', 45, 59, 45, 870, 0.18, 0.39, 0.6)}{fade('c', -19, 517, 696, 326, 0.09, 0.41, 1)}</defs>
      <g strokeDasharray="3 4" strokeLinecap="square"><path d="M-268 234.8 696-23.5" stroke="url(#mega-menu-a)" /><path d="M45.5-334 45.499 870" stroke="url(#mega-menu-b)" /><path d="M-268 583.8 696 325.5" stroke="url(#mega-menu-c)" /></g>
      <circle cx="214" cy="280" r="152.75" strokeWidth="1.5" /><circle cx="214" cy="280" r="168.5" stroke="#eeeef0" />
      <g transform={`translate(${214 - MARK_W / 2} ${280 - MARK_H / 2})`} strokeWidth="1.5">
        <path className="mega-menu-dashes" d={OUTLINES.join('')} />
        <g ref={pens} className="mega-menu-blue">{OUTLINES.map((d) => <path key={d} d={d} pathLength="1" strokeDasharray="1 1" strokeDashoffset="1" strokeLinecap="round" />)}</g>
      </g>
    </svg>
  )
}

/* ---- Tools: a code that keeps changing, until a line passes over it and finds five digits ---- */
const COLS = 13, X0 = 45.55, PITCH = 15.59, Y0 = 30.61, LINE = 25
const WAVE = { every: 1300, spread: 4, share: 0.55 } // ms, ms per px from the middle, how many digits change
const SCAN = { time: 820, from: 254, to: 36, appear: 140, leave: 160 }
const FOUND = { first: COLS + 2, digits: '10101' } // in the second row, digits 3 to 7
const CODE = '010001100100100100110000000001101011001'
const middle = (i: number) => X0 + PITCH * (i % COLS) + 5.4
const reach = (i: number) => Math.hypot(middle(i) - middle(6), (Math.floor(i / COLS) - 1) * LINE)
export function Tools({ on, show }: Art) {
  const [code, setCode] = useState(() => [...CODE])
  const [hits, setHits] = useState(0) // how many of the five the line has passed
  const held = useRef(0), head = useRef<SVGGElement>(null), digits = useRef<(SVGGElement | null)[]>([]), raf = useRef(0)

  // The code changes in waves that start in the middle and run out to the corners.
  useEffect(() => {
    if (!show || still()) return
    const out = new Set<number>()
    const wave = () => CODE.split('').forEach((_, i) => {
      if (Math.random() > WAVE.share) return
      const t = window.setTimeout(() => {
        out.delete(t)
        const spot = FOUND.first + FOUND.digits.length - 1 - i // the line comes from the right, so the last digit is found first
        if (spot < 0 || spot >= held.current) setCode((now) => now.map((v, n) => (n === i ? (v === '0' ? '1' : '0') : v)))
      }, reach(i) * WAVE.spread)
      out.add(t)
    })
    wave()
    const timer = setInterval(wave, WAVE.every)
    return () => { clearInterval(timer); out.forEach(clearTimeout) }
  }, [show])

  useEffect(() => {
    const find = (n: number) => {
      const i = FOUND.first + FOUND.digits.length - n
      held.current = n; setHits(n)
      setCode((now) => now.map((v, k) => (k === i ? FOUND.digits[i - FOUND.first] : v)))
      return digits.current[i]!
    }
    const place = (x: number, seen: number) => { head.current!.setAttribute('transform', `translate(${x.toFixed(2)} 0)`); head.current!.setAttribute('opacity', seen.toFixed(3)) }
    const fade = (time: number) => {
      const from = +head.current!.getAttribute('opacity')!, t0 = performance.now()
      const step = (now: number) => { const t = Math.min(1, (now - t0) / time); head.current?.setAttribute('opacity', (from * (1 - t)).toFixed(3)); if (t < 1) raf.current = requestAnimationFrame(step) }
      cancelAnimationFrame(raf.current)
      if (from) raf.current = requestAnimationFrame(step)
    }
    if (!on) { fade(120); held.current = 0; setHits(0); return }
    if (still()) { for (let n = 1; n <= 5; n++) find(n); return }
    const t0 = performance.now()
    const step = (now: number) => {
      const t = Math.min(1, (now - t0) / SCAN.time), x = SCAN.from + (SCAN.to - SCAN.from) * (0.5 - 0.5 * Math.cos(Math.PI * t))
      place(x, Math.min(1, (now - t0) / SCAN.appear))
      while (held.current < 5 && x < middle(FOUND.first + 4 - held.current) - 1) find(held.current + 1).animate([{ opacity: 0, transform: 'translateY(-4px)', filter: 'blur(4px)' }, { opacity: 1, transform: 'translateY(0)', filter: 'blur(0px)' }], { duration: 460, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' })
      if (t < 1) raf.current = requestAnimationFrame(step); else fade(SCAN.leave)
    }
    cancelAnimationFrame(raf.current)
    raf.current = requestAnimationFrame(step)
  }, [on])
  useEffect(() => () => cancelAnimationFrame(raf.current), [])

  return (
    <svg className="mega-menu-tools" data-found={hits === 5 || undefined} width="289" height="144" viewBox="0 0 289 144">
      <rect className="mega-menu-ground" x="74" y="50" width="79" height="28" rx="8" />
      {code.map((v, i) => (
        <g key={i} transform={`translate(${X0 + PITCH * (i % COLS)} ${Y0 + LINE * Math.floor(i / COLS)})`}>
          <g ref={(el) => { digits.current[i] = el }} data-hit={(i >= FOUND.first + 5 - hits && i < FOUND.first + 5) || undefined}>{v === '0' ? <ellipse cx="5.4" cy="7.85" rx="4.4" ry="6.85" /> : <path d="M1.2 3.9 5.6 1.1V14.6M1.2 14.6h8.6" />}</g>
        </g>
      ))}
      <g ref={head} opacity="0" strokeWidth="1.5"><path d="M-1.5 21v86" stroke="#fff" /><path d="M0 21v86" strokeLinecap="round" /></g>
    </svg>
  )
}

/* ---- Case studies: a line runs along the curve to the end, then comes back half way and stays ---- */
const CURVE = 'M39 101.5C87 101.5 105.5 72 124.5 58.2C130.5 53.8 136.8 51 144 51C174 51 182.5 100.5 249.5 100.5'
const GO = 1400, WAIT = 350, BACK = 900, HALF = 124
export function Cases({ on }: Art) {
  const curve = useRef<SVGPathElement>(null), mark = useRef<SVGGElement>(null), raf = useRef(0)
  const place = (k: number) => {
    const p = curve.current!
    p.style.strokeDashoffset = String(1 - k)
    mark.current!.setAttribute('transform', `translate(${p.getPointAtLength(k * p.getTotalLength()).x.toFixed(2)} 0)`)
  }
  useLayoutEffect(() => { place(0) }, [])
  useAwake(on, 220, () => {
    const p = curve.current!, ease = (v: number) => (v < 0.5 ? 4 * v ** 3 : 1 - (-2 * v + 2) ** 3 / 2)
    let low = 0, high = 1
    for (let i = 0; i < 20; i++) { const m = (low + high) / 2; if (p.getPointAtLength(m * p.getTotalLength()).x < HALF) low = m; else high = m }
    if (still()) { place(low); return () => place(0) }
    const t0 = performance.now()
    const step = (now: number) => {
      const t = now - t0
      place(t < GO ? ease(t / GO) : t < GO + WAIT ? 1 : 1 - (1 - low) * ease(Math.min(1, (t - GO - WAIT) / BACK)))
      if (t < GO + WAIT + BACK) raf.current = requestAnimationFrame(step)
    }
    place(0)
    raf.current = requestAnimationFrame(step)
    return () => { cancelAnimationFrame(raf.current); place(0) }
  })
  return (
    <svg className="mega-menu-cases" data-on={on || undefined} width="289" height="144" viewBox="0 0 289 144">
      <rect x="39.25" y="21.25" width="210.5" height="89.5" strokeWidth="1.5" /><path d="M39 101c69 0 70.5-26 105.5-26S182 101 250 101" />
      <path d="M81.8 22v88M123.6 22v88M165.4 22v88M207.2 22v88" strokeDasharray="2 4" strokeLinecap="square" />
      <g className="mega-menu-blue"><path ref={curve} d={CURVE} pathLength="1" strokeWidth="2" strokeDasharray="1" /><g ref={mark} strokeWidth="1.5"><path d="M0 14v104" strokeLinecap="round" /><path d="M-1.5 14v104" stroke="#fff" /></g></g>
    </svg>
  )
}

/* ---- Employee badges: the word on the badge turns into noise and reads itself out again as somebody's job ---- */
const JOBS = ['Night Shift', 'Front Desk', 'Head Gardener', 'Workshop Two', 'Post Room', 'Chief Baker']
const BLOCKS = '░▒▓', SIGNS = '.:-=+*#%@' // far from being read, and nearly read (light at the front, dense behind)
const READ = { hold: 250, sweep: 600, band: 0.4, flick: 70, change: 0.35 }
const any = (set: string | string[]) => set[Math.floor(Math.random() * set.length)]
export function Badge({ on }: Art) {
  const [job, setJob] = useState(JOBS[0]), [noise, setNoise] = useState<string[]>([]), [wide, setWide] = useState(0)
  const last = useRef(0), raf = useRef(0), name = useRef<HTMLSpanElement>(null)
  useAwake(on, 0, () => {
    const pick = JOBS[last.current = (last.current + 1) % JOBS.length], t0 = performance.now()
    setJob(pick)
    if (still()) { setNoise([]); return () => {} }
    let now = [...pick].map(() => any(BLOCKS)), flick = t0
    setNoise(now)
    const step = (t: number) => {
      const turn = t - flick >= READ.flick, at = (t - t0 - READ.hold) / READ.sweep
      if (at >= 1) { setNoise([]); return }
      if (turn) flick = t
      now = now.map((v, i) => {
        const deep = at < 0 ? -1 : (at * (1 + READ.band) - i / pick.length) / READ.band
        if (deep < 0) return turn && Math.random() < READ.change ? any(BLOCKS) : v
        return deep < 1 ? (turn || BLOCKS.includes(v) ? SIGNS[Math.min(8, Math.floor(deep * 9 * (0.55 + Math.random() * 0.7)))] : v) : ''
      })
      setNoise(now)
      raf.current = requestAnimationFrame(step)
    }
    raf.current = requestAnimationFrame(step)
    return () => cancelAnimationFrame(raf.current)
  })
  useLayoutEffect(() => { setWide(name.current!.offsetWidth) }, [job])
  return (
    <div className="mega-menu-badge" data-on={on || undefined}>
      <svg width="276" height="164" viewBox="0 0 276 164">
        <g strokeDasharray="3 4" stroke="#eeeef0"><path d="M0 118.5h276M32.5 0v164M243.5 0v164" /></g>
        <path d="M52 164V56a26 26 0 0 1 26-26h120a26 26 0 0 1 26 26v108" strokeWidth="1.5" fill="#fff" /><path d="M60 164V60a22 22 0 0 1 22-22h112a22 22 0 0 1 22 22v104" stroke="#eeeef0" />
        <path d="M120 0v48M156 0v48" /><rect x="112" y="44" width="52" height="8" rx="4" fill="#fff" strokeWidth="1.5" />
        <rect x="164" y="72" width="36" height="42" rx="6" /><circle cx="182" cy="87" r="6.5" /><path d="M170 113.5c0-17 24-17 24 0" /><path d="M76 138h56M76 150h34" strokeWidth="5" stroke="#eeeef0" strokeLinecap="round" />
      </svg>
      <div className="mega-menu-word" style={{ '--wide': `${Math.max(70, wide + 10)}px` } as CSSProperties}>
        <i /><span>Employee</span><span ref={name}>{[...job].map((c, i) => <b key={i} data-noise={(c !== ' ' && noise[i]) || undefined}>{c}</b>)}</span>
      </div>
    </div>
  )
}

/* ---- Hotel keys: the light in the lock flickers twice and stays, then the handle goes down ---- */
export function Handle({ on }: Art) {
  const slot = useRef<SVGRectElement>(null), lever = useRef<SVGGElement>(null), runs = useRef<Animation[]>([])
  const stop = () => { runs.current.forEach((r) => r.cancel()); runs.current = [] }
  useEffect(() => {
    if (still()) return
    const light = slot.current!, arm = lever.current!
    if (on) {
      stop()
      const hard = (fill: string) => ({ fill, easing: 'steps(1, end)' }), off = '#eeeef0', lit = '#285df5'
      runs.current = [
        light.animate([hard(off), hard(lit), hard(off), hard(lit), hard(off), { fill: lit }], { duration: 450, fill: 'forwards' }),
        arm.animate([{ transform: 'rotate(0deg)' }, { transform: 'rotate(44deg)', offset: 0.7 }, { transform: 'rotate(40deg)' }], { duration: 360, delay: 570, easing: OUT, fill: 'both' }),
      ]
    } else if (runs.current.length) { // back from wherever both are now
      const fill = getComputedStyle(light).fill, transform = getComputedStyle(arm).transform
      stop()
      runs.current = [light.animate([{ fill }, { fill: '#eeeef0' }], { duration: 300, easing: 'cubic-bezier(0, 0, 0.2, 1)' }), arm.animate([{ transform }, { transform: 'rotate(0deg)' }], { duration: 260, easing: OUT })]
    }
  }, [on])
  useEffect(() => stop, [])
  return (
    <svg className="mega-menu-handle" data-on={on || undefined} width="276" height="144" viewBox="0 0 276 144">
      <path d="M78.5 0v144" strokeWidth="1.5" /><path d="M71.5 0v144" stroke="#eeeef0" /><g strokeDasharray="3 4" stroke="#eeeef0"><path d="M0 72.5h276M118.5 0v144" /></g>
      <rect x="101" y="16" width="35" height="112" rx="17.5" fill="#fff" strokeWidth="1.5" /><rect ref={slot} className="mega-menu-slot" x="110" y="27" width="17" height="5" rx="2.5" />
      <circle cx="118.5" cy="105" r="5" /><path d="M118.5 110v7" />
      <g ref={lever} className="mega-menu-lever"><path d="M118.5 65h62a7 7 0 0 1 0 14h-62Z" fill="#fff" strokeWidth="1.5" /><circle cx="118.5" cy="72" r="12" fill="#fff" strokeWidth="1.5" /></g>
    </svg>
  )
}

/* ---- Multi-family keys: six windows come on in no clear order, and the trees lean in a light wind ---- */
const FLOORS = [98, 142, 186, 230], LIT = [2, 5, 8, 11, 12, 15], ORDER = [2, 5, 0, 4, 1, 3]
const TREES = [ // x of the trunk, height, then how far it leans, how far back, how long a sway takes, when the wind gets there
  { x: 27, h: 34, lean: 2, back: -0.5, sway: 2300, wait: 0 }, { x: 250, h: 34, lean: 1.8, back: -0.5, sway: 2100, wait: 320 },
  { x: 45, h: 56, lean: 2.5, back: -0.6, sway: 2700, wait: 60 }, { x: 232, h: 56, lean: 2.2, back: -0.6, sway: 2500, wait: 260 },
]
export function Building({ on }: Art) {
  const root = useRef<SVGSVGElement>(null), runs = useRef<Animation[]>([])
  const stop = () => { runs.current.forEach((r) => r.cancel()); runs.current = [] }
  useEffect(() => {
    if (still()) return
    const all = (c: string) => [...root.current!.querySelectorAll<SVGElement>(c)], glass = all('.mega-menu-glass'), trees = all('.mega-menu-tree'), slow = 'cubic-bezier(0, 0, 0.2, 1)'
    if (on) {
      stop()
      glass.forEach((g, k) => runs.current.push(g.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 300, delay: ORDER.indexOf(k) * 110, easing: slow, fill: 'both' })))
      trees.forEach((tree, k) => {
        const { lean, back, sway, wait } = TREES[k]
        const gust = tree.animate([{ transform: 'rotate(0deg)' }, { transform: `rotate(${lean}deg)` }], { duration: 700, delay: wait, easing: OUT, fill: 'forwards' })
        runs.current.push(gust)
        gust.finished.then(() => runs.current.push(tree.animate([{ transform: `rotate(${lean}deg)` }, { transform: `rotate(${back}deg)` }], { duration: sway / 2, easing: 'ease-in-out', iterations: Infinity, direction: 'alternate' })), () => {})
      })
    } else if (runs.current.length) {
      const seen = glass.map((g) => getComputedStyle(g).opacity), lean = trees.map((t) => getComputedStyle(t).transform)
      stop()
      glass.forEach((g, k) => runs.current.push(g.animate([{ opacity: seen[k] }, { opacity: 0 }], { duration: 300, easing: slow })))
      trees.forEach((t, k) => runs.current.push(t.animate([{ transform: lean[k] }, { transform: 'rotate(0deg)' }], { duration: 600, easing: OUT })))
    }
  }, [on])
  useEffect(() => stop, [])
  return (
    <svg ref={root} className="mega-menu-building" data-on={on || undefined} width="276" height="410" viewBox="0 0 276 410">
      <g strokeDasharray="3 4" stroke="#eeeef0"><path d="M62.5 0v410M214.5 0v410M0 76.5h276" /></g>
      <g strokeWidth="1.5" fill="#fff"><path d="M78 77V52h121v25" /><path d="M70 77h137v265H70Z" /><path d="M64 77h149M54 342h169" /></g><path d="M0 342.5h276" />
      <path d="M78 64.5h121" stroke="#eeeef0" />
      {FLOORS.flatMap((y, f) => [0, 1, 2, 3].map((c) => {
        const x = 82 + c * 30.5, lit = LIT.includes(f * 4 + c), pane = <><rect x={x} y={y} width="22" height="30" rx="1.5" /><path d={`M${x + 11} ${y}v30M${x} ${y + 12}h22`} /></>
        return <g key={`${f}${c}`}>{pane}{lit && <g className="mega-menu-glass">{pane}</g>}</g>
      }))}
      <path d="M120 342v-50h37v50M138.5 292v50" strokeWidth="1.5" /><path d="M133 318v6M144 318v6M112 292h53" />
      <path d="M82 300h24v26H82ZM171 300h24v26h-24Z" />
      {TREES.map(({ x, h }) => <path key={x} className="mega-menu-tree" style={{ transformOrigin: `${x}px 342px` }} fill="#fff" d={`M${x} 342v-${h}M${x} ${342 - h * 0.45}c-${h * 0.36} 0-${h * 0.34}-${h * 0.36}-${h * 0.2}-${h * 0.46}c-${h * 0.04}-${h * 0.42} ${h * 0.44}-${h * 0.42} ${h * 0.4} 0c${h * 0.14} ${h * 0.1} ${h * 0.16} ${h * 0.46}-${h * 0.2} ${h * 0.46}Z`} />)}
    </svg>
  )
}
