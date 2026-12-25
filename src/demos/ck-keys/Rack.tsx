import { useEffect, useId, useRef } from 'react'

const range = (n: number) => Array.from({ length: n }, (_, i) => i)
const Dark = ({ d, o = 0.5 }: { d: string; o?: number }) => <><path d={d} fill="#fff" fillOpacity=".03" transform="translate(0 .5)" /><path d={d} fill="#131316" fillOpacity={o} /></>
const bar = (x: number, y: number, w: number, h: number, r: number) => `M${x + r} ${y}h${w - 2 * r}a${r} ${r} 0 0 1 ${r} ${r}v${h - 2 * r}a${r} ${r} 0 0 1-${r} ${r}h-${w - 2 * r}a${r} ${r} 0 0 1-${r}-${r}v-${h - 2 * r}a${r} ${r} 0 0 1 ${r}-${r}Z`
const LINES = range(9).map((i) => bar(41.5 + (i % 3) * 10, 17.5 + Math.floor(i / 3) * 4, 8, 1, 0.25))
const HOLES = range(36).map((i) => [178 + (i % 6) * 3, 14 + Math.floor(i / 6) * 3])

/** Three servers. While `on`, every lamp runs its own loop with random on and off times, so they never blink together. */
export default function Rack({ on }: { on: boolean }) {
  const root = useRef<SVGSVGElement>(null), id = useId()
  useEffect(() => {
    if (!on) return
    const leds = [...root.current!.querySelectorAll('.ck-keys-led')], r = Math.random
    const loops = leds.map((el) => {
      const long = el.tagName === 'path' // the lines stay lit for about a second, the dots only flash
      const lit = long ? 1050 + 200 * r() : 200 * r(), rest = long ? 500 + 1500 * r() : 600 + 3500 * r(), fade = long ? 550 : 180
      const all = Math.max(lit + rest, lit + fade)
      return el.animate([{ opacity: 0 }, { opacity: 1, offset: (long ? 300 : 40) / (all + 300) }, { opacity: 1, offset: (lit + 40) / (all + 300) }, { opacity: 0, offset: (lit + 40 + fade) / (all + 300) }, { opacity: 0 }], { duration: all + 300, delay: (long ? 1600 : 1800) * r() - 150, iterations: Infinity })
    })
    return () => loops.forEach((a, i) => {
      const from = getComputedStyle(leds[i]).opacity
      a.cancel(); leds[i].animate([{ opacity: from }, { opacity: 0 }], 300)
    })
  }, [on])
  return (
    <svg ref={root} width="219" height="135" viewBox="0 0 219 135" fill="none">
      <defs>
        <linearGradient id={id + 'a'} gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="15.6" y2="81"><stop stopColor="#fff" stopOpacity=".1" /><stop offset=".63" stopOpacity="0" /></linearGradient>
        <linearGradient id={id + 'b'} x1="0" y1="0" x2="0" y2="1"><stop stopColor="#fff" stopOpacity=".07" /><stop offset=".06" stopColor="#fff" stopOpacity="0" /></linearGradient>
        <filter id={id + 'c'} x="-50%" y="-50%" width="200%" height="200%"><feDropShadow dx="0" dy="0" stdDeviation="1.5" floodColor="#5de3ff" floodOpacity=".8" /></filter>
      </defs>
      {[0, 46, 92].map((y) => (
        <g key={y} transform={`translate(0 ${y})`}>
          <rect x=".25" y=".25" width="218.5" height="42.5" rx="6.25" fill="#2f3037" stroke="#131316" strokeWidth=".5" />
          <rect x=".5" y=".5" width="218" height="42" rx="6" fill={`url(#${id}a)`} fillOpacity=".5" />
          <rect x=".5" y=".5" width="218" height="42" rx="6" fill={`url(#${id}b)`} />
          {[[6.5, 6.5], [6.5, 37.5], [212.5, 6.5], [212.5, 37.5]].map(([a, b]) => <Dark key={a + b} d={bar(a - 2, b - 2, 4, 4, 2)} />)}
          <Dark d={bar(5.5, 12.5, 2, 19, 1)} /><Dark d={bar(211.5, 12.5, 2, 19, 1)} />
          <circle cx="23.5" cy="22" r="9.5" stroke="#fff" strokeOpacity=".03" strokeWidth="3" /><circle cx="23.5" cy="21.5" r="9.5" stroke="#131316" strokeOpacity=".5" strokeWidth="3" />
          <Dark o={0.85} d={range(27).map((i) => bar(79.5 + i * 3, 16.5, 2, 11, 0.5)).join('')} />
          <Dark o={0.7} d={bar(173.5, 9.5, 24, 24, 4.5)} />
          <Dark d={LINES.join('')} />
          <g fill="#131316" fillOpacity=".5">{HOLES.map(([a, b], i) => <circle key={i} cx={a} cy={b} r=".75" />)}</g>
          <g filter={`url(#${id}c)`}>
            {LINES.map((d) => <path key={d} className="ck-keys-led" d={d} />)}
            {HOLES.map(([a, b], i) => <circle key={i} className="ck-keys-led" cx={a} cy={b} r=".75" />)}
          </g>
        </g>
      ))}
    </svg>
  )
}
