import { useEffect, useRef, useState } from 'react'
import { useAnimate, useReducedMotion, type AnimationSequence } from 'motion/react'
import type { DemoProps } from '../../shell/registry'
import { people } from '../../shared/photos'
import { Dots, Lights, type Fire } from './Lights'
import './ck-checkout.css'

/**
 * FROM PLAN TO PERSON
 * A plan card on the left, a person on the right, our mark in between. The button is pressed, a signal runs through
 * the mark, and the person's card gets a second card with the plan on it. Shows that both live in one place.
 *
 * HOW IT WORKS
 * 1. The cursor glides to the button (0.3s) and presses it: the arrow shrinks to 0.85, the button goes down 1px.
 * 2. The button's words are a stack of four lines in a window one line high. The stack moves up a line each time:
 *    "Start 14-day trial", spinner, "Subscribed", and the first words again, so the loop has no jump.
 * 3. Two short lights start at the plan card, half a second apart. They cross behind the mark, pass under the person's
 *    card and split left and right along the edges of the new card.
 * 4. The new card is uncovered from top to bottom in 1.5s by a soft mask three times its height. A blue layer over it
 *    has the opposite mask, so only the part that is just appearing looks blue. Late in that move the card slides up
 *    24px, close to the person's card.
 * 5. After 3 seconds everything fades back and the loop starts again. It only runs while you can see it.
 * On a narrow screen the cards sit on top of each other: the plan leans back and blurs, the person comes forward.
 *
 * Every time below is counted from the press. You can press the button yourself, the cursor then steps aside.
 * Differs from the original: there the button is only a picture. Here it works. My mark, person and words, and two
 * canvases in place of their light effects.
 */
const START = 'Start 14-day trial'
const PERKS = ['AI assistant', 'Unlimited files and projects', 'Workspaces', 'Advanced reporting', 'Task reminders', 'Custom themes', '30-day analytics history', 'Priority chat support']
const SAVED = [0, 2, 4, 5]
const MASK_OFF = '0% 100%', MASK_ON = '0% 0%'

export default function Demo({ active = true, autoplay = false }: DemoProps) {
  const [box, animate] = useAnimate<HTMLDivElement>()
  const lights = useRef<Fire>(null), dots = useRef<Fire>(null)
  const press = useRef<() => void>(() => {})
  const [step, setStep] = useState<'idle' | 'busy' | 'done'>('idle')
  const calm = useReducedMotion() ?? false

  useEffect(() => {
    if (!active || calm) return
    const el = box.current
    let turn = 0, wide = el.offsetWidth >= 700, current: ReturnType<typeof animate> | undefined, timers: number[] = []
    const later = (s: number, fn: () => void) => timers.push(window.setTimeout(fn, s * 1000))
    const spot = () => (wide ? ['translate(-3rem, -1.75rem)', 'translate(-10rem, 9.625rem)'] : ['translate(35%, 3rem)', 'translate(20%, 12.375rem)'])
    const clean = () => {
      timers.forEach(clearTimeout); timers = []; current?.stop()
      el.querySelectorAll<HTMLElement>('[data-m]').forEach((n) => n.removeAttribute('style'))
      lights.current?.stop(); dots.current?.stop(); setStep('idle')
    }
    async function play(shown: boolean) {
      const mine = ++turn
      clean()
      const [rest, button] = spot()
      if (shown) {
        current = animate([
          ['[data-m=cursor]', { transform: [rest, button] }, { at: 0 }],
          ['[data-m=arrow]', { scale: [1, 0.85, 1] }, { at: 0.4 }],
          ['[data-m=button]', { y: [0, 1, 0] }, { at: 0.4 }],
        ], { delay: 1 })
        await current
        if (mine !== turn) return
      }
      setStep('busy'); lights.current?.start(); dots.current?.start()
      const end = wide ? 6 : 4.5, back = el.offsetWidth >= 832 ? 1.8 : 1.4
      const steps: AnimationSequence = [
        ['[data-m=label]', { y: [0, -32] }, { at: 0 }],
        ['[data-m=cursor]', { transform: shown ? [button, rest] : [rest, rest] }, { at: 0.3 }],
      ]
      if (wide) steps.push(
        ['[data-m=paid]', { opacity: [1, 1], maskPosition: [MASK_OFF, MASK_ON] }, { at: back, duration: 1.5 }],
        ['[data-m=blue]', { maskPosition: [MASK_OFF, MASK_ON] }, { at: back, duration: 1.5 }],
        ['[data-m=dots]', { opacity: [0, 1] }, { at: back, duration: 0.01 }],
        ['[data-m=paid], [data-m=lights]', { y: [0, -24] }, { at: back - 0.3, duration: 1.5, ease: [1, 0, 1, 0.8] }],
        ['[data-m=label]', { y: -64 }, { at: back + 0.9 }],
        ['[data-m=badge]', { opacity: [0, 1] }, { at: back + 0.9 }],
        ['[data-m=paid], [data-m=dots]', { opacity: 0 }, { at: end }],
        ['[data-m=label]', { y: -96 }, { at: end }],
        ['[data-m=badge]', { opacity: 0 }, { at: end }],
      )
      else steps.push(
        ['[data-m=plan]', { opacity: [1, 0.5], filter: ['blur(0px)', 'blur(4px)'], transform: ['translate3d(0rem, 0rem, 0rem)', 'translate3d(-2rem, -2rem, -4rem)'] }, { at: 0.6 }],
        ['[data-m=person]', { opacity: [0, 1], transform: ['translate3d(2rem, 2rem, 4rem)', 'translate3d(0rem, 0rem, 0rem)'] }, { at: 0.6 }],
        ['[data-m=paid]', { opacity: [1, 1], maskPosition: [MASK_OFF, MASK_ON] }, { at: 1.2, duration: 1 }],
        ['[data-m=blue]', { maskPosition: [MASK_OFF, MASK_ON] }, { at: 1.2, duration: 1 }],
        ['[data-m=label]', { y: 0 }, { at: 1.2 }],
        ['[data-m=person]', { opacity: 0, transform: 'translate3d(2rem, 2rem, 4rem)' }, { at: end }],
        ['[data-m=plan]', { opacity: 1, filter: 'blur(0px)', transform: 'translate3d(0rem, 0rem, 0rem)' }, { at: end }],
      )
      later(wide ? back + 0.9 : 1.5, () => setStep('done')); later(end, () => setStep('idle'))
      current = animate(steps); await current
      if (mine === turn) play(true)
    }
    press.current = () => play(false)
    play(true)
    const size = new ResizeObserver(() => { if (wide !== el.offsetWidth >= 700) { wide = !wide; play(true) } })
    size.observe(el)
    return () => { turn++; size.disconnect(); clean() }
  }, [active, calm, animate, box])

  return (
    <section className="ck-checkout" data-calm={calm || undefined} data-step={step} data-tile={autoplay || undefined}>
      <h2>Keep people and their subscriptions in one place</h2>
      <p>Tessera updates and stores the subscription status of your customers right next to their user data, so there is no sync code to write and nothing for you to keep in order.</p>
      <div ref={box} className="ck-checkout-demo">
        <div className="ck-checkout-plan" data-m="plan">
          <code>&lt;PlanTable /&gt;</code>
          <div className="ck-checkout-dark">
            <header>
              <div><h3>Starter</h3><p>For personal use</p></div>
              <span className="ck-checkout-badge" data-m="badge">Active</span>
              <p className="ck-checkout-cost"><b>$9</b> / month</p>
              <p className="ck-checkout-toggle"><i />Billed annually</p>
            </header>
            <ul>{PERKS.map((t) => <li key={t}><Check />{t}</li>)}</ul>
            <footer>
              <button type="button" data-m="button" aria-label={step === 'busy' ? 'Subscribing' : step === 'done' ? 'Subscribed' : START} aria-disabled={step !== 'idle' && !calm}
                onClick={() => (calm ? setStep(step === 'idle' ? 'done' : 'idle') : step === 'idle' && press.current())}>
                <span className="ck-checkout-label" data-m="label" aria-hidden="true"><span>{START}</span><span><i /></span><span><Check />Subscribed</span><span>{START}</span></span>
              </button>
            </footer>
          </div>
        </div>
        <div className="ck-checkout-middle" aria-hidden="true">
          <svg className="ck-checkout-lines" viewBox="0 0 224 160" fill="none"><path d="M0 5 54.500 59.500Q58 63 63 63H86Q90 63 93 65.500L131 94.500Q134 97 138 97H161Q166 97 169.500 100.500L224 155" /><path d="M0 155 54.500 100.500Q58 97 63 97H86Q90 97 93 94.500L131 65.500Q134 63 138 63H161Q166 63 169.500 59.500L224 5" /></svg>
          <svg className="ck-checkout-cross" viewBox="0 0 64 192" fill="none"><path d="M0 56H4Q9 56 12 60L52 132Q55 136 60 136H64M0 136H4Q9 136 12 132L52 60Q55 56 60 56H64" /></svg>
          <div className="ck-checkout-hub"><Mark /></div>
        </div>
        <div className="ck-checkout-person" data-m="person">
          <div className="ck-checkout-card">
            <h3>User</h3>
            <div className="ck-checkout-face"><span><img src={people[0].thumb} alt="" /></span><b>Maya Lindon</b></div>
            <dl><Row name="Email address">maya@example.com</Row><Row name="User ID" mono>user_81QTr42M07VBnde36512k19XE</Row><Row name="Joined">March 9, 2026</Row></dl>
          </div>
          <div className="ck-checkout-dots" data-m="dots"><Dots ref={dots} /></div>
          <div className="ck-checkout-paid" data-m="paid" aria-hidden={step !== 'done'}>
            <div className="ck-checkout-card">
              <h3>Subscription</h3>
              <dl>
                <Row name="Plan">Starter <em>Free trial</em></Row>
                <Row name="Status"><span className="ck-checkout-on"><i />Active</span></Row>
                <Row name="Amount">$9</Row>
                <Row name="Features"><ul>{SAVED.map((i) => <li key={i}><Check />{PERKS[i]}</li>)}</ul></Row>
              </dl>
            </div>
            <div className="ck-checkout-blue" data-m="blue" />
          </div>
        </div>
        <div className="ck-checkout-lights" data-m="lights"><Lights ref={lights} /></div>
        <div className="ck-checkout-cursor" data-m="cursor" aria-hidden="true">
          <div data-m="arrow"><svg viewBox="0 0 13 16"><path d="M1.200 1.500v11.600c0 .6.700.9 1.100.5l3-2.900c.2-.2.500-.3.800-.3h4.500c.7 0 1-.8.500-1.200L2.200 1c-.4-.4-1 0-1 .5Z" /></svg><span>Maya</span></div>
        </div>
      </div>
      <p className="ck-checkout-hear" role="status">{step === 'done' ? 'Starter is now active for Maya Lindon.' : ''}</p>
    </section>
  )
}

const Check = () => <svg className="ck-checkout-check" viewBox="0 0 10 10" fill="none" aria-hidden="true"><path d="m1 6 3 3 5-8" /></svg>
const Row = ({ name, mono, children }: { name: string; mono?: boolean; children: React.ReactNode }) => <div><dt>{name}</dt><dd data-mono={mono}>{children}</dd></div>
/** Tessera: four rounded tiles joined into one shape. */
const Mark = () => <svg viewBox="0 0 32 32" aria-hidden="true"><path d="M8 1h7a3 3 0 0 1 3 3v7a3 3 0 0 1-3 3h-1v1a3 3 0 0 1-3 3H4a3 3 0 0 1-3-3V8a7 7 0 0 1 7-7Z" fill="#9b9ba1" /><rect x="20" y="1" width="11" height="11" rx="3.500" fill="#131316" /><path d="M23 14h5a3 3 0 0 1 3 3v7a7 7 0 0 1-7 7H4a3 3 0 0 1-3-3v-5a3 3 0 0 1 3-3h13a3 3 0 0 0 3-3 3 3 0 0 1 3-3Z" fill="#131316" /></svg>
