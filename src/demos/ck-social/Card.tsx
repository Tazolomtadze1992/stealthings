import { useId, useState } from 'react'
import { Panel } from '../ck-bento/Panel'
import { Shell, type CardProps } from '../ck-bento/Shell'
import { Trail, type Run, type Stop } from '../ck-bento/Trail'
import { LEFT, RIGHT } from './marks'
import './ck-social.css'

/** Six places on the track, from the middle of the card outward and down. The seventh step jumps back unseen. */
const TRACK = [[-24, 0], [80, 0], [160, 0], [208, 48], [208, 160], [208, 208]]
/** Tail to head: see-through light blue, light blue, purple. */
const LIGHT: Stop[] = [[0, 93, 227, 255, 0], [0.5, 93, 227, 255, 1], [1, 108, 71, 255, 1]]
const CLOUD = 'M7.5 23a7.5 7.5 0 0 1 0-15h.6a9 9 0 0 1 17.8 0h.6a7.5 7.5 0 0 1 0 15Z'

function Side({ step, back = false }: { step: number; back?: boolean }) {
  const track = back ? [...TRACK].reverse() : TRACK
  return (
    <div className="ck-social-side" data-back={back || undefined}>
      <Panel width={219} height={216} cut={43} className="ck-social-panel" />
      <div className="ck-social-logos">
        {(back ? RIGHT : LEFT).map((d, i) => {
          const at = (i + step) % 6, [x, y] = track[at]
          return <span key={i} data-jump={at === 0 || undefined} style={{ transform: `translate(${x}px, ${y}px)` }}><svg viewBox="0 0 24 24"><path fillRule="evenodd" d={d} /></svg></span>
        })}
      </div>
    </div>
  )
}

function Cloud() {
  const id = useId()
  return (
    <svg className="ck-social-cloud" viewBox="0 0 34 23">
      <defs>
        <linearGradient id={id} gradientUnits="userSpaceOnUse" x1="0" x2="0" y1="8.2" y2="15.5"><stop stopColor="#00c7ff" /><stop offset="1" stopColor="#5de3ff" /></linearGradient>
        <linearGradient id={id + 'dark'} x1="0" x2="0" y1="0" y2="1"><stop stopColor="#1b1b1f" /><stop offset="0.3" stopColor="#212126" /></linearGradient>
      </defs>
      <path className="ck-social-off" fill={`url(#${id}dark)`} d={CLOUD} />
      <g className="ck-social-lit"><path fill={`url(#${id})`} d={CLOUD} /><path className="ck-social-rim" transform="translate(0.5 0.5) scale(0.971 0.957)" d={CLOUD} /></g>
    </svg>
  )
}

function Door({ on }: { on: boolean }) {
  const [left, setLeft] = useState(0), [right, setRight] = useState(0)
  // One clock: something comes up into the tile, 0.7s later it leaves to the left, next time to the right.
  const runs: Run[] = [
    { path: 'M88.7 131.7L3.3 46.3C1.8 44.8 1 42.8 1 40.7V0', delay: 700, repeat: 2800, skip: 100, onStart: () => setLeft((n) => n + 1) },
    { path: 'M49 292V124', repeat: 1400, skip: 100 },
    { path: 'M9.3 131.7L94.7 46.3C96.2 44.8 97 42.8 97 40.7V0', delay: 2100, repeat: 2800, skip: 100, onStart: () => setRight((n) => n + 1) },
  ]
  return (
    <div className="ck-social">
      <div className="ck-social-back">
        <div className="ck-social-wires">
          <svg viewBox="0 0 98 192" fill="none"><path d="M49 192V96.3a8 8 0 0 0-2.3-5.6L3.3 46.3A8 8 0 0 1 1 40.7V-28M49 93l45.7-46.7A8 8 0 0 0 97 40.7V-23" /></svg>
          <Trail on={on} runs={runs} width={98} height={192} stops={LIGHT} finish />
        </div>
        <Side step={left} /><Side step={right} back />
      </div>
      <div className="ck-social-tile"><i className="ck-social-light" /><Cloud /><i className="ck-social-sheen" /></div>
    </div>
  )
}

export default function Card(props: CardProps) {
  return <Shell {...props} className="ck-social-card" title="Social Sign-On" text="Let people in with an account they already have. More than 20 options, set up in minutes.">{(on) => <Door on={on} />}</Shell>
}
