import { useEffect, useState } from 'react'
import { motion, useTransform, useReducedMotion, animate, useMotionValue, type MotionValue } from 'motion/react'
import type { DemoProps } from '../../shell/registry'
import { useAutoplay } from '../../shell/useAutoplay'

/**
 * CHEVRON WINGS
 * Four ways to turn a chevron over, side by side. Click anywhere: all four move at the same moment.
 *
 * HOW IT WORKS, following his own walkthrough
 *   Swap    no animation. It just jumps.
 *   Rotate  half-way round it points sideways, which means something else.
 *   Flip    half-way it squashes to a line, and the arms shrink on the way there.
 *   Wings   the points themselves move, like a bird's wings. That needs four decisions:
 *     1. The arm ends travel on an ARC around the tip. On a straight path they would cut the corner and the
 *        arms would get shorter in the middle. So animate the ANGLE (45 to -45 degrees), not the points.
 *     2. The TIP slides the other way, by half the height. With a fixed tip the icon drifts up or down as the
 *        arms swing past it; sliding it keeps the middle of the icon on the same line.
 *     3. It is ONE line. Two separate strokes overlap at the corner, and any fade shows a dark dot there.
 *     4. 500ms, but most of the turn happens in the first 100: cubic-bezier(0.16, 1, 0.3, 1). It answers the
 *        click at once and still lands softly.
 *
 * Reduced motion: all four simply swap.
 * Differs from his: he shows these one after another in a video; here they run together, with a slow switch.
 */

const ARM = 46
const EASE = [0.16, 1, 0.3, 1] as const

/** angle in degrees: 45 = pointing down, -45 = pointing up. */
function chevron(angle: number) {
  const a = (angle * Math.PI) / 180
  const dx = ARM * Math.cos(a), dy = ARM * Math.sin(a) // end of an arm, seen from the tip
  const tip = dy / 2 // 2. the tip moves half as far as the arms, the other way
  return `M${-dx} ${tip - dy}L0 ${tip}L${dx} ${tip - dy}`
}

export default function Demo({ autoplay }: DemoProps) {
  const [open, setOpen] = useState(false)
  const [slow, setSlow] = useState(false)
  const reduced = useReducedMotion()
  const seconds = reduced ? 0 : slow ? 3 : 0.5
  useAutoplay(autoplay, async ({ wait }) => { setOpen((v) => !v); await wait(1100) })

  const side = { duration: seconds, ease: EASE }
  return (
    <div className="flex w-full max-w-[760px] flex-col items-center gap-6 px-4">
      <button
        type="button"
        aria-pressed={open}
        aria-label="Turn the chevrons"
        onClick={() => setOpen((v) => !v)}
        className="grid w-full cursor-pointer grid-cols-2 gap-2 rounded-2xl outline-none focus-visible:ring-2 focus-visible:ring-black/40 focus-visible:ring-offset-4 sm:grid-cols-4"
      >
        <Cell name="Swap"><g style={{ transform: `scaleY(${open ? -1 : 1})` }}><path d={chevron(45)} /></g></Cell>
        <Cell name="Rotate"><motion.g initial={false} animate={{ rotate: open ? 180 : 0 }} transition={side}><path d={chevron(45)} /></motion.g></Cell>
        <Cell name="Flip"><motion.g initial={false} animate={{ scaleY: open ? -1 : 1 }} transition={side}><path d={chevron(45)} /></motion.g></Cell>
        <Cell name="Wings"><Wings open={open} seconds={seconds} /></Cell>
      </button>
      <button type="button" aria-pressed={slow} onClick={() => setSlow((v) => !v)} className="h-9 cursor-pointer rounded-full bg-black/5 px-4 text-sm outline-none focus-visible:ring-2 focus-visible:ring-black/40 aria-pressed:bg-black aria-pressed:text-white">Slow</button>
    </div>
  )
}

function Wings({ open, seconds }: { open: boolean; seconds: number }) {
  const angle = useMotionValue(open ? -45 : 45)
  const d: MotionValue<string> = useTransform(angle, chevron)
  useEffect(() => {
    const c = animate(angle, open ? -45 : 45, { duration: seconds, ease: EASE })
    return () => c.stop()
  }, [open, seconds, angle])
  return <motion.path d={d} />
}

function Cell({ name, children }: { name: string; children: React.ReactNode }) {
  return (
    <span className="flex aspect-[5/6] flex-col items-center justify-center gap-3 rounded-2xl bg-[#efecea] max-sm:aspect-[5/4]">
      <svg viewBox="-64 -44 128 88" className="w-[58%] max-w-[128px] overflow-visible" fill="none" stroke="currentColor" strokeWidth="9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{children}</svg>
      <span className="text-[15px] leading-5">{name}</span>
    </span>
  )
}
