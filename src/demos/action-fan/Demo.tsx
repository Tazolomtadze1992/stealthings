import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent } from 'react'
import type { DemoProps } from '../../shell/registry'
import { useAutoplay } from '../../shell/useAutoplay'
import { ART } from './art'
import { G, Timeline } from './Timeline'
import './action-fan.css'

/**
 * ACTION FAN
 * One round button. Tap it and the screen steps back, while three actions climb up out of the button.
 *
 * HOW IT WORKS
 * 1. The screen is not covered, it is put out of focus: a pane of dark blue glass over it goes from 0 to 22px of blur.
 *    You still feel what was there, but there is nothing left to read except the three labels.
 * 2. The dark + turns an eighth of a turn and is a cross. In the same moment the circle goes from near black to white,
 *    so the most visible thing on the dark screen is the way back.
 * 3. The actions start 34px below their places and fade in, the nearest to the button first, each 0.06s after the one
 *    below. They go a hair past their place and settle. Buttons and labels move as one, so each row reads as one thing.
 * 4. Closing has no order: all three sink and fade together in 0.18s. You have decided, so it gets out of the way.
 * 5. Everything is a CSS transition from wherever it is now, so tapping fast just turns it round half way.
 *
 * TIMINGS read from the original: button shrinks a little on press, blur begins about 0.06s after the tap and is full
 * at 0.2s, the first action shows at about 0.15s, all three stand at about 0.4s.
 * Keyboard: arrows move through the actions from the bottom up, Escape closes and returns to the button.
 * Differs from the original: own entries and photos, Inter, simpler glass (a thin rim of light, nothing is bent by it).
 * The small overshoot and how far each action travels are guesses from three frames.
 */

const ACTIONS: [string, string, boolean][] = [['Log a moment', ART.note, false], ['Voice note', ART.mic, true], ['Import messages', ART.chat, true]]

export default function Demo({ autoplay }: DemoProps) {
  const [open, setOpen] = useState(false)
  const main = useRef<HTMLButtonElement>(null), list = useRef<HTMLDivElement>(null)
  const close = () => { if (list.current?.contains(document.activeElement)) main.current?.focus({ preventScroll: true }); setOpen(false) }

  const keys = (e: KeyboardEvent) => {
    if (!open) return
    const all = [...list.current!.querySelectorAll('button')], at = all.indexOf(document.activeElement as HTMLButtonElement)
    const to = { ArrowUp: Math.min(at + 1, all.length - 1), ArrowDown: at - 1, Home: 0, End: all.length - 1 }[e.key]
    if (to !== undefined) { e.preventDefault(); (to < 0 ? main.current! : all[to]).focus() }
    if (e.key === 'Escape') { e.preventDefault(); close() }
  }
  useEffect(() => { // Escape also works when the focus is somewhere else
    if (!open) return
    const esc = (e: globalThis.KeyboardEvent) => { if (e.key === 'Escape') setOpen(false) }
    addEventListener('keydown', esc)
    return () => removeEventListener('keydown', esc)
  }, [open])
  useAutoplay(autoplay, async ({ wait }) => { setOpen(false); await wait(800); setOpen(true); await wait(2000); setOpen(false); await wait(900) })

  return (
    <div className="action-fan">
      <div className="action-fan-phone" data-open={open || undefined} onKeyDown={keys}>
        <Timeline />
        <div className="action-fan-glass" onClick={close} />
        <div ref={list} id="action-fan-list" className="action-fan-list" role="menu" aria-label="Create" inert={!open}>
          {ACTIONS.map(([name, d, full], i) => (
            <button key={name} type="button" role="menuitem" tabIndex={-1} style={{ '--i': i } as CSSProperties} onClick={close}>{name}<i><G d={d} full={full} /></i></button>
          ))}
        </div>
        <button ref={main} type="button" className="action-fan-main" aria-label={open ? 'Close' : 'Create'} aria-haspopup="menu" aria-expanded={open} aria-controls="action-fan-list" onClick={() => (open ? close() : setOpen(true))}><G d={ART.plus} /></button>
      </div>
    </div>
  )
}
