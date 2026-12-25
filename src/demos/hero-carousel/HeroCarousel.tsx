import { useEffect, useRef, useState, type CSSProperties } from 'react'
import {
  motion,
  useMotionTemplate,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
  type MotionValue,
} from 'motion/react'
import type { Book } from '../../shared/covers'
import { NavArrow } from './NavArrow'
import { PreviewButton } from '../../shared/PreviewButton'
import { clamp, placement } from './orbit/math'
import { useOrbit } from './orbit/useOrbit'

// Tuning, from the original's defaults.
const PERSPECTIVE = 1200
const RADIUS_X = 125
const RADIUS_Z = 220
const REFERENCE_WIDTH = 208 // stack width at which radii are 1:1
const MOBILE = { rotateY: 11.9, rotation: 4.5, sideShiftPx: 78, translateX: 0, translateY: 0, scale: 1 }
const TILT_SPRING = { damping: 28, mass: 0.35, stiffness: 220 } // pointer tilt
const SPEED_SPRING = { damping: 24, mass: 0.45, stiffness: 160 } // perspective warp
const PREVIEW_ELEVATION = 36 // px the play overlay floats in front of the card

function Card({
  book,
  index,
  progress,
  radiusX,
  radiusZ,
  cursor,
  handlers,
  previewEnabled,
  previewVisible,
  previewOffsetX,
}: {
  book: Book
  index: number
  progress: MotionValue<number>
  radiusX: MotionValue<number>
  radiusZ: MotionValue<number>
  cursor: string
  handlers: ReturnType<typeof useOrbit>['handlers']
  previewEnabled: boolean
  previewVisible: boolean
  previewOffsetX: number
}) {
  // Progress → 3D placement. All motion values: updates go straight to the
  // DOM every frame, React never re-renders for movement.
  const x = useTransform(() => placement(progress.get(), radiusX.get(), radiusZ.get()).x)
  const z = useTransform(() => placement(progress.get(), radiusX.get(), radiusZ.get()).z)
  const rotateY = useTransform(() => placement(progress.get(), radiusX.get(), radiusZ.get()).rotateY)
  const position = useMotionTemplate`translate3d(${x}px, 0px, ${z}px)`
  const facing = useMotionTemplate`rotateY(${rotateY}deg)`
  const showPreview = previewEnabled && previewVisible

  // When the overlay hides, don't leave keyboard focus stranded inside it.
  const overlay = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (showPreview) return
    const el = document.activeElement
    if (el instanceof HTMLElement && overlay.current?.contains(el)) el.blur()
  }, [showPreview])

  return (
    // Outer: positioned in 3D. Inner: rotated to face along its radius.
    // Splitting them keeps the rotation around the card's own centre.
    <motion.div
      className="group pointer-events-none absolute inset-0 select-none"
      style={{ transform: position, transformStyle: 'preserve-3d' }}
    >
      <motion.div
        className="pointer-events-auto absolute inset-0 overflow-hidden rounded-md bg-gray-300"
        data-card-index={index}
        {...handlers}
        style={{ cursor, touchAction: 'none', transform: facing }}
      >
        <img
          src={book.coverSrc}
          alt={`${book.title} by ${book.author}`}
          draggable={false}
          className="absolute inset-0 h-full w-full object-cover"
        />
      </motion.div>
      {/* Play overlay: floats 36px in front of the card's centre, NOT rotated
          with the cover — so the button always faces the viewer. */}
      <div
        ref={overlay}
        className="pointer-events-none absolute inset-0 transition-opacity duration-200 ease-out"
        style={{ transform: `translateZ(${PREVIEW_ELEVATION}px)`, opacity: showPreview ? 1 : 0 }}
      >
        <PreviewButton
          track={{ previewId: `${book.id}-${index}`, text: `${book.title}, by ${book.author}.` }}
          label={book.title}
          revealOnHover={showPreview}
          offsetX={previewOffsetX}
        />
      </div>
    </motion.div>
  )
}

export function HeroCarousel({ books, children }: { books: Book[]; children?: React.ReactNode }) {
  const reduceMotion = useReducedMotion() ?? false

  // Everything scales with the stack's width (capped at 1) so the ring keeps
  // its proportions on small screens.
  const stackRef = useRef<HTMLDivElement>(null)
  const [scale, setScale] = useState(1)
  useEffect(() => {
    const el = stackRef.current
    if (!el) return
    const ro = new ResizeObserver(([entry]) => {
      const w = entry?.contentRect.width
      if (w) setScale(Math.min(1, w / REFERENCE_WIDTH))
    })
    ro.observe(el)
    return () => ro.disconnect()
  }, [])
  const radiusX = useMotionValue(RADIUS_X * scale)
  const radiusZ = useMotionValue(RADIUS_Z * scale)
  useEffect(() => {
    radiusX.set(RADIUS_X * scale)
    radiusZ.set(RADIUS_Z * scale)
  }, [scale, radiusX, radiusZ])

  // Pointer tilt while dragging: the stack leans toward where you hold it.
  const tiltX = useSpring(0, TILT_SPRING)
  const tiltZ = useSpring(0, TILT_SPRING)
  const stackTransform = useMotionTemplate`rotateX(${tiltX}deg) rotateZ(${tiltZ}deg)`
  const stackRect = useRef<DOMRect | null>(null)

  const orbit = useOrbit({
    count: books.length,
    radiusX: RADIUS_X * scale,
    reduceMotion,
    onDragMove: (cx, cy) => {
      if (reduceMotion) return
      const r = (stackRect.current ??= stackRef.current?.getBoundingClientRect() ?? null)
      if (!r) return
      const sx = clamp(((cx - r.left) / r.width) * 2 - 1, -1, 1) // −1 left … 1 right
      const sy = clamp(((cy - r.top) / r.height) * 2 - 1, -1, 1) // −1 top … 1 bottom
      tiltX.set(-(3.5 * sy))
      tiltZ.set(-(sx * sy * 2.75)) // corners twist, edges don't
    },
    onDragEnd: () => {
      stackRect.current = null
      tiltX.set(0)
      tiltZ.set(0)
    },
  })

  // Speed warp: the faster it spins, the shorter the perspective (stronger
  // 3D). Springy so it swells and relaxes rather than jumping.
  const speed = useSpring(orbit.speed, SPEED_SPRING)
  const perspective = useTransform(() => {
    const base = PERSPECTIVE * scale
    return base - clamp(speed.get() / 2.6) * Math.min(0.2 * base, 220 * scale)
  })

  // The whole orbit leans toward the active card's side.
  const lean = orbit.isCenterLocked ? 0 : orbit.active?.side === 'right' ? 1 : orbit.active?.side === 'left' ? -1 : 0
  const mobileRotateY = MOBILE.rotateY * lean
  // Counter-shift the mobile play button so it stays visually centred on the
  // tilted card (z-elevation × tan(rotateY)).
  const previewOffsetX = mobileRotateY === 0 ? 0 : -PREVIEW_ELEVATION * Math.tan((mobileRotateY * Math.PI) / 180)
  const desktopOffset = useMotionTemplate`${orbit.introOffsetX}px`
  const mobileOffset = useMotionTemplate`${useTransform(orbit.introOffsetX, (v) => v * 0.5)}px`

  const orbitTransition = orbit.isCenterLocked
    ? 'transition-transform duration-[1200ms] ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:duration-0'
    : orbit.isDragging
      ? 'duration-0'
      : 'transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:duration-0'

  return (
    <div className="flex w-full flex-col-reverse items-center gap-[clamp(1.25rem,4vh,2.5rem)] md:mt-[clamp(1.5rem,6vh,7.5rem)] md:flex-col md:gap-[clamp(1.25rem,4vh,3.75rem)]">
      <div className="w-full overflow-x-clip pt-[clamp(1.5rem,5vh,3rem)] md:pt-0">
        <motion.div
          role="group"
          aria-label="Featured audiobooks"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return
            e.preventDefault() // otherwise the gallery would change demo
            orbit.stepBy(e.key === 'ArrowLeft' ? -1 : 1)
          }}
          className="flex flex-col items-center gap-[clamp(2.5rem,7vh,3.5rem)] pb-4 outline-none md:gap-10 md:pb-[clamp(1rem,3vh,2.5rem)] lg:grid lg:grid-cols-[auto_auto_auto] lg:justify-center lg:gap-x-50 lg:gap-y-0"
          style={{ perspective }}
        >
          <motion.div
            className={[
              'will-change-transform lg:col-start-2 lg:row-start-1',
              '[transform:var(--mobile-orbit-transform)] lg:[transform:var(--desktop-orbit-transform)]',
              orbitTransition,
            ].join(' ')}
            style={
              {
                '--desktop-intro-visual-offset-x': desktopOffset,
                '--mobile-intro-visual-offset-x': mobileOffset,
                '--desktop-orbit-transform': `translate3d(var(--desktop-intro-visual-offset-x), 0px, 0px) rotate(${1.35 * lean}deg) rotateY(${3.6 * lean}deg)`,
                '--mobile-orbit-transform': `translate3d(calc(${MOBILE.translateX + -MOBILE.sideShiftPx * lean * scale}px + var(--mobile-intro-visual-offset-x)), ${MOBILE.translateY}px, 0px) rotate(${MOBILE.rotation * lean}deg) rotateY(${mobileRotateY}deg) scale(${MOBILE.scale})`,
                transformStyle: 'preserve-3d',
              } as unknown as CSSProperties
            }
          >
            <motion.div
              ref={stackRef}
              className="relative aspect-[2/3] w-[min(13rem,18vh)] md:w-[min(14rem,21vh)]"
              style={{ transform: stackTransform, transformStyle: 'preserve-3d' }}
            >
              {books.map((book, i) => (
                <Card
                  key={book.id}
                  book={book}
                  index={i}
                  progress={orbit.progresses[i]}
                  radiusX={radiusX}
                  radiusZ={radiusZ}
                  cursor={orbit.cursor}
                  handlers={orbit.handlers}
                  previewEnabled={!orbit.isDragging && orbit.active?.cardIndex === i}
                  previewVisible={orbit.introReady}
                  previewOffsetX={previewOffsetX}
                />
              ))}
            </motion.div>
          </motion.div>
          <div className="flex items-center gap-6 lg:contents">
            <NavArrow className="lg:col-start-1 lg:row-start-1" direction={-1} onClick={() => orbit.stepBy(-1)} />
            <NavArrow className="lg:col-start-3 lg:row-start-1" direction={1} onClick={() => orbit.stepBy(1)} />
          </div>
        </motion.div>
      </div>
      {children}
    </div>
  )
}
