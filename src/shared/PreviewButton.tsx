import { useEffect, useRef } from 'react'
import { usePlayer, type Track } from './player'

/**
 * The play-preview button that sits over a cover.
 *
 * Three layers, all centred:
 *
 *   ┌ ring   56px SVG, scaled 0.796 at rest → ~44.6px: hidden right behind
 *   │        the 44px disc. Hover/playing scales it to 0.926 (~51.9px) while
 *   │        the disc shrinks to 0.926 (~40.7px) — a gap opens and the ring
 *   │        appears. Both move together on a 500ms expo-out.
 *   ├ disc   white 44px circle with the same hairline + soft shadows as the
 *   │        active chip.
 *   └ icon   12px play/pause. Each state is two paths with identical
 *            structure (8 cubic segments). "Play" = rounded triangle + a
 *            collapsed sliver; "pause" = two rounded bars. The original
 *            swaps them instantly (no transition on `d`).
 */

const PLAY_A =
  'M0.75 1.50224C0.75 0.34753 2 -0.37415 3 0.2032C5.5 1.64658 8 3.08995 10.5 4.53333C10.64001 4.61416 10.76041 4.71197 10.86122 4.822C11.37959 5.38784 11.37959 6.27689 10.86122 6.84273C10.76041 6.95276 10.64001 7.05057 10.5 7.1314C8 8.57477 5.5 10.01813 3 11.4615C2 12.0389 0.75 11.3172 0.75 10.1625C0.75 7.27575 0.75 4.38899 0.75 1.50224Z'
const PLAY_B =
  'M3.996 2.08C3.996 1.46144 3.9966 0.96 3.99733 0.96C3.99778 0.96 3.99822 0.96 3.99867 0.96C3.9994 0.96 4 1.46144 4 2.08C4 4.69334 4 7.30668 4 9.92003C4 10.53852 3.9994 11.04 3.99867 11.04C3.99822 11.04 3.99778 11.04 3.99733 11.04C3.9966 11.04 3.996 10.53852 3.996 9.92003C3.996 7.30668 3.996 4.69334 3.996 2.08Z'
const PAUSE_A =
  'M6.66666 1.33333C6.66666 0.59695 7.26361 0 7.99999 0C8.44444 0 8.88888 0 9.33333 0C10.06971 0 10.66666 0.59695 10.66666 1.33333C10.66666 4.44445 10.66666 7.55558 10.66666 10.6667C10.66666 11.403 10.06971 12 9.33333 12C8.88888 12 8.44444 12 7.99999 12C7.26361 12 6.66666 11.403 6.66666 10.6667C6.66666 7.55558 6.66666 4.44445 6.66666 1.33333Z'
const PAUSE_B =
  'M0 1.33333C0 0.59695 0.59695 0 1.33333 0C1.77778 0 2.22222 0 2.66667 0C3.40305 0 4 0.59695 4 1.33333C4 4.44445 4 7.55558 4 10.6667C4 11.403 3.40305 12 2.66667 12C2.22222 12 1.77778 12 1.33333 12C0.59695 12 0 11.403 0 10.6667C0 7.55558 0 4.44445 0 1.33333Z'

const EXPO_OUT = 'ease-[cubic-bezier(0.16,1,0.3,1)]'

function PlayPauseIcon({ playing }: { playing: boolean }) {
  return (
    <svg className="size-3 shrink-0" viewBox="0 0 11 12" fill="none" aria-hidden="true">
      <path d={playing ? PAUSE_A : PLAY_A} fill="currentColor" />
      <path d={playing ? PAUSE_B : PLAY_B} fill="currentColor" />
    </svg>
  )
}

// ---------------------------------------------------------------------------
// Progress ring geometry.
//
// The arc is a dash on a circle with pathLength=1, described by two numbers:
//   tip  — where the leading end is (0…1 around the circle)
//   tail — where the trailing end is
// At rest it's a small 6% nub at 12 o'clock (tip 0.06, tail 0).
//
// During playback the tip sweeps from 0.06 to 0.965. In the final stretch
// (22% of the clip, capped at 0.56s) the tail races after it with an
// ease-in-out while the tip eases out the last bit to 1.06 — so instead of
// stopping full, the arc "closes" and vanishes, like a comet catching itself.
// ---------------------------------------------------------------------------
const REST = { tail: 0, tip: 0.06 }
const TIP_TRAVEL = 0.905 // 0.06 → 0.965 over the main stretch
const TIP_OVERSHOOT = 1.06 - 0.965 // extra tip travel during the outro
const clamp01 = (v: number) => Math.min(1, Math.max(0, v))
const easeInOutCubic = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2)
const easeOutCubic = (t: number) => 1 - Math.pow(1 - t, 3)

function ringAt(time: number, duration: number) {
  if (duration <= 1e-4) return REST
  const t = Math.min(Math.max(time, 0), duration)
  const outro = Math.min(0.56, 0.22 * duration)
  const main = duration - outro
  const p = clamp01(t / Math.max(main, 1e-4))
  const q = clamp01((t - main) / Math.max(outro, 1e-4))
  return {
    tail: easeInOutCubic(q),
    tip: REST.tip + TIP_TRAVEL * p + TIP_OVERSHOOT * easeOutCubic(q),
  }
}

function applyRing(circle: SVGCircleElement | null, { tail, tip }: { tail: number; tip: number }) {
  if (!circle) return
  const len = Math.max(tip - tail, 0)
  circle.style.strokeDasharray = `${len} ${Math.max(1 - len, 0.0005)}`
  const offset = ((tail % 1) + 1) % 1
  circle.style.strokeDashoffset = offset === 0 ? '0' : String(-offset)
}

function ProgressRing({ active, playing }: { active: boolean; playing: boolean }) {
  const player = usePlayer()
  const circle = useRef<SVGCircleElement>(null)

  useEffect(() => {
    if (!active) {
      applyRing(circle.current, REST)
      return
    }
    // Paint the current position once (covers "paused"), and while playing
    // update every frame straight to the DOM — no React renders.
    applyRing(circle.current, ringAt(player.currentTime(), player.duration))
    if (!playing) return
    let raf = requestAnimationFrame(function tick() {
      applyRing(circle.current, ringAt(player.currentTime(), player.duration))
      raf = requestAnimationFrame(tick)
    })
    return () => cancelAnimationFrame(raf)
  }, [active, playing, player])

  return (
    <div
      className={[
        'pointer-events-none absolute top-1/2 left-1/2 z-0 size-14 -translate-x-1/2 -translate-y-1/2',
        // One base scale only — two scale-[…] classes on one element would
        // fight, and the winner depends on CSS source order.
        playing ? 'scale-[0.925926]' : 'scale-[0.796296]',
        'transition-transform duration-500',
        EXPO_OUT,
        'peer-hover/button:scale-[0.925926] peer-focus-visible/button:scale-[0.925926]',
      ].join(' ')}
    >
      <svg
        aria-hidden="true"
        viewBox="0 0 56 56"
        fill="none"
        // -90° so 0 is 12 o'clock; tiny drop shadow so a white ring still
        // reads on pale covers.
        className="size-full -rotate-90 overflow-visible drop-shadow-[0_0.5px_0.5px_rgba(0,0,0,0.12)]"
      >
        <circle ref={circle} cx={28} cy={28} r={26} pathLength={1} stroke="white" strokeWidth={2} strokeLinecap="round" />
      </svg>
    </div>
  )
}

export function PreviewButton({
  track,
  label,
  revealOnHover = true,
  desktopDefaultVisible = false,
  offsetX = 0,
  onPlay,
}: {
  /** Below lg, shift the button sideways (counteracts the orbit's tilt). */
  offsetX?: number
  track: Track
  /** Used in the aria-label, e.g. the book title. */
  label: string
  /** When false the button stays hidden (and unfocusable). */
  revealOnHover?: boolean
  /** Desktop: show without hover (the centre card, until the user explores). */
  desktopDefaultVisible?: boolean
  onPlay?: () => void
}) {
  const player = usePlayer()
  const isCurrent = player.previewId === track.previewId
  const playing = isCurrent && player.isPlaying

  function activate(e: React.SyntheticEvent) {
    // The card behind also toggles playback on click; don't double-fire.
    e.stopPropagation()
    if (player.playOrToggle(track)) onPlay?.()
  }

  // Visibility rules (mirroring the original):
  //  - touch / < lg: always visible
  //  - lg+: hidden until the card is hovered or focused…
  //  - …unless it's the current track, or the desktop default (centre card)
  // (Kept mutually exclusive: lg:opacity-0 and lg:opacity-100 on the same
  // element would fight.)
  const pinned = isCurrent || desktopDefaultVisible
  const visibility = !revealOnHover
    ? 'opacity-0'
    : [
        'opacity-100 transition-opacity duration-200 motion-reduce:transition-none',
        pinned ? '' : 'lg:opacity-0 lg:group-hover:opacity-100 lg:group-focus-within:opacity-100',
      ].join(' ')

  return (
    <div className={`pointer-events-none absolute inset-0 flex items-center justify-center ${visibility}`}>
      <button
        type="button"
        aria-label={`${playing ? 'Pause' : 'Play'} preview of ${label}`}
        tabIndex={revealOnHover ? 0 : -1}
        onClick={activate}
        onPointerDown={(e) => e.stopPropagation()}
        style={{ '--shift-x': `${offsetX}px` } as React.CSSProperties}
        className={[
          'cursor-pointer appearance-none rounded-full border-0 bg-transparent p-0 outline-none',
          '[transform:translateX(var(--shift-x))] lg:[transform:none]',
          'focus-visible:ring-2 focus-visible:ring-white/80',
          revealOnHover ? 'pointer-events-auto' : 'pointer-events-none',
        ].join(' ')}
      >
        <div className="relative isolate flex size-11 items-center justify-center">
          <div className="peer/button group/button relative z-10 flex size-11 items-center justify-center text-black">
            <div
              className={[
                'absolute inset-0 rounded-full bg-white',
                'shadow-[0_0_0_1px_rgba(0,0,0,0.06),0_1px_2px_0_rgba(0,0,0,0.04),0_2px_4px_0_rgba(0,0,0,0.04)]',
                playing ? 'scale-[0.925926]' : 'scale-100',
                'transition-transform duration-500',
                EXPO_OUT,
                'group-hover/button:scale-[0.925926] group-focus-visible/button:scale-[0.925926]',
              ].join(' ')}
            />
            <div className="relative z-10">
              <PlayPauseIcon playing={playing} />
            </div>
          </div>
          <ProgressRing active={isCurrent} playing={playing} />
        </div>
      </button>
    </div>
  )
}
