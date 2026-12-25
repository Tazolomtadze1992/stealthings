import { useRef } from 'react'
import Phone from './Phone'
import { Avatar, Bed } from './art'
import { useSequence } from './useSequence'
import './ag-chat.css'

export type SceneProps = { active: boolean; variant?: 0 | 1; rest?: 'start' | 'end' }

const CHATS = [
  { name: 'Theo', place: 'Salem, Oregon', nameW: 45, pillW: 104, ask: 'I can’t get into the gym, can you share a key pass?!', askW: 198, reply: 'Sure, I’ll send now!', replyW: 145, pass: 'Resident key' },
  { name: 'Nadine', place: 'Tampa, Florida', nameW: 58, pillW: 114, ask: 'Landed! Can you share the room key with me?', askW: 192, reply: 'Sure, sending it now!', replyW: 157.5, pass: 'Room key' },
]

const OUT = 'cubic-bezier(0.22, 1, 0.36, 1)' // quick in, long settle
const POP = 'cubic-bezier(0.3, 1.35, 0.55, 1)' // goes a touch too far and comes back, like a message landing
const GAP = 16, LINE = 40, FULL = 234 // px: between bubbles, the field closed, the field open

// When everything happens, in ms after the scene opens. Each line is built from the ones above it.
const ASK = 900, POPS = 460, NUDGE = 360
const TYPE = ASK + POPS + 300, TYPING = 800
const REPLY = TYPE + TYPING
const TAP = REPLY + POPS + 350
const OPEN = TAP + 160, OPENS = 620
const SEND = OPEN + OPENS + 200, LEAVE = SEND + 70, CLOSE = 320

export default function Scene({ active, variant = 0, rest = 'start' }: SceneProps) {
  const root = useRef<HTMLDivElement>(null)
  const c = CHATS[variant]

  useSequence(root, active, rest, variant, (el) => {
    const q = (s: string) => el.querySelector<HTMLElement>(`.ag-chat-${s}`)!
    const ask = q('ask'), dots = q('dots'), reply = q('reply'), field = q('field'), h = (e: HTMLElement) => e.offsetHeight
    const pop = (e: Element, delay: number) => e.animate([{ scale: '0.8', opacity: 0, filter: 'blur(2px)' }, { scale: '1', opacity: 1, filter: 'blur(0)' }], { duration: POPS, delay, easing: POP, fill: 'backwards' })
    // Heights below the final place, as [when, px, how long the move there takes]. It waits at each one until the next.
    const ride = (e: Element, steps: number[][]) => {
      const t0 = steps[0][0], [endAt, , endFor] = steps[steps.length - 1], span = endAt + endFor - t0
      const frames: Keyframe[] = [{ offset: 0, translate: `0 ${steps[0][1]}px` }]
      steps.slice(1).forEach(([at, to, len], i) => frames.push({ offset: (at - t0) / span, translate: `0 ${steps[i][1]}px`, easing: OUT }, { offset: (at + len - t0) / span, translate: `0 ${to}px` }))
      return e.animate(frames, { duration: span, delay: t0, fill: 'backwards' })
    }
    const foot = field.offsetTop - GAP, from = (e: HTMLElement, under: number) => foot - under - h(e) - e.offsetTop
    const fieldFor = LEAVE + CLOSE - OPEN, passAt = OPEN + 100, ruleAt = OPEN + 120, ruleFor = LEAVE + 160 - ruleAt, dotsFor = TYPING + 60, sentFor = LEAVE + CLOSE
    const press = (e: Element, to: string, a: string, b: string, delay: number, duration: number) => e.animate([
      { scale: '1', backgroundColor: a, easing: 'ease-out' }, { scale: to, backgroundColor: b, offset: 0.25 }, { scale: to, backgroundColor: b, offset: 0.45, easing: OUT }, { scale: '1', backgroundColor: a },
    ], { duration, delay })
    const glass = 'rgb(255 255 255 / 0.06)'

    return [
      // The phone's own parts, row by row.
      ...[['back', 'video'], ['face'], ['name'], ['plus', 'field']].flatMap((row, i) => row.map((s) => q(s).animate([
        { opacity: 0, filter: 'blur(10px)', transform: 'translateY(-5px)' }, { opacity: 1, filter: 'blur(0px)', transform: 'translateY(0)' },
      ], { duration: 700, delay: 400 + i * 80, easing: OUT, fill: 'backwards' }))),
      // The question, pushed up by everything that arrives under it.
      pop(ask, ASK),
      ride(ask, [[ASK, from(ask, 0), 0], [TYPE, from(ask, h(dots) + GAP), NUDGE], [REPLY, from(ask, h(reply) + GAP), NUDGE], [OPEN, 0, OPENS]]),
      // Three dots while the answer is being typed.
      dots.animate([
        { scale: '0.8', opacity: 0, easing: OUT }, { scale: '1', opacity: 1, offset: 220 / dotsFor }, { scale: '1', opacity: 1, offset: 1 - 120 / dotsFor, easing: OUT }, { scale: '0.85', opacity: 0 },
      ], { duration: dotsFor, delay: TYPE }),
      ...[...dots.children].map((d, i) => d.animate([
        { transform: 'translateY(0)', opacity: 0.45 }, { transform: 'translateY(-3px)', opacity: 1, offset: 0.3 }, { transform: 'translateY(0)', opacity: 0.45, offset: 0.6 }, { transform: 'translateY(0)', opacity: 0.45 },
      ], { duration: 1200, delay: TYPE + i * 150, easing: 'ease-in-out', fill: 'backwards' })),
      pop(reply, REPLY),
      ride(reply, [[REPLY, from(reply, 0), 0], [OPEN, 0, OPENS]]),
      // Plus is pressed, and the field grows up from its foot with the key inside.
      press(q('plus'), '0.94', glass, 'rgb(255 255 255 / 0.11)', TAP, 360),
      field.animate([
        { height: `${LINE}px`, borderRadius: '22px', easing: OUT }, { height: `${FULL}px`, borderRadius: '14px', offset: OPENS / fieldFor },
        { height: `${FULL}px`, borderRadius: '14px', offset: (LEAVE - OPEN) / fieldFor, easing: OUT }, { height: `${LINE}px`, borderRadius: '22px' },
      ], { duration: fieldFor, delay: OPEN, fill: 'backwards' }),
      q('pass').animate([{ translate: '0 8px', opacity: 0, easing: OUT }, { translate: '0 0', opacity: 1, offset: 420 / (LEAVE - passAt) }, { translate: '0 0', opacity: 1 }], { duration: LEAVE - passAt, delay: passAt, fill: 'backwards' }),
      q('rule').animate([{ opacity: 0, easing: 'ease-out' }, { opacity: 1, offset: 300 / ruleFor }, { opacity: 1, offset: (LEAVE - ruleAt) / ruleFor, easing: OUT }, { opacity: 0 }], { duration: ruleFor, delay: ruleAt, fill: 'backwards' }),
      // Send is pressed. The copy in the field goes, and the sent one starts exactly where it was: 8px left and 1px down.
      press(q('send'), '0.9', '#1893ff', '#2498ff', SEND, 220),
      q('sent').animate([
        { opacity: 0, translate: '-8px 1px', borderRadius: '8px', backgroundColor: glass, easing: 'step-end' },
        { opacity: 1, translate: '-8px 1px', borderRadius: '8px', backgroundColor: glass, offset: LEAVE / sentFor, easing: OUT },
        { opacity: 1, translate: '0 0', borderRadius: '16px', offset: (LEAVE + 240) / sentFor },
        { opacity: 1, translate: '0 0', borderRadius: '16px', backgroundColor: 'rgb(255 255 255 / 0.12)' },
      ], { duration: sentFor }),
    ]
  })

  return (
    <div className="ag-chat-scene" ref={root}>
      <div className="ag-chat-stage" key={variant}>
        <div className="ag-chat-fade"><Phone /></div>
        <svg className="ag-chat-round ag-chat-back" viewBox="0 0 32 32"><path d="m18 10-6 6 6 6" /></svg>
        <svg className="ag-chat-round ag-chat-video" viewBox="0 0 32 32"><rect x="6.75" y="9.75" width="13.7" height="12.5" rx="2" /><path d="m20.45 14 4.8-3v10l-4.8-3" /></svg>
        <p className="ag-chat-bubble ag-chat-ask" style={{ width: c.askW }}>{c.ask}</p>
        <div className="ag-chat-dots"><i /><i /><i /></div>
        <p className="ag-chat-bubble ag-chat-reply" style={{ left: 756 - c.replyW, width: c.replyW }}>{c.reply}</p>
        <div className="ag-chat-field">
          <div className="ag-chat-pass"><i className="ag-chat-tray" /><i className="ag-chat-sheet" /><Bed /><b>{c.pass}</b></div>
          <i className="ag-chat-rule" />
          <span className="ag-chat-hint">Add a comment or send</span>
          <span className="ag-chat-send"><svg width="11.75" height="13.75" viewBox="0 0 11.75 13.75"><path d="M11.1 5.8 5.9.6.6 5.8M5.9.6v12.5" /></svg></span>
        </div>
        <div className="ag-chat-sent"><i className="ag-chat-sheet" /><Bed /><b>{c.pass}</b></div>
        <span className="ag-chat-plus"><svg width="16" height="16" viewBox="0 0 16 16"><path d="M8 .75v14.5M.75 8h14.5" /></svg></span>
        <Avatar who={variant} />
        <div className="ag-chat-name" style={{ left: 608 - c.pillW / 2, width: c.pillW }}>
          <b>{c.name}<svg width="4" height="10" viewBox="0 0 4 10"><path d="M.75.75 3.25 5 .75 9.25" /></svg></b>
          <span>{c.place}</span>
        </div>
      </div>
    </div>
  )
}
