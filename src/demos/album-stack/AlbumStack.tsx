import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { motion, useReducedMotion, useSpring } from 'motion/react'
import { usePlayer, type Track } from '../../shared/player'
import { PreviewButton } from '../../shared/PreviewButton'
import type { Slot } from './categories'

/**
 * Album stack — the genre stack adapted to SQUARE album covers.
 *
 * Every layout + motion value is still the recreation's, unchanged: in the
 * greybox pass squares felt right as-is. Differences from the genre stack:
 *   - aspect-square cards
 *   - a layer is a real cover <img>, or a solid colour if the slot has no
 *     album yet
 *   - previews are real 30s audio clips
 */

const CENTER = 3
const SLOTS = 7

// --- Layout (unchanged from the recreation) --------------------------------
const OVERLAP = 'var(--albums-card-overlap)'
const STEP = 'clamp(0.95rem, 2.35cqw, 1.8rem)'
const rowStyle = {
  '--albums-card-overlap': 'clamp(1.45rem, 2.45cqw, 1.75rem)',
  '--albums-card-width': `calc((100cqw + 6 * ${OVERLAP}) / 7)`,
} as CSSProperties
const Z = ['z-10', 'z-20', 'z-30', 'z-40', 'z-30', 'z-20', 'z-10']
const SLOT_COLORS = ['#fecdd3', '#bae6fd', '#fde68a', '#ddd6fe', '#a7f3d0', '#fed7aa', '#c7d2fe']

// --- Motion (unchanged from the recreation) --------------------------------
const HOP_SPRING = { stiffness: 210, damping: 16, mass: 2 }
const STAGGER_MS = 80
const SWAP_AFTER_MS = 80
const RELEASE_AFTER_MS = 110
const HOP_PX = -10

function slotStyle(index: number): CSSProperties {
  const d = Math.abs(index - CENTER)
  return {
    marginLeft: index > CENTER ? `calc(${OVERLAP} * -1)` : undefined,
    marginRight: index < CENTER ? `calc(${OVERLAP} * -1)` : undefined,
    marginTop: d > 0 ? `calc(${STEP} * ${d})` : undefined,
    transformOrigin: 'bottom center',
  }
}

const hiddenBelow = (index: number, isTablet: boolean, isDesktop: boolean) =>
  !isTablet ? index < 2 || index >= 5 : !isDesktop && (index === 0 || index === 6)

function visibility(index: number) {
  const outerFive = index < 2 || index >= 5
  const outerTwo = index === 0 || index === 6
  return [outerFive && 'max-md:hidden', outerTwo && 'md:max-lg:hidden'].filter(Boolean).join(' ')
}

/** One stacked layer: what category `categoryIndex` puts in this slot. */
export type AlbumLayer = { categoryIndex: number; slot: Slot }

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
  layers: AlbumLayer[]
  selected: number
  runId: number
  previewDefaultVisible: boolean
  onPreviewAreaEnter: () => void
}) {
  const reduceMotion = useReducedMotion()
  const y = useSpring(0, HOP_SPRING)
  const player = usePlayer()
  const [shown, setShown] = useState(selected)
  const liftTimer = useRef<number | null>(null)
  const releaseTimer = useRef<number | null>(null)
  const swapTimer = useRef<number | null>(null)
  const delay = STAGGER_MS * Math.abs(index - CENTER)

  const front = (layers.find((l) => l.categoryIndex === shown) ?? layers[0])?.slot.album ?? null
  const track: Track | null = front?.preview
    ? {
        previewId: `albums-${front.id}-${index}`,
        text: `${front.album}, by ${front.artist}.`,
        url: front.preview.url,
      }
    : null

  useEffect(() => {
    if (runId === 0) return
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
        'aspect-square w-[calc((100cqw+2.9rem)/3)] md:max-lg:w-[calc((100cqw+5.8rem)/5)] lg:w-(--albums-card-width)',
        'group relative overflow-hidden rounded-lg',
        track ? 'cursor-pointer' : '',
        Z[index],
        visibility(index),
      ].join(' ')}
      style={{ ...slotStyle(index), y, willChange: 'transform' }}
      onClick={() => track && player.playOrToggle(track)}
      onPointerEnter={() => index !== CENTER && onPreviewAreaEnter()}
    >
      <div className="absolute inset-0" style={{ backgroundColor: SLOT_COLORS[index] }} />
      {/* Stable order: never move a layer that might be mid-fade. */}
      {[...layers]
        .sort((a, b) => a.categoryIndex - b.categoryIndex)
        .map(({ categoryIndex, slot }) => {
          const visible = categoryIndex === shown
          const fade = [
            'absolute inset-0 h-full w-full transition-opacity duration-[400ms] motion-reduce:duration-0',
            visible ? 'opacity-100' : 'opacity-0',
          ].join(' ')
          return slot.album ? (
            <img
              key={categoryIndex}
              src={slot.album.cover}
              alt={visible ? `${slot.album.album} by ${slot.album.artist}` : ''}
              draggable={false}
              className={`${fade} object-cover`}
            />
          ) : (
            <div key={categoryIndex} className={fade} style={{ backgroundColor: slot.color }} />
          )
        })}
      {track && front && (
        <PreviewButton track={track} label={`${front.preview!.title} from ${front.album}`} desktopDefaultVisible={previewDefaultVisible} />
      )}
    </motion.div>
  )
}

export function AlbumStack({ layersPerSlot, selected, runId }: { layersPerSlot: AlbumLayer[][]; selected: number; runId: number }) {
  const isDesktop = useMediaQuery('(min-width: 64rem)')
  const isTablet = useMediaQuery('(min-width: 48rem)')
  const [explored, setExplored] = useState(false)
  const { previewId, close } = usePlayer()

  // Stop the preview if its card gets hidden by a breakpoint change.
  useEffect(() => {
    const slot = previewId?.startsWith('albums-') ? previewId.match(/-(\d+)$/)?.[1] : undefined
    if (slot !== undefined && hiddenBelow(Number(slot), isTablet, isDesktop)) close()
  }, [previewId, close, isTablet, isDesktop])

  return (
    <div className="@container flex w-full items-start justify-center lg:w-[calc(100%-96px)] lg:max-w-[1080px]" style={rowStyle}>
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
