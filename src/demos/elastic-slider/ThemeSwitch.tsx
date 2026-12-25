/**
 * Lorenzo's theme switch: System / Light / Dark. It switches on HOVER, you never have to click.
 *
 * HOW IT WORKS
 * - There are two copies of the three icons. The bottom row is plain. The top row sits on a darker gradient
 *   and is cut down to a pill with `clip-path: inset(5px R% 5px L% round 17px)`. Moving the selection only
 *   moves the two sides of that cut-out.
 * - The pill's two edges are animated separately, both expo-out: the leading edge takes 0.5s, the trailing
 *   edge 1s. So the pill stretches towards the new icon and then gathers itself.
 * - Inside the cut-out every icon is shifted 7px per step away from the active one, so the icons slide in
 *   from the side as the pill arrives (0.5s).
 * - A ring (masked radial gradient, so only its corners show) follows the same two edges.
 */
import { animate, useMotionValue, useReducedMotion } from 'motion/react'
import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react'
import './theme-switch.css'

export type ThemeChoice = 'system' | 'light' | 'dark'
export type Theme = 'light' | 'dark'

const ICONS: { value: ThemeChoice; label: string; path: string }[] = [
  { value: 'system', label: 'System', path: 'M2.5,5.25c0-1.795,1.455-3.25,3.25-3.25h4.5c1.795,0,3.25,1.455,3.25,3.25v8.75H2.5V5.25ZM5.75,3.5c-.966,0-1.75.784-1.75,1.75v7.25h8v-7.25c0-.966-.783-1.75-1.75-1.75h-4.5ZM5,5.5c0-.552.448-1,1-1h4c.552,0,1,.448,1,1v3.5h-6v-3.5ZM8.5,11.5h2.5v-1.5h-2.5v1.5Z' },
  { value: 'light', label: 'Light', path: 'M8.75,2v-.75h-1.5v1.75h1.5v-1ZM8,10c1.105,0,2-.895,2-2s-.895-2-2-2-2,.895-2,2,.895,2,2,2ZM8,11.5c1.933,0,3.5-1.567,3.5-3.5s-1.567-3.5-3.5-3.5-3.5,1.567-3.5,3.5,1.567,3.5,3.5,3.5ZM8.75,13v1.75h-1.5v-1.75h1.5ZM13,7.25h1.75v1.5h-1.75v-1.5ZM2,7.25h-.75v1.5h1.75v-1.5h-1ZM11.005,3.934l.53-.53.177-.177.53-.53,1.061,1.061-.53.53-.177.177-.53.53-1.061-1.061ZM3.227,11.712l-.53.53,1.061,1.061.53-.53.177-.177.53-.53-1.061-1.061-.53.53-.177.177ZM3.934,4.995l-.53-.53-.177-.177-.53-.53,1.061-1.061.53.53.177.177.53.53-1.061,1.061ZM11.712,12.773l.53.53,1.061-1.061-.53-.53-.177-.177-.53-.53-1.061,1.061.53.53.177.177Z' },
  { value: 'dark', label: 'Dark', path: 'M12.5,2.25v1.25h1.25v1.5h-1.25v1.25h-1.5v-1.25h-1.25v-1.5h1.25v-1.25h1.5ZM5.255,4.755c-.921.78-1.505,1.945-1.505,3.245,0,2.347,1.903,4.25,4.25,4.25,1.3,0,2.465-.584,3.245-1.505-.081.003-.163.005-.245.005-3.176,0-5.75-2.574-5.75-5.75,0-.082.002-.164.005-.245ZM2.25,8c0-2.489,1.581-4.607,3.792-5.408l.961.961c-.163.451-.253.938-.253,1.447,0,2.347,1.903,4.25,4.25,4.25.509,0,.997-.089,1.447-.253l.96.961c-.8,2.211-2.918,3.792-5.408,3.792-3.176,0-5.75-2.574-5.75-5.75Z' },
]
const Icon = ({ path }: { path: string }) => <svg viewBox="0 0 16 16" aria-hidden="true"><path d={path} /></svg>

const darkQuery = '(prefers-color-scheme: dark)'
const subscribeSystem = (cb: () => void) => { const mq = matchMedia(darkQuery); mq.addEventListener('change', cb); return () => mq.removeEventListener('change', cb) }

const expoOut = (t: number) => (t === 1 ? 1 : 1 - Math.pow(2, -10 * t))

/** Reports 'light' or 'dark' through onTheme. Put that on the demo's root as data-theme. */
export function ThemeSwitch({ initial = 'light', onTheme }: { initial?: ThemeChoice; onTheme: (theme: Theme) => void }) {
  const [choice, onChange] = useState<ThemeChoice>(initial)
  const systemDark = useSyncExternalStore(subscribeSystem, () => matchMedia(darkQuery).matches)
  const theme: Theme = choice === 'system' ? (systemDark ? 'dark' : 'light') : choice
  useEffect(() => onTheme(theme), [theme, onTheme])

  const reduced = useReducedMotion()
  const active = useRef<HTMLButtonElement>(null)
  const overlay = useRef<HTMLDivElement>(null)
  const ring = useRef<HTMLDivElement>(null)
  const left = useMotionValue(5)
  const right = useMotionValue(35)
  const movingRight = useRef(true)
  const index = ICONS.findIndex((i) => i.value === choice)

  const select = (next: ThemeChoice) => {
    if (next === choice) return
    movingRight.current = ICONS.findIndex((i) => i.value === next) > index
    onChange(next)
  }

  const draw = (l: number, r: number) => {
    if (!overlay.current || !ring.current) return
    const width = overlay.current.offsetWidth
    overlay.current.style.clipPath = `inset(5px ${(100 - (r / width) * 100).toFixed()}% 5px ${((l / width) * 100).toFixed()}% round 17px)`
    ring.current.style.transform = `translateX(${l}px)`
    ring.current.style.width = `${r - l}px`
  }

  // Start on the active button without animating.
  useLayoutEffect(() => {
    if (!active.current) return
    left.jump(active.current.offsetLeft)
    right.jump(active.current.offsetLeft + active.current.offsetWidth)
    draw(left.get(), right.get())
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    if (!active.current) return
    const { offsetLeft, offsetWidth } = active.current
    const slow = reduced ? 0 : 1, fast = reduced ? 0 : 0.5
    const a = animate(left, offsetLeft, { duration: movingRight.current ? slow : fast, ease: expoOut, onUpdate: (v) => draw(v, right.get()) })
    const b = animate(right, offsetLeft + offsetWidth, { duration: movingRight.current ? fast : slow, ease: expoOut, onUpdate: (v) => draw(left.get(), v) })
    return () => { a.stop(); b.stop() }
  }, [choice, reduced, left, right])

  return (
    <div className="elastic-slider-theme" role="radiogroup" aria-label="Theme">
      <div className="elastic-slider-theme-ring" ref={ring} />
      {ICONS.map((icon) => (
        <button key={icon.value} type="button" role="radio" aria-checked={icon.value === choice} aria-label={icon.label} className="elastic-slider-theme-button"
          ref={icon.value === choice ? active : null} onMouseEnter={() => select(icon.value)} onFocus={() => select(icon.value)} onClick={() => select(icon.value)}>
          <Icon path={icon.path} />
        </button>
      ))}
      <div className="elastic-slider-theme-overlay" ref={overlay} aria-hidden="true">
        {ICONS.map((icon, i) => <span key={icon.value} className="elastic-slider-theme-button" style={{ transform: `translateX(${-7 * (i - index)}px)` }}><Icon path={icon.path} /></span>)}
      </div>
    </div>
  )
}
