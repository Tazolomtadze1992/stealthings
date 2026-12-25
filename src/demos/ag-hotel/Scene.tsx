import { useRef } from 'react'
import { room } from '../../shared/photos'
import Phone from './Phone'
import { Arch, Globe, KeyOff, Tiles } from './art'
import { useSequence } from './useSequence'
import './ag-hotel.css'

export type SceneProps = { active: boolean; variant?: 0 | 1; rest?: 'start' | 'end' }

const EASE = 'cubic-bezier(0.22, 1, 0.36, 1)'
const START = 400, STAGGER = 80, PIECE = 700

export default function Scene({ active, variant = 0, rest = 'start' }: SceneProps) {
  const root = useRef<HTMLDivElement>(null)

  useSequence(root, active, rest, variant, (el) => {
    const all = (s: string) => [...el.querySelectorAll<HTMLElement>(s)]
    // Top to bottom: the two round buttons together, then the card, then every box or heading under it.
    const pieces = [all('.ag-hotel-round'), ...all('.ag-hotel-card, .ag-hotel-box, .ag-hotel-head').map((e) => [e])]
    const film = pieces.flatMap((group, i) => group.map((e) => e.animate([
      { opacity: 0, filter: 'blur(10px)', transform: 'translateY(-5px)' }, { opacity: 1, filter: 'blur(0px)', transform: 'translateY(0)' },
    ], { duration: PIECE, delay: START + i * STAGGER, easing: EASE, fill: 'backwards' })))
    const ready = START + (pieces.length - 1) * STAGGER + PIECE

    // Everything is in: one soft light runs over the card.
    film.push(all('.ag-hotel-shine')[0].animate([{ transform: 'translateX(-100%)' }, { transform: 'translateX(100%)' }], { duration: 900, delay: ready, easing: 'cubic-bezier(0.45, 0, 0.55, 1)' }))

    // The white button is pressed and turns into a quiet "Checked in". It is pinned on the right and widens to the left.
    const [go] = all('.ag-hotel-go')
    if (go) {
      const [before, after] = [...go.children] as HTMLElement[], press = ready + 400, turn = press + 120
      film.push(
        go.animate([{ transform: 'scale(1)', easing: 'ease-out' }, { transform: 'scale(0.96)', offset: 0.3 }, { transform: 'scale(0.96)', offset: 0.5, easing: EASE }, { transform: 'scale(1)' }], { duration: 300, delay: press }),
        go.animate([
          { width: `${before.offsetWidth + 24}px`, backgroundColor: '#fff', color: '#26262b' }, { width: `${go.offsetWidth}px`, backgroundColor: 'rgb(255 255 255 / 0.12)', color: '#fff' },
        ], { duration: 360, delay: turn, easing: EASE, fill: 'backwards' }),
        before.animate([{ opacity: 1, filter: 'blur(0px)' }, { opacity: 0, filter: 'blur(2px)' }], { duration: 160, delay: turn, easing: EASE, fill: 'backwards' }),
        after.animate([{ opacity: 0, filter: 'blur(2px)' }, { opacity: 1, filter: 'blur(0px)' }], { duration: 240, delay: turn + 80, easing: EASE, fill: 'backwards' }),
      )
    }
    return film
  })

  return (
    <div className="ag-hotel-scene" ref={root}>
      <div className="ag-hotel-stage" key={variant} data-member={variant === 1 || undefined}>
        <Phone />
        <svg className="ag-hotel-round" style={{ left: 466 }} viewBox="0 0 32 32"><path d="m10.6 10.6 11 11m0-11-11 11" /></svg>
        <svg className="ag-hotel-round" style={{ left: 718 }} viewBox="0 0 32 32"><path d="M13.5 13.7h3.1v8.6M13.1 22.3h6.4" /><circle cx="16.2" cy="9.15" r=".6" /></svg>
        {variant === 0 ? (
          <>
            <div className="ag-hotel-card">
              <img src={room.src} alt="" draggable={false} />
              <span className="ag-hotel-logo"><Tiles />tessera</span>
              <p className="ag-hotel-stay"><b>48 HARBOR LANE, SA...</b><span>Nov 4–7, 2026</span></p>
              <b className="ag-hotel-title">Pine Hotel</b>
              <i className="ag-hotel-shine" />
            </div>
            <div className="ag-hotel-box" style={{ top: 396 }}><p>Room<b>101</b></p></div>
            <div className="ag-hotel-box" style={{ top: 480 }}><p>Next Check-In<b className="ag-hotel-loose">Available now</b></p><span className="ag-hotel-go"><em>Check In</em><em>Checked in</em></span></div>
          </>
        ) : (
          <>
            <div className="ag-hotel-card">
              <Arch /><Globe />
              <p className="ag-hotel-stay"><b>HARBOR HOTEL, S...</b><span>Sep 1–5, 2026</span></p>
              <p className="ag-hotel-member"><b>MEMBERSHIP TIER</b><span>Elena Whitlock</span></p>
              <i className="ag-hotel-shine" />
            </div>
            <div className="ag-hotel-box ag-hotel-tall" style={{ top: 396 }}><p>Room<b>4250</b><span>Harbor Hotel</span></p><KeyOff /></div>
            <b className="ag-hotel-head">Reservations</b>
            <div className="ag-hotel-box ag-hotel-tall" style={{ top: 544 }}><p><strong>Couples massage</strong><span>Sep 2, 2026 at 1:45PM</span><span>Spa</span></p></div>
          </>
        )}
      </div>
    </div>
  )
}
