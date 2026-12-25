import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { motion, useReducedMotion, useSpring } from 'motion/react'
import type { Book } from '../../shared/covers'
import { usePlayer, type Track } from '../../shared/player'
import { PreviewButton } from '../../shared/PreviewButton'

/**
 * Phase 1 — the static staircase.
 *
 * Seven covers, centre card highest, each step out sits a little lower and
 * tucks under its neighbour. All of it is CSS: no JS measures anything.
 *
 *   index:     0   1   2   3   4   5   6
 *   distance:  3   2   1   0   1   2   3      d = |i - CENTER|
 *   z-index:  10  20  30  40  30  20  10      centre on top
 */

const CENTER = 3
const SLOTS = 7

// Overlap between neighbours. Container-relative (cqw) so it scales with the
// row, clamped so it never gets silly at the extremes.
const OVERLAP = 'var(--genres-card-overlap)'
// Vertical drop per step away from the centre.
const STEP = 'clamp(0.95rem, 2.35cqw, 1.8rem)'

const rowStyle = {
  '--genres-card-overlap': 'clamp(1.45rem, 2.45cqw, 1.75rem)',
  // 7 cards with 6 overlaps must exactly fill the row:
  //   7w - 6·overlap = 100cqw   →   w = (100cqw + 6·overlap) / 7
  '--genres-card-width': `calc((100cqw + 6 * ${OVERLAP}) / 7)`,
} as CSSProperties

const Z = ['z-10', 'z-20', 'z-30', 'z-40', 'z-30', 'z-20', 'z-10']

// Pastel placeholder per slot, sitting behind the image so an unloaded cover
// is never a white hole.
const SLOT_COLORS = ['#fecdd3', '#bae6fd', '#fde68a', '#ddd6fe', '#a7f3d0', '#fed7aa', '#c7d2fe']

function slotStyle(index: number): CSSProperties {
  const d = Math.abs(index - CENTER)
  return {
    // Pull each card toward the centre so it slides under its taller neighbour.
    marginLeft: index > CENTER ? `calc(${OVERLAP} * -1)` : undefined,
    marginRight: index < CENTER ? `calc(${OVERLAP} * -1)` : undefined,
    marginTop: d > 0 ? `calc(${STEP} * ${d})` : undefined,
    transformOrigin: 'bottom center',
  }
}

// Responsive slot visibility:
//   < md  → 3 cards (indices 2–4)
//   md–lg → 5 cards (indices 1–5)
//   ≥ lg  → all 7
function visibility(index: number) {
  const outerFive = index < 2 || index >= 5
  const outerTwo = index === 0 || index === 6
  return [outerFive && 'max-md:hidden', outerTwo && 'md:max-lg:hidden'].filter(Boolean).join(' ')
}

/**
 * Phase 2 — stacked-image crossfade.
 *
 * A card never swaps its <img src>. Instead it holds one <img> per genre
 * that's currently "mounted", all absolutely stacked. Only the selected
 * genre's layer is opacity 1; the rest sit at 0. Changing genre just flips
 * which layer is opaque, and a 400ms opacity transition does the rest.
 *
 * Both layers fade at once (out 1→0, in 0→1), so at the midpoint each is
 * ~50% and the slot's pastel shows through slightly. The original does the
 * same; it reads as a soft dip rather than a hard cut.
 */
export type Layer = { book: Book; genreIndex: number }

/**
 * Phase 3 — the ripple hop.
 *
 * Every click bumps `runId`. Each card reacts on its own schedule:
 *
 *   wait   = 80ms · d          centre first, edges 240ms later
 *   t=wait        y → -10      spring starts lifting the card
 *   t=wait+80     shown → new  crossfade starts while it's airborne
 *   t=wait+110    y → 0        target flips back before it ever reaches -10
 *
 * The spring is heavy and under-damped (mass 2, damping 16), so it peaks
 * around -7px, drops ~2px *below* rest, and wobbles out over ~1.2s.
 *
 * Retargeting after 110ms instead of waiting for the spring to arrive is the
 * trick: the hop becomes one continuous "flick" rather than up-pause-down.
 */
const HOP_SPRING = { stiffness: 210, damping: 16, mass: 2 }
const STAGGER_MS = 80 // per step away from the centre
const SWAP_AFTER_MS = 80 // crossfade starts this long after the hop begins
const RELEASE_AFTER_MS = 110 // spring target goes back to 0 after this long
const HOP_PX = -10

function clear(ref: { current: number | null }) {
  if (ref.current !== null) {
    window.clearTimeout(ref.current)
    ref.current = null
  }
}

function Card({
  index,
  layers,
  selected,
  runId,
  previewDefaultVisible,
  onPreviewAreaEnter,
}: {
  index: number
  layers: Layer[]
  selected: number
  runId: number
  previewDefaultVisible: boolean
  onPreviewAreaEnter: () => void
}) {
  const reduceMotion = useReducedMotion()
  const y = useSpring(0, HOP_SPRING)
  const player = usePlayer()
  // The genre this card is displaying. Lags behind `selected` by this
  // card's stagger so the swap rides along with its hop.
  const [shown, setShown] = useState(selected)

  // The book on the front layer, and its preview track. The preview id
  // includes genre + slot, so the same book in another slot (or genre) is a
  // different track.
  const front = layers.find((l) => l.genreIndex === shown) ?? layers[0]
  const track: Track | null = front
    ? {
        previewId: `genres-${front.genreIndex}-${front.book.id}-${index}`,
        text: `${front.book.title}, by ${front.book.author}.`,
      }
    : null

  const liftTimer = useRef<number | null>(null)
  const releaseTimer = useRef<number | null>(null)
  const swapTimer = useRef<number | null>(null)

  const delay = STAGGER_MS * Math.abs(index - CENTER)

  useEffect(() => {
    if (runId === 0) return // initial render: nothing to animate

    // A new click cancels whatever this card had scheduled from the last
    // one. The spring itself is NOT reset — it carries on from wherever it
    // is, so rapid clicks blend instead of snapping.
    clear(liftTimer)
    clear(releaseTimer)
    clear(swapTimer)

    if (!reduceMotion) {
      liftTimer.current = window.setTimeout(() => {
        liftTimer.current = null
        y.stop()
        y.set(HOP_PX)
        releaseTimer.current = window.setTimeout(() => {
          releaseTimer.current = null
          y.set(0)
        }, RELEASE_AFTER_MS)
      }, delay)
    }

    // Reduced motion: no hop, and swap straight away (the img transition is
    // also 0ms via motion-reduce:duration-0).
    swapTimer.current = window.setTimeout(
      () => {
        swapTimer.current = null
        setShown(selected)
      },
      reduceMotion ? 0 : delay + SWAP_AFTER_MS,
    )

    return () => {
      clear(liftTimer)
      clear(releaseTimer)
      clear(swapTimer)
    }
  }, [runId, selected, delay, reduceMotion, y])

  return (
    <motion.div
      className={[
        // Widths per breakpoint: n cards with (n-1) overlaps fill 100cqw.
        //   3 cards: (100cqw + 2 × 1.45rem) / 3
        //   5 cards: (100cqw + 4 × 1.45rem) / 5
        'aspect-[2/3] w-[calc((100cqw+2.9rem)/3)] md:max-lg:w-[calc((100cqw+5.8rem)/5)] lg:w-(--genres-card-width)',
        'group relative cursor-pointer overflow-hidden rounded-lg',
        Z[index],
        visibility(index),
      ].join(' ')}
      // `y` is a motion value: it updates the transform directly every frame
      // without re-rendering React.
      style={{ ...slotStyle(index), y, willChange: 'transform' }}
      // Clicking anywhere on the cover plays/pauses, same as the button.
      onClick={() => track && player.playOrToggle(track)}
      // Hovering any *other* card means the user is exploring: the centre
      // card's always-visible button can step back to hover-only.
      onPointerEnter={() => index !== CENTER && onPreviewAreaEnter()}
    >
      <div className="absolute inset-0" style={{ backgroundColor: SLOT_COLORS[index] }} />
      {/* Render in a FIXED order (by genre), not mount-list order. The mount
          list reshuffles on every click; if we followed it, React would move
          <img> nodes around, and moving a node detaches it — which cancels
          its in-flight CSS transition (the fade jumps to its end state).
          With a stable order React only ever inserts or removes. */}
      {[...layers].sort((a, b) => a.genreIndex - b.genreIndex).map(({ book, genreIndex }) => {
        const visible = genreIndex === shown
        return (
          <img
            // Key by genre + book so React keeps the same element (and
            // its in-flight transition) across re-renders.
            key={`${genreIndex}-${book.id}`}
            src={book.coverSrc}
            // Hidden layers get empty alt so screen readers only hear
            // the visible cover.
            alt={visible ? `${book.title} by ${book.author}` : ''}
            draggable={false}
            className={[
              'absolute inset-0 h-full w-full object-cover',
              'transition-opacity duration-[400ms] motion-reduce:duration-0',
              visible ? 'opacity-100' : 'opacity-0',
            ].join(' ')}
          />
        )
      })}
      {track && front && (
        <PreviewButton track={track} label={front.book.title} desktopDefaultVisible={previewDefaultVisible} />
      )}
    </motion.div>
  )
}

export function GenreStack({
  layersPerSlot,
  selected,
  runId,
}: {
  /** For each of the 7 slots, the image layers currently in the DOM. */
  layersPerSlot: Layer[][]
  /** The genre the user picked (the active chip). */
  selected: number
  /** Bumped on every genre change; each bump triggers one ripple. */
  runId: number
}) {
  const isDesktop = useMediaQuery('(min-width: 64rem)') // Tailwind `lg`
  // On desktop the centre card shows its play button without hover, as an
  // invitation — until the user hovers another card. Then it's hover-only
  // like the rest.
  const [explored, setExplored] = useState(false)
  const player = usePlayer()

  // If the playing card gets hidden by a breakpoint change (7 → 5 → 3
  // slots), stop it rather than play audio from an invisible card.
  const { previewId, close } = player
  const isTablet = useMediaQuery('(min-width: 48rem)')
  useEffect(() => {
    const slot = previewId?.match(/-(\d+)$/)?.[1]
    if (slot === undefined) return
    const i = Number(slot)
    const hidden = !isTablet ? i < 2 || i >= 5 : !isDesktop && (i === 0 || i === 6)
    if (hidden) close()
  }, [previewId, close, isTablet, isDesktop])

  return (
    <div
      className="@container flex w-full items-start justify-center lg:w-[calc(100%-96px)] lg:max-w-[1080px]"
      style={rowStyle}
    >
      {Array.from({ length: SLOTS }, (_, i) => (
        <Card
          key={i}
          index={i}
          layers={layersPerSlot[i] ?? []}
          selected={selected}
          runId={runId}
          previewDefaultVisible={isDesktop && !explored && i === CENTER}
          onPreviewAreaEnter={() => setExplored(true)}
        />
      ))}
    </div>
  )
}

function useMediaQuery(query: string) {
  const [matches, setMatches] = useState(() => window.matchMedia(query).matches)
  useEffect(() => {
    const mql = window.matchMedia(query)
    const onChange = () => setMatches(mql.matches)
    onChange()
    mql.addEventListener('change', onChange)
    return () => mql.removeEventListener('change', onChange)
  }, [query])
  return matches
}
