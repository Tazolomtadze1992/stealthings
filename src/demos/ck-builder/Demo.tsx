import { useId, useRef, useState } from 'react'
import type { DemoProps } from '../../shell/registry'
import { useAutoplay } from '../../shell/useAutoplay'
import { COMPANIES, FIELDS, START, type Option } from './options'
import { Preview } from './Preview'
import './ck-builder.css'

/**
 * BUILD YOUR FORM
 * Switches on the left, a sign-in form on the right. Flip a switch and the form has that way to sign in.
 *
 * HOW IT WORKS
 * 1. There is one list of what is switched on, in the order it was switched on. The form is drawn from it, and changes
 *    at once: no movement on the form itself, so you see the result and not an effect.
 * 2. Company buttons make room for each other. One shows its whole sentence, two show names, three or more show only
 *    marks. From seven on they go into rows, and the last row stays in the middle.
 * 3. Email, phone and username share one field. Its label is put together from what is on: "Email address or username".
 *    Phone gets its own small link, and a country in front when it is alone.
 * 4. The knob of a switch does not slide. It first stretches over the whole switch (0.1s), then lets go of the old side
 *    (0.1s), like a drop. Turn it back in the middle and it goes back from where it is.
 * 5. Below 1024px the switches move into a sheet that comes up from the bottom, opened with "Sign in options".
 *
 * Sizes and colours are the ones the site uses.
 * Differs from the original: 24 made-up companies with marks I drew, my words, and Inter replaces their font.
 */
export default function Demo({ autoplay = false }: DemoProps) {
  const [on, setOn] = useState(START), [name, setName] = useState('')
  const sheet = useRef<HTMLDialogElement>(null)
  const flip = (id: string) => setOn((list) => (list.includes(id) ? list.filter((x) => x !== id) : [...list, id]))
  useAutoplay(autoplay, async ({ wait }) => {
    try {
      setOn(START); setName(''); await wait(700)
      flip('fennel'); await wait(800); flip('quince'); await wait(800); flip('phone'); await wait(900); flip('username'); await wait(900)
      for (const c of 'Northwind') { setName((n) => n + c); await wait(70) }
      await wait(1300); flip('fennel'); await wait(500); flip('quince'); await wait(500); flip('phone'); await wait(1000)
    } finally { setOn(START); setName('') }
  })
  return (
    <section className="ck-builder" data-tile={autoplay || undefined}>
      <header className="ck-builder-head">
        <p>Components as the API</p>
        <h2>Begin with one &lt;SignIn /&gt;</h2>
        <p>Set up your &lt;SignIn /&gt; component with the options your users find easy, then put it straight into your application.</p>
      </header>
      <div className="ck-builder-window">
        <div className="ck-builder-bar" aria-hidden="true"><i /><i /><i /></div>
        <div className="ck-builder-halves">
          <div className="ck-builder-left">
            <div className="ck-builder-panel">
              <div className="ck-builder-intro">
                <h3>Build your example &lt;SignIn /&gt;</h3>
                <p>What you choose here is shown in the example <code>&lt;SignIn /&gt;</code> component</p>
                <button type="button" className="ck-builder-open" onClick={() => sheet.current?.showModal()}><svg viewBox="0 0 10 10" aria-hidden="true"><path d="M0 1h10M1.500 5h7M0 9h10" /></svg>Sign in options</button>
              </div>
              <div className="ck-builder-tools">
                <label className="ck-builder-name">Application name<input type="text" maxLength={50} placeholder="Your Application" autoComplete="off" value={name} onChange={(e) => setName(e.target.value)} /></label>
                <Options on={on} flip={flip} />
              </div>
            </div>
          </div>
          <div className="ck-builder-right"><Preview on={on} name={name} /></div>
        </div>
      </div>
      <dialog ref={sheet} className="ck-builder-sheet" aria-label="Sign in options" onClick={(e) => e.target === e.currentTarget && e.currentTarget.close()}>
        <div>
          <button type="button" className="ck-builder-close" aria-label="Close" onClick={() => sheet.current?.close()}><svg viewBox="0 0 10 10" aria-hidden="true"><path d="m1 1 8 8M9 1 1 9" /></svg></button>
          <Options on={on} flip={flip} />
        </div>
      </dialog>
    </section>
  )
}

function Options({ on, flip }: { on: string[]; flip: (id: string) => void }) {
  const id = useId()
  return (
    <div role="group" aria-labelledby={id}>
      <p id={id} className="ck-builder-title">Sign in options</p>
      <ul className="ck-builder-list" tabIndex={-1}>
        {[...FIELDS, ...COMPANIES].map((o) => <li key={o.id}><Row o={o} on={on.includes(o.id)} flip={flip} /></li>)}
      </ul>
    </div>
  )
}

function Row({ o, on, flip }: { o: Option; on: boolean; flip: (id: string) => void }) {
  return (
    <label className="ck-builder-row" data-on={on || undefined}>
      <svg viewBox="0 0 16 16" aria-hidden="true" style={{ color: on ? o.colour : undefined }}><path fillRule="evenodd" d={o.path} fill="currentColor" /></svg>
      {o.name}
      <button type="button" role="switch" aria-checked={on} className="ck-builder-switch" onClick={() => flip(o.id)}><i /></button>
    </label>
  )
}
