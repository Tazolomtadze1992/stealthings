import { useCallback, useEffect, useRef, type ReactNode } from 'react'
import { animate, motion, useMotionValue, useReducedMotion, useTransform, type AnimationPlaybackControls } from 'motion/react'
import { room } from '../../shared/photos'
import type { DemoProps } from '../../shell/registry'
import { useAutoplay } from '../../shell/useAutoplay'
import './folded-invite.css'

/**
 * FOLDED INVITATION
 * A card swings in over a photo, then turns out to be a letter and unfolds.
 *
 * HOW IT WORKS
 * 1. One clock runs everything. Position, tilt, folds and shade are all plain functions of the same time value, so the
 *    parts can never drift apart and you could scrub the whole thing with a slider.
 * 2. It is a real zigzag fold. The middle sheet hangs from the bottom edge of the top one, the last sheet hangs from
 *    the middle one. The middle turns 180 degrees backwards-to-flat and the last turns the opposite way by the same
 *    amount, so while the middle is turning the last one keeps facing you. That is why the LAST lines appear first.
 * 3. The last sheet runs up to 14 degrees ahead, so its bottom edge tips towards you. Without it the paper looks like
 *    a machine part.
 * 4. Paper is mostly shade. A sheet that is not flat gets 12% darker and only clears in the last 40 degrees.
 * 5. Two moves overlap. The card flies up on a fast curve (most of it in 0.4s) and straightens over a full second.
 *    It starts opening just before it is at rest, and the sheet climbs while it opens, so it stays centred as it grows.
 *
 * Click the stage, or focus it and press Enter, to play it again. It scrolls like a small page.
 * Reduced motion: the open letter, no movement.
 * Differs from his: my words, photo and paper grain. Angles and timing are read off his video frames.
 */

const END = 2.4 // seconds
const FOLD = { from: 1.08, for: 1.15 }
const clamp01 = (v: number) => Math.min(1, Math.max(0, v))
const smooth = (a: number, b: number, t: number) => { const p = clamp01((t - a) / (b - a)); return p * p * (3 - 2 * p) }

/** Fold angle of the middle sheet: 180 = folded behind, 0 = flat. Ease-out, so it opens fast and lands softly. */
const foldAt = (t: number) => 180 * (1 - clamp01((t - FOLD.from) / FOLD.for)) ** 2
/** How far below its final place the sheet is, in % of one panel: a fast rise plus a slow climb while it opens. */
const riseAt = (t: number) => (t >= END ? 0 : 205 * Math.exp(-t / 0.21) + 32 * (1 - smooth(0.68, 1.78, t)))
const tiltAt = (t: number) => -7 * (1 - clamp01(t / 0.98)) ** 1.1
const shadeAt = (angle: number) => 0.12 * clamp01(angle / 40)
const rad = Math.PI / 180

export default function Demo({ active, autoplay }: DemoProps) {
  const reduced = useReducedMotion()
  const time = useMotionValue(END)
  const run = useRef<AnimationPlaybackControls | null>(null)
  const scroller = useRef<HTMLDivElement>(null)

  const y = useTransform(time, (t) => `${riseAt(t)}%`)
  const rotate = useTransform(time, tiltAt)
  const middle = useTransform(time, (t) => -foldAt(t))
  const last = useTransform(time, (t) => { const a = foldAt(t); return a + 14 * Math.sin(a * rad) })
  const shadeMiddle = useTransform(time, (t) => shadeAt(foldAt(t)))
  const shadeLast = useTransform(time, (t) => shadeAt(foldAt(t) * 1.3))
  const folded = useTransform(time, (t) => (t <= FOLD.from ? 'hidden' : 'visible'))

  const play = useCallback(() => {
    if (reduced) return
    run.current?.stop()
    scroller.current?.scrollTo({ top: 0 })
    time.set(0)
    run.current = animate(time, END, { duration: END, ease: 'linear' })
  }, [reduced, time])

  useEffect(() => {
    if (active && !autoplay) play()
    return () => { run.current?.stop(); time.set(END) }
  }, [active, autoplay, play, time])
  useAutoplay(autoplay, async ({ wait }) => { play(); await wait(3800) })

  return (
    <div className="relative h-[min(76vh,760px)] max-h-full w-[calc(100%-2rem)] max-w-[1180px] overflow-hidden rounded-2xl bg-[#2c2f27]">
      <img src={room.src} alt="" draggable={false} className="absolute inset-0 size-full object-cover" />
      <div ref={scroller} role="button" tabIndex={0} aria-label="Play the invitation again"
        onClick={() => { if (!getSelection()?.toString()) play() }}
        onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); play() } }}
        className="folded-invite-scroll absolute inset-0 cursor-pointer overflow-x-hidden overflow-y-auto rounded-2xl outline-none focus-visible:ring-3 focus-visible:ring-white/70 focus-visible:ring-inset">
        <div className="folded-invite-page">
          <motion.article className="folded-invite-sheet" style={{ y, rotate }}>
            <Panel>
              <p className="text-center font-display text-[17px] leading-5 font-semibold tracking-[-0.3px] normal-case">Side B</p>
              <div className="flex justify-between gap-4 max-sm:flex-wrap max-sm:gap-y-3">
                <p className="flex-1 max-sm:basis-full">You’re invited to<br />An evening of old records</p>
                <p className="w-[104px] max-sm:w-auto">March 12th, 2027<br />7 – 11pm</p>
                <p className="w-[118px] max-sm:w-auto">The Listening Room<br />Tbilisi</p>
              </div>
            </Panel>
            <motion.div className="folded-invite-fold" style={{ rotateX: middle, visibility: folded }}>
              <Panel shade={shadeMiddle}>
                <div>
                  <p className="max-w-[300px] text-black/55">Bring one record you love and play us the side nobody asks for.</p>
                  <span className="mt-4 inline-block rounded-full bg-black/8 px-3 py-1.5">RSVP</span>
                </div>
                <p className="flex justify-between"><span>Venue</span><span>View location</span></p>
              </Panel>
              <motion.div className="folded-invite-fold" style={{ rotateX: last, visibility: folded }}>
                <Panel shade={shadeLast}>
                  <p className="max-w-[320px] text-black/55">Forty chairs, one turntable and a low ceiling. Doors close when the first needle drops, and they open again between records.</p>
                  <p className="flex justify-between"><span>Add to calendar</span><span>Contact organiser</span></p>
                </Panel>
              </motion.div>
            </motion.div>
          </motion.article>
          <div className="folded-invite-room" />
        </div>
      </div>
    </div>
  )
}

function Panel({ children, shade }: { children: ReactNode; shade?: ReturnType<typeof useTransform<number, number>> }) {
  return (
    <div className="folded-invite-panel">
      {children}
      {shade && <motion.span aria-hidden="true" className="pointer-events-none absolute inset-0 bg-black" style={{ opacity: shade }} />}
    </div>
  )
}
