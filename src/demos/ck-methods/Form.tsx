import { useEffect, useState, type Ref } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { Logo, Tessera } from './marks'
import { NAMES, type Method } from './methods'

/** One form. `phase` is 0 waiting, 1 typing, 2 pressing. Everything in it is real, but nothing is sent anywhere. */
export function Form({ m, phase, calm, onTouch, ref }: { m: Method; phase: number; calm: boolean; onTouch: () => void; ref?: Ref<HTMLFormElement> }) {
  const [own, setOwn] = useState<string | null>(null) // what a person typed. It wins over the show.
  const [count, setCount] = useState(0)
  const typing = phase === 1 && own === null && !!m.types
  useEffect(() => {
    if (!typing) return
    let n = 0, t = window.setTimeout(function next() { setCount(++n); if (n < m.types!.length) t = window.setTimeout(next, m.speed) }, 300)
    return () => clearTimeout(t)
  }, [typing, m])
  const shown = own ?? (phase === 0 || !m.types ? '' : phase === 1 ? m.types.slice(0, count) : m.types)
  const pressed = phase === 2 ? m.press : undefined
  const list = m.social?.slice(0, m.social.length > 1 ? phase + 1 : 1)
  return (
    <form ref={ref} className="ck-methods-form" onSubmit={(e) => e.preventDefault()} onFocus={onTouch} aria-label={`Sign in, ${m.label}`}>
      <div className="ck-methods-top">
        <div className="ck-methods-title"><h3>Sign in to Northwind</h3><p>Good to see you. Please sign in to continue</p></div>
        {list && (
          <div className="ck-methods-social">
            <AnimatePresence initial={false}>
              {list.map((name, i) => {
                const n = list.length, width = `calc(${100 / n}% - ${(8 * (n - 1)) / n}px)`, left = `calc(${(100 * i) / n}% + ${(8 * i) / n}px)`
                return (
                  <motion.button key={name} type="button" aria-label={`Continue with ${NAMES[name]}`} className="ck-methods-light" initial={calm ? false : { opacity: 0, scale: 0.8, width, left }} animate={{ opacity: 1, scale: 1, width, left }} transition={calm ? { duration: 0 } : { type: 'spring', duration: 0.5, bounce: 0 }}>
                    <Logo name={name} />
                    <AnimatePresence initial={false} mode="popLayout">{n < 3 && <motion.span key="t" exit={{ opacity: 0 }} transition={{ duration: 0.2 }}>{n === 1 ? `Continue with ${NAMES[name]}` : NAMES[name]}</motion.span>}</AnimatePresence>
                  </motion.button>
                )
              })}
            </AnimatePresence>
          </div>
        )}
        {list && <div className="ck-methods-or"><span>or</span></div>}
        <label className="ck-methods-field" data-focus={typing || undefined}>
          <span>{m.field}</span>
          <span className="ck-methods-input">{m.phone && <i>US <svg viewBox="0 0 8 12" aria-hidden="true"><path d="m1.500 4L4 1.500 6.500 4M1.500 8 4 10.500 6.500 8" /></svg></i>}<input type="text" autoComplete="off" placeholder={m.hint} value={shown} onChange={(e) => setOwn(e.target.value)} /></span>
        </label>
        <button type="submit" className="ck-methods-dark" data-pressed={pressed === 'continue' || undefined}>
          Continue <span aria-hidden="true"><svg viewBox="0 0 6 8"><path d="M1 1.200v5.600c0 .4.400.6.700.4l3.600-2.800a.5.5 0 0 0 0-.8L1.700.8C1.400.6 1 .8 1 1.200Z" /></svg></span>
        </button>
        {m.passkey && <button type="button" className="ck-methods-link" data-pressed={pressed === 'passkey' || undefined}>Use passkey instead</button>}
      </div>
      <p className="ck-methods-up">No account yet? <button type="button">Sign up</button></p>
      <p className="ck-methods-by">Secured by <b><Tessera />tessera</b></p>
    </form>
  )
}
