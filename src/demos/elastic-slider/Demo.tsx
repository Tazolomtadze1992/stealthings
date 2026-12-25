/**
 * Elastic slider, after Lorenzo Dossi (designengineer.lorenzodossi.com/slider). Rebuilt from his shipped code.
 *
 * Four sliders. The first is fluid, the others are stepped. Drag past either end and the whole control
 * stretches, let go and it snaps back with a wobble. R (or the button) deals four new sliders.
 *
 * HOW IT WORKS (the slider is in ElasticSlider.tsx)
 * 1. One number runs everything: `raw`, the pointer position as a fraction of the width, NOT clamped.
 *    Clamped, it places the fill and the handle. Unclamped, it says how far you overdragged.
 * 2. Overdrag stretches the box: scaleX = 1 + 0.05 * log10(1 + 2 * overshoot). Being a log it resists more
 *    the further you go. The transform origin flips to the far end, so the near end is the one that moves.
 *    While held it follows with 0.5s expo-out. On release `raw` drops back inside 0..1 and the same scale
 *    returns to 1 on a spring (duration 0.7, bounce 0.55). That spring is the whole "elastic" feeling.
 * 3. Stepped mode: while held, the handle is pulled to the nearest step by (1 - distance)², so it sticks to
 *    steps but still gives a little under the finger. On release it sits exactly on the step.
 * 4. Fill and handle are two layers with their own timing: 0.3s expo-out while held, 0.6s when moved by
 *    keys or from outside. The fill is 3% wider than the handle position, the handle stays within 3%..97%.
 * 5. The handle fades to 15% and step dots hide wherever they would cross the label or the value.
 * 6. The value text shows the snapped value at once. `onInput` listeners get a 0.4s eased glide instead.
 *
 * Keys: arrows step (preventDefault, so the gallery does not navigate), Cmd+arrow or Home/End jump to an
 * end, Escape blurs. Reduced motion: no stretch and no wobble, fill and handle jump.
 *
 * Differs from his: no sound. Starts on the fixed set from his post instead of a random one. Randomize
 * draws from 7 of his 10 presets (the three with animated canvas previews are left out). His border-radius
 * dial lives in the gallery menu, here Randomize alone changes the radius. The theme switch is his, moved
 * into the demo (his sits in the page corner and themes the whole gallery).
 */
import { animate, motion, stagger, useReducedMotion, type AnimationPlaybackControls } from 'motion/react'
import { useCallback, useEffect, useRef, useState } from 'react'
import type { DemoProps } from '../../shell/registry'
import { useAutoplay } from '../../shell/useAutoplay'
import { ElasticSlider, type ElasticSliderProps } from './ElasticSlider'
import { ThemeSwitch, type Theme } from './ThemeSwitch'

type Preset = Pick<ElasticSliderProps, 'label' | 'min' | 'max' | 'step' | 'display' | 'format'> & { between: [number, number] }
type Item = Omit<Preset, 'between'> & { value: number }

const START: Item[] = [
  { label: 'Label', value: 60, min: 0, max: 100, step: 0 },
  { label: 'Border Radius', value: 75, min: 0, max: 100, step: 5 },
  { label: 'Weight', value: 40, min: 0, max: 100, step: 10 },
  { label: 'Offset', value: 60, min: 0, max: 100, step: 20 },
]
const PRESETS: Preset[] = [
  { label: 'Blur', display: 'blur', min: 0, max: 10, between: [1, 8] },
  { label: 'Saturation', display: 'saturation', min: 0, max: 1, between: [0.1, 0.9] },
  { label: 'Roundness', display: 'roundness', min: 0, max: 50, between: [5, 45], step: 5 },
  { label: 'Distance', min: 0, max: 10, between: [0.5, 8], format: (v) => `${Math.round(v)}m` },
  { label: 'Time', min: 0, max: 10, between: [0.5, 8], format: (v) => `${v.toFixed(1)}s` },
  { label: 'Opacity', min: 0, max: 100, between: [40, 100], step: 5 },
  { label: 'Scale', min: 0, max: 100, between: [25, 75] },
]
function deal(): Item[] {
  return [...PRESETS].sort(() => Math.random() - 0.5).slice(0, 4).map(({ between: [lo, hi], ...preset }) => {
    const value = Math.random() * (hi - lo) + lo
    return { ...preset, value: preset.step ? Math.round(value / preset.step) * preset.step : parseFloat(value.toFixed(2)) }
  })
}
/** Ranges other than 0..100 without their own format are shown as a percentage. */
const expoOut = (t: number) => (t === 1 ? 1 : 1 - Math.pow(2, -10 * t))
const percentOf = ({ min = 0, max = 1 }: Item) => (min === 0 && max === 100 ? undefined : (v: number) => String(Math.round(((v - min) / (max - min)) * 100)))

export default function ElasticSliderDemo({ active = true, autoplay }: DemoProps) {
  const reduced = useReducedMotion()
  const [theme, setTheme] = useState<Theme>('light')
  const [items, setItems] = useState(START)
  const [puppet, setPuppet] = useState<{ row: number; at: number } | null>(null)
  const sheet = useRef<HTMLDivElement>(null)
  const radius = useRef(11)
  const radiusMove = useRef<AnimationPlaybackControls | null>(null)

  const randomize = useCallback(() => {
    setItems(deal())
    radiusMove.current?.stop()
    radiusMove.current = animate(radius.current, 20 * Math.random(), {
      duration: reduced ? 0 : 0.6, ease: expoOut,
      onUpdate: (r) => { radius.current = r; sheet.current?.style.setProperty('--elastic-slider-radius', `${r}px`) },
    })
  }, [reduced])
  useEffect(() => () => radiusMove.current?.stop(), [])

  useEffect(() => {
    if (!active || autoplay) return
    const onKey = (e: KeyboardEvent) => { if (e.key.toLowerCase() === 'r' && !e.metaKey && !e.ctrlKey && !e.altKey && !e.repeat) randomize() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [active, autoplay, randomize])

  // Tile autoplay: step the second slider down, then pull the first one past its end and let it snap back.
  useAutoplay(autoplay, async ({ wait }) => {
    try {
      for (const at of [0.75, 0.68, 0.6, 0.52, 0.45, 0.4]) { setPuppet({ row: 1, at }); await wait(70) }
      await wait(350); setPuppet(null); await wait(500)
      for (const at of [0.6, 0.75, 0.9, 1.05, 1.25, 1.5, 1.8]) { setPuppet({ row: 0, at }); await wait(70) }
      await wait(450); setPuppet(null); await wait(1100)
      for (const at of [1, 0.9, 0.78, 0.66, 0.6]) { setPuppet({ row: 0, at }); await wait(70) }
      await wait(200); setPuppet(null); await wait(500)
      for (const at of [0.4, 0.5, 0.62, 0.7, 0.75]) { setPuppet({ row: 1, at }); await wait(70) }
      await wait(200); setPuppet(null); await wait(500)
    } finally {
      setPuppet(null)
    }
  })

  return (
    <div className="elastic-slider-stage" data-theme={theme}>
      <div className="elastic-slider-stage-switch"><ThemeSwitch onTheme={setTheme} /></div>
      <motion.div
        className="elastic-slider-sheet"
        ref={sheet}
        initial={reduced ? false : 'hidden'}
        animate="show"
        variants={{ show: { transition: { delayChildren: stagger(0.07) } } }}
      >
        {items.map((item, row) => (
          // Each row turns in from the side on load: 90° around Y, 80px down, 75% size, 1s expo-out, 70ms apart.
          <motion.div key={row} className="elastic-slider-row" variants={{ hidden: { opacity: 0, y: 80, scale: 0.75, rotateY: 90 }, show: { opacity: 1, y: 0, scale: 1, rotateY: 0, transition: { duration: 1, ease: expoOut } } }}>
            <ElasticSlider key={item.step ? 'stepped' : 'fluid'} {...item} format={item.format ?? percentOf(item)} puppet={puppet?.row === row ? puppet.at : null} />
          </motion.div>
        ))}
      </motion.div>
      <button type="button" className="elastic-slider-trigger" onClick={randomize}><span>R</span><span>Randomize</span></button>
    </div>
  )
}
