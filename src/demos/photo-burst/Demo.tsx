import { useCallback, useEffect, useRef, useState, type CSSProperties, type KeyboardEvent } from 'react'
import { colour } from '../../shared/photos'
import type { DemoProps } from '../../shell/registry'
import { useAutoplay } from '../../shell/useAutoplay'
import { loadPictures } from './pictures'
import { buildWall, drawWall, END, type Wall } from './wall'
import './photo-burst.css'

/**
 * PHOTOS BURST INTO A WALL
 * The start of a sign-up. Photos drop onto a pile, the pile flies apart into a whole wall of pictures, the wall goes dark
 * and the first question appears on top of it.
 *
 * HOW IT WORKS
 * 1. One clock. The place of every tile is worked out from the time alone, nothing waits for anything else. So it can not
 *    drift, and replay is just setting the clock back to zero.
 * 2. The pile is made of tiles that belong to the wall. Everything else is already there, hidden behind it, so the burst
 *    has no cut: six photos become about a hundred.
 * 3. Three things run at the same time and end at different moments. Tiles fly out fast and slow down (1.0 to 2.1s). The
 *    whole wall arrives turned by 26 degrees and swings back. Each tile is crooked and only straightens at the end. Mess
 *    first, order last.
 * 4. Motion blur: a fast tile is drawn up to six times along its way, each copy fainter. It is all one canvas, and it
 *    stops drawing when the wall stands still.
 * 5. The wall is not flat: it leans back, so it is narrower at the top, and the rows bend a little.
 * 6. It goes dark and grey (2.2 to 2.8s) while the question is already coming in from a blur, one part after the other:
 *    title, orange card, blue card, button. The two overlap, so there is never an empty moment.
 * 7. Pointing at a card moves its icon and name up by 31 pixels and the two lines appear in the room below. The card itself
 *    only grows by 3% when you pick it. Picking one gives it a white edge and a tick, and Continue turns from grey to white.
 *
 * Read off the frames: a photo lands about every 0.15s, the pile tightens from 0.8s, burst at about 1.0s, straight at
 * about 2.1s, dark from 2.2s, everything there at 3.0s. The black panel also shrinks a little during the burst (0.95 to 1.35s).
 * Continue, Skip and the small arrow in the corner all play it again.
 * Keyboard: arrows move between the two cards. Reduced motion: the dark wall and the question are simply there.
 * Differs from the original: my own pictures, words and name; no camera moving in on the cards (that was the video, not
 * the page). The way each tile flies is worked out by me from stills 0.15s apart.
 */

const CARDS = [
  { name: 'For personal use', more: 'For people who like to make things on their own', photo: colour[8], blend: 'multiply', focus: '50% 22%', tone: 'grayscale(0.7) brightness(1.3)',
    art: 'linear-gradient(180deg, #e9790f, #d2600a 45%, #6b2a08 78%, #3b1707)', shade: 'linear-gradient(180deg, #0000 48%, #3b1707cc 82%, #3b1707)' },
  { name: 'With my team', more: 'For groups who plan, work and share together', photo: colour[9], blend: 'luminosity', focus: '50% 10%', tone: 'brightness(0.66)',
    art: 'linear-gradient(180deg, #8a5584, #41568f 42%, #1a3069 76%, #10214f)', shade: 'linear-gradient(180deg, #8a4f7a80, #2c468a99 45%, #142a63d9 78%, #10214f)' },
] as const

export default function Demo({ active = true, autoplay = false }: DemoProps) {
  const panel = useRef<HTMLDivElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const me = useRef({ wall: null as Wall | null, pics: null as ReturnType<typeof loadPictures> | null, frame: 0, time: END, run: 0, live: active })
  const [asked, setAsked] = useState(false)
  const [point, setPoint] = useState(-1)
  const [pick, setPick] = useState(-1)

  const paint = useCallback((time: number) => {
    const el = canvas.current, { wall } = me.current
    if (!el || !wall) return
    const r = Math.min(2, devicePixelRatio || 1)
    if (el.width !== Math.round(wall.W * r)) el.width = Math.round(wall.W * r)
    if (el.height !== Math.round(wall.H * r)) el.height = Math.round(wall.H * r)
    drawWall(el.getContext('2d')!, wall, time, r)
    // At first the panel fills the whole block, then it steps back to its own size.
    const x = Math.min(1, Math.max(0, (time - 0.95) / 0.4))
    panel.current!.style.transform = x < 1 ? `scale(${1 + 0.205 * (1 - x) ** 2.4})` : ''
  }, [])

  const play = useCallback(async () => {
    const m = me.current, run = ++m.run
    cancelAnimationFrame(m.frame)
    setPick(-1)
    setPoint(-1)
    if (!m.live || matchMedia('(prefers-reduced-motion: reduce)').matches) { m.time = END; paint(END); setAsked(true); return }
    setAsked(false)
    m.time = 0
    paint(-1) // an empty black panel until the pictures are there
    await m.pics?.ready
    if (run !== m.run || !m.live) return
    const t0 = performance.now()
    const step = (now: number) => {
      m.time = Math.min(END, Math.max(0, now - t0) / 1000)
      paint(m.time)
      if (m.time < END) m.frame = requestAnimationFrame(step)
      else setAsked(true)
    }
    m.frame = requestAnimationFrame(step)
  }, [paint])

  useEffect(() => {
    const m = me.current
    // Photos that come late are put on the finished wall when they arrive.
    m.pics ??= loadPictures(() => { if (m.time >= END) paint(END) })
    const fit = () => {
      const el = panel.current
      if (!el?.offsetWidth) return
      m.wall = buildWall(m.pics!.list, el.offsetWidth, el.offsetHeight)
      if (m.time >= END) paint(END)
    }
    const watch = new ResizeObserver(fit)
    watch.observe(panel.current!)
    fit()
    return () => watch.disconnect()
  }, [paint])

  useEffect(() => {
    const m = me.current
    m.live = active
    void play()
    return () => { m.run++; m.live = false; cancelAnimationFrame(m.frame) }
  }, [active, play])

  useAutoplay(autoplay, async ({ wait }) => {
    await me.current.pics?.ready
    await wait(3500); setPoint(0)
    await wait(900); setPoint(1)
    await wait(700); setPick(1)
    await wait(1600); void play()
  })

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (!/^Arrow/.test(e.key)) return
    e.preventDefault()
    const buttons = [...e.currentTarget.querySelectorAll('button')], to = (Math.max(0, buttons.indexOf(e.target as HTMLButtonElement)) + 1) % 2
    buttons[to].focus()
    setPick(to)
  }
  const at = (ms: number) => ({ '--at': ms }) as CSSProperties

  return (
    <div className="photo-burst" data-asked={asked || undefined}>
      <div ref={panel} className="photo-burst-panel">
        <canvas ref={canvas} aria-hidden="true" />
        <div className="photo-burst-veil" />
        <div className="photo-burst-ask">
          <div className="photo-burst-steps" style={at(210)} aria-hidden="true"><i /><i /><i /></div>
          <h2 className="photo-burst-title" id="photo-burst-title" style={at(90)}>How do you plan to use Plume?</h2>
          <p className="photo-burst-sub" style={at(170)}>We’ll pick features and tools to fit your goals.</p>
          <div className="photo-burst-cards" role="radiogroup" aria-labelledby="photo-burst-title" onKeyDown={onKeyDown}>
            {CARDS.map((c, i) => (
              <div key={c.name} className="photo-burst-enter" style={at(130 + i * 110)}>
                <button type="button" role="radio" aria-checked={pick === i} aria-describedby={`photo-burst-more-${i}`} tabIndex={pick === i || (pick < 0 && i === 0) ? 0 : -1}
                  className="photo-burst-card" data-point={point === i || undefined} style={{ '--pb-art': c.art, '--pb-shade': c.shade } as CSSProperties}
                  onPointerEnter={(e) => e.pointerType !== 'touch' && setPoint(i)} onPointerLeave={() => setPoint(-1)} onClick={() => setPick(i)}>
                  <img className="photo-burst-art" src={c.photo.thumb} alt="" draggable={false} style={{ mixBlendMode: c.blend, objectPosition: c.focus, filter: c.tone }} />
                  <span className="photo-burst-shade" />
                  <span className="photo-burst-tick"><svg viewBox="0 0 12 12" width="10" height="10"><path pathLength={1} d="M3 6.3L5.2 8.4L9 4" /></svg></span>
                  <span className="photo-burst-words">
                    <svg viewBox="0 0 20 20" aria-hidden="true">
                      {i === 0 ? <path d="M10 10.2a3.4 3.4 0 1 0 0-6.8a3.4 3.4 0 0 0 0 6.8M4 17c.6-3.4 2.9-4.9 6-4.9s5.400 1.500 6 4.900" />
                        : <path d="M6 8.600a2.300 2.300 0 1 0 0-4.600a2.300 2.300 0 0 0 0 4.600M14 8.600a2.300 2.300 0 1 0 0-4.600a2.300 2.300 0 0 0 0 4.600M10 13.600a2 2 0 1 0 0-4a2 2 0 0 0 0 4M1.800 13.500c.3-1.700 1.500-2.600 3.200-2.700M18.200 13.500c-.3-1.700-1.500-2.600-3.200-2.700M6.200 17.600c.5-1.700 1.900-2.400 3.800-2.400s3.300.7 3.800 2.400" />}
                    </svg>
                    <span className="photo-burst-name">{c.name}</span>
                    <span className="photo-burst-more" id={`photo-burst-more-${i}`}>{c.more}</span>
                  </span>
                </button>
              </div>
            ))}
          </div>
          <button type="button" className="photo-burst-go" aria-disabled={pick < 0} style={at(330)} onClick={() => pick >= 0 && void play()}><span>Continue</span></button>
          <button type="button" className="photo-burst-skip" style={at(420)} onClick={() => void play()}>Skip</button>
        </div>
      </div>
      <button type="button" className="photo-burst-again" aria-label="Play again" onClick={() => void play()}>
        <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M13 8a5 5 0 1 1-1.600-3.700M11.800 1.800v2.800H9" /></svg>
      </button>
    </div>
  )
}
