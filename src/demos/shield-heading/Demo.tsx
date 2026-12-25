import { useState, useSyncExternalStore, type CSSProperties } from 'react'
import type { DemoProps } from '../../shell/registry'
import { useAutoplay } from '../../shell/useAutoplay'
import './shield-heading.css'

/**
 * SHIELD HEADING
 * The top of a security page. A glass shield stands in front of part of the heading, and the letters behind the glass
 * are out of focus.
 *
 * HOW IT WORKS
 * 1. There is no real glass. The heading is written twice in exactly the same spot: one copy is sharp, one is blurred.
 * 2. Each copy is cut with the same outline. The blurred one shows only inside the shield's right part, the sharp one
 *    only outside it. The outline comes from the same list of points that draws the shield (`SHIELD` below), so if you
 *    move a corner of the shield, the cut in the letters moves with it.
 * 3. The blur sits inside the cut, not outside. That keeps the edge of the glass crisp while the letters are soft.
 *    The blurred letters also get paler towards the edge, like thicker glass.
 * 4. The shield is three shapes inside each other. Every one is see-through on the left and solid on the right, so the
 *    left side melts into the page and only the right side looks like an object.
 * 5. Everything is measured in one unit (--u). It is 1px on a wide page and shrinks on a phone, so shield, letters and
 *    cut always stay aligned.
 *
 * Timing, read from the video (about): the layers fade in one after the other from 0 to 1s, the words come in one by
 * one from 1.1s, each rising a few pixels out of a blur, and the small text follows from 1.5s. All still at 2.4s. Then
 * nothing moves any more. Switching between dark and light plays it again.
 * Reduced motion: everything is simply there.
 * Differs from the original: own name, logo and small texts. The video shows both themes in one take, so the round
 * theme button in the header is mine. Exact greys and the way one layer arrives (fade plus a little growth) are guesses.
 */

type Pt = [x: number, y: number]
// Right half of each layer, measured from the middle of the shield. The left half is the mirror image.
const SHIELD: Pt[][] = [
  [[0, -262], [205, -210], [205, 145], [0, 263]],
  [[0, -215], [166, -167], [166, 115], [0, 213]],
  [[0, -167], [125, -130], [125, 90], [0, 160]],
]
const ROUND = [16, 12, 10]
const full = (h: Pt[]): Pt[] => [...h, ...h.slice(1, -1).reverse().map(([x, y]): Pt => [-x, y])]

/** A closed shape with soft corners. */
function outline(pts: Pt[], r: number) {
  const toward = ([ax, ay]: Pt, [bx, by]: Pt) => { const k = r / Math.hypot(bx - ax, by - ay); return `${(ax + (bx - ax) * k).toFixed(2)} ${(ay + (by - ay) * k).toFixed(2)}` }
  return pts.map((p, i) => {
    const before = pts[(i + pts.length - 1) % pts.length], after = pts[(i + 1) % pts.length]
    return `${i ? 'L' : 'M'}${toward(p, before)} Q${p.join(' ')} ${toward(p, after)}`
  }).join(' ') + 'Z'
}

// The glass covers the letters from GLASS_FROM to the shield's right edge. HEAD_Y: middle of the heading.
const GLASS_FROM = 80, HEAD_Y = -83
/** Height of the shield's upper right edge at `x`, and of the lower one. */
const edge = ([ax, ay]: Pt, [bx, by]: Pt, x: number) => ay + ((by - ay) * (x - ax)) / (bx - ax)
const [top, upper, lower, bottom] = SHIELD[0]
const GLASS: Pt[] = [[GLASS_FROM, edge(top, upper, GLASS_FROM)], upper, lower, [GLASS_FROM, edge(lower, bottom, GLASS_FROM)]]
const css = (pts: Pt[]) => pts.map(([x, y]) => `calc(50% + ${x} * var(--u)) calc(50% + ${(y - HEAD_Y).toFixed(1)} * var(--u))`).join(', ')
const BIG: Pt[] = [[-900, -900], [900, -900], [900, 900], [-900, 900], [-900, -900]]
const inside = `polygon(${css(GLASS)})`
const outside = `polygon(evenodd, ${css([...BIG, ...GLASS, GLASS[0]])})`

const WORDS = ['Security', 'and', 'Privacy']
const Words = () => WORDS.map((w, i) => <span key={w}><span className="shield-heading-word" style={{ '--i': i } as CSSProperties}>{w}</span>{i < 2 && ' '}</span>)

const query = '(prefers-color-scheme: dark)'
const useSystemDark = () => useSyncExternalStore((f) => { const m = matchMedia(query); m.addEventListener('change', f); return () => m.removeEventListener('change', f) }, () => matchMedia(query).matches)

export default function Demo({ autoplay }: DemoProps) {
  const system = useSystemDark()
  const [picked, setPicked] = useState<boolean | null>(null)
  const [run, setRun] = useState(0) // a new number builds the scene again, which plays the entrance from the start
  const dark = picked ?? system

  useAutoplay(autoplay, async ({ wait }) => {
    setPicked(true); setRun((n) => n + 1); await wait(4200)
    setPicked(false); setRun((n) => n + 1); await wait(4200)
  })

  return (
    <section className="shield-heading" data-theme={dark ? 'dark' : 'light'}>
      <header className="shield-heading-nav">
        <span className="shield-heading-logo"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 1v14M1 8h14M3 3l10 10M13 3 3 13" /></svg>Northward</span>
        <nav aria-label="Main">{['Product', 'Resources', 'Company', 'Support'].map((t) => <a key={t} href="#" onClick={(e) => e.preventDefault()}>{t}</a>)}</nav>
        <span className="shield-heading-right">
          <button type="button" className="shield-heading-theme" aria-label="Dark theme" aria-pressed={dark} onClick={() => { setPicked(!dark); setRun((n) => n + 1) }}>
            <svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="5.25" /><path d="M8 2.75a5.25 5.25 0 0 1 0 10.5z" /></svg>
          </button>
          <button type="button" className="shield-heading-open">Open app<kbd>O</kbd></button>
        </span>
      </header>
      <div className="shield-heading-sub">
        <span>Resources<i>/</i><b>Security and Privacy</b></span>
        <span className="shield-heading-links">SOC 2 report<i />Data, Privacy &amp; Terms<i />›</span>
      </div>

      <div className="shield-heading-scene" key={run}>
        <svg className="shield-heading-shield" viewBox="-240 -280 480 560" aria-hidden="true">
          <defs>
            {['fill', 'line'].map((k) => (
              <linearGradient key={k} id={`shield-heading-${k}`} x1="0" x2="1"><stop offset="0.04" className={`shield-heading-${k}-a`} /><stop offset="1" className={`shield-heading-${k}-b`} /></linearGradient>
            ))}
          </defs>
          {SHIELD.map((half, i) => <path key={i} className="shield-heading-layer" style={{ '--i': i } as CSSProperties} d={outline(full(half), ROUND[i])} fill="url(#shield-heading-fill)" stroke="url(#shield-heading-line)" />)}
          <path className="shield-heading-layer shield-heading-rim" style={{ '--i': 1 } as CSSProperties} d="M-166-155V102" />
        </svg>
        <div className="shield-heading-glow" aria-hidden="true" />
        <h2 className="shield-heading-title">
          <span style={{ clipPath: outside }}><Words /></span>
          <span className="shield-heading-behind" style={{ clipPath: inside }} aria-hidden="true"><span><Words /></span></span>
        </h2>
        <p className="shield-heading-text">Northward is built to help you understand and fix problems while keeping your data safe and secure.</p>
      </div>
    </section>
  )
}
