import { useEffect, useState, type CSSProperties, type ReactNode } from 'react'
import type { DemoProps } from '../../shell/registry'
import { useAutoplay } from '../../shell/useAutoplay'
import './copy-pill.css'

/**
 * COPY PILL
 * One pill that first says who the prompt is for, then what it says, then that you have it.
 *
 * HOW IT WORKS
 * 1. The pill is hung from its middle. It only ever gets wider or narrower, so it never seems to go anywhere, even
 *    though everything inside it changes.
 * 2. The left side and the right side never swap places. The front icon stays, the others slide underneath it. The
 *    white button stays, it only shrinks to a circle around a smaller picture. Your eye keeps two fixed points and the
 *    text has an empty middle to appear in.
 * 3. The icons are a queue. Every second the front one leaves to the left and the next one steps into its place, while
 *    a new one joins on the right. The front icon lies on top, so the queue reads as "this one now".
 * 4. Hovering stops the queue and opens the middle. That empty space is the promise that something will appear there.
 * 5. The typing is not done with a timer per letter. All letters have the same width, so the text box simply opens in
 *    21 jumps, one letter each.
 *
 * Timing, read from the video (about): the queue steps about once a second. After the click the icons fold first
 * (0.3s), then the button shrinks while the text types (0.6s), the tick follows at 0.95s and stays for 2s. Leaving the
 * pill ends it earlier. Click again while it is open and it copies again.
 * Reduced motion: the queue stands still, widths and text change at once.
 * Differs from the original: simple marks of my own instead of real tool logos, and a slightly shorter text, so the open
 * pill is about 18px narrower. In the video the pill may already open on hover and only tick on click; here the click does
 * both. The entrance and the numbered list from the video are left out.
 */

const TEXT = 'Add sign in to my app'
const PROMPT = `${TEXT}: one page with email and password, clear errors, and a link to reset the password.`
const SHOWN = 4

const ICONS: { bg: string; ink: string; art: ReactNode }[] = [
  { bg: '#e8734f', ink: '#fff', art: <path d="M10 3.5v13M3.5 10h13M5.4 5.4l9.2 9.2M14.6 5.4l-9.2 9.2" /> },
  { bg: '#fff', ink: '#3b62f0', art: <path d="M6 4.5h8l2.5 5.5-2.5 5.5H6L3.5 10z" fill="currentColor" /> },
  { bg: '#060607', ink: '#fff', art: <path d="M4 5.5h12L10 15.5z" fill="currentColor" /> },
  { bg: '#fff', ink: '#4aa8ec', art: <path d="M14.5 4v12L4.5 10zM4.5 6.5 8 10l-3.5 3.5" /> },
  { bg: '#060607', ink: '#fff', art: <path d="M4.5 4.5h11v11h-11zM8 8h4v4H8z" /> },
  { bg: '#060607', ink: '#fff', art: <path d="M6 4.5 15.5 10 6 15.5l2.5-5.5z" fill="currentColor" /> },
]

type Phase = 'rest' | 'open' | 'done'

export default function Demo({ active = true, autoplay }: DemoProps) {
  const [front, setFront] = useState(0) // how many icons have left the queue so far
  const [hover, setHover] = useState(false)
  const [phase, setPhase] = useState<Phase>('rest')
  const [copies, setCopies] = useState(0) // a second click starts the wait again
  const rest = phase === 'rest'

  useEffect(() => {
    if (!active || hover || !rest || matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const t = setInterval(() => setFront((n) => n + 1), 1100)
    return () => clearInterval(t)
  }, [active, hover, rest])

  useEffect(() => {
    if (phase === 'rest') return
    const t = phase === 'open' ? setTimeout(() => setPhase('done'), 950) : setTimeout(() => setPhase('rest'), 2000)
    return () => clearTimeout(t)
  }, [phase, copies])

  const play = () => { setPhase((p) => (p === 'rest' ? 'open' : 'done')); setCopies((n) => n + 1) }
  const copy = async () => {
    play()
    try { await navigator.clipboard.writeText(PROMPT) } catch { /* no permission: the pill still shows the text */ }
  }
  useAutoplay(autoplay, async ({ wait }) => {
    await wait(2300); setHover(true); await wait(800); play(); await wait(3200)
    setHover(false); await wait(900)
  })
  // Leaving the tile in the middle of the loop lets go of the pretend hover.
  const [was, setWas] = useState(autoplay)
  if (was !== autoplay) { setWas(autoplay); setHover(false); setPhase('rest') }

  return (
    <div className="copy-pill">
      <div className="copy-pill-body" data-phase={phase} data-wide={hover || !rest}
        onPointerEnter={(e) => e.pointerType !== 'touch' && setHover(true)}
        onPointerLeave={(e) => { if (e.pointerType !== 'touch') { setHover(false); setPhase('rest') } }}>
        <span className="copy-pill-icons" aria-hidden="true">
          {ICONS.map((icon, i) => {
            const n = ICONS.length, place = (((i - front) % n) + n) % n // 0 is in front, the last one has just left
            const spot = place === n - 1 ? -1 : Math.min(place, SHOWN)
            return (
              <span key={i} className="copy-pill-icon" data-spot={spot < 0 ? 'left' : spot === SHOWN ? 'next' : spot ? 'behind' : 'front'}
                style={{ '--spot': spot, background: icon.bg, color: icon.ink, zIndex: 9 - spot } as CSSProperties}>
                <svg viewBox="0 0 20 20">{icon.art}</svg>
              </span>
            )
          })}
        </span>
        <span className="copy-pill-text" aria-hidden={rest} style={{ '--letters': TEXT.length } as CSSProperties}><span>{TEXT}</span></span>
        <button type="button" className="copy-pill-button" aria-label="Copy prompt" onClick={copy}>
          <span className="copy-pill-label">Copy prompt</span>
          <svg className="copy-pill-copy" viewBox="0 0 16 16" aria-hidden="true"><rect x="5.75" y="5.75" width="7.5" height="7.5" rx="1.75" /><path d="M10.25 3.25v-.5a1 1 0 0 0-1-1h-5.5a1 1 0 0 0-1 1v5.5a1 1 0 0 0 1 1h.5" /></svg>
          <svg className="copy-pill-tick" viewBox="0 0 16 16" aria-hidden="true"><path pathLength="1" d="M3.75 8.5 6.75 11.5 12.5 5" /></svg>
        </button>
        <span className="copy-pill-said" role="status">{phase === 'done' ? 'Copied' : ''}</span>
      </div>
    </div>
  )
}
