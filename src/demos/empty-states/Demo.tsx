import { useState, type CSSProperties } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import type { DemoProps } from '../../shell/registry'
import { useAutoplay } from '../../shell/useAutoplay'
import { FolderArt, ListArt, WindowArt } from './Art'
import './empty-states.css'

/**
 * EMPTY STATES THAT ARRIVE
 * Three "nothing here yet" cards. Each one builds itself in reading order: card, picture, title, text, button.
 *
 * HOW IT WORKS
 * 1. The parts overlap. Each one starts while the one before it is still slowing down, so it reads as one movement
 *    and not as a queue. All start times are in the list below, counted from the moment the card starts to grow.
 * 2. The card grows from nothing with a very fast start and a long tail: half its size after 0.08s, the last tenth
 *    takes half a second. The content comes in during that tail.
 * 3. The words stand in a box that cuts them off at the bottom, and rise into it one after another. The last word is
 *    slower than the others, which makes the line land softly.
 * 4. Folder and button come in a little too big and settle to their size. Nothing else on the card moves then.
 * 5. Changing: the old card shrinks to 70% and fades, and the new one already grows on top of it. Neither waits.
 *
 * Read from the original: card about 1.2s with most of it in 0.4s, words 0.02s to 0.07s apart, old card gone in about 0.38s.
 * Differs from the original: my own mark in the window, the three dots to switch (press the current one to replay) and
 * the button that goes on to the next card. The film changes by itself.
 */

const STATES = [
  { title: 'Create your first Workspace', text: ['Please insert modal description here.'], button: 'Create Workspace', Art: WindowArt, w: 327, h: 282, at: [179, 204, 228], start: [0.42, 0.56, 0.8], gap: [0.07, 0.045] },
  { title: 'Create your first folder', text: ['There are no files in this workspace. To continue,', 'please create a workspace.'], button: 'Create Folder', Art: FolderArt, w: 327, h: 282, at: [134.5, 159, 200], start: [0.78, 0.74, 0.72], gap: [0.045, 0.018] },
  { title: 'Create your first Artifact', text: ['Please create your first artifact to continue.'], button: 'Create Artifact', Art: ListArt, w: 360, h: 189, at: [87, 112, 136], start: [0.45, 0.55, 0.8], gap: [0.07, 0.04] },
]

/** One line of words that rise one after another behind a cut-off edge. */
function Words({ line, start, gap }: { line: string; start: number; gap: number }) {
  const words = line.split(' ')
  return <span className="empty-states-line">{words.map((w, i) => (
    <span key={i}><span className="empty-states-word" style={{ '--d': `${start + i * gap}s`, '--t': i === words.length - 1 ? '0.6s' : '0.36s' } as CSSProperties}>{w}</span>{i < words.length - 1 && ' '}</span>
  ))}</span>
}

export default function Demo({ autoplay = false }: DemoProps) {
  const still = !!useReducedMotion()
  const [{ i, run, key }, set] = useState({ i: 0, run: 0, key: false }) // `run` goes up on every change, so the same card can replay
  const go = (to: number, key = false) => set((now) => ({ i: to, run: now.run + 1, key })) // `key`: pressed with the keyboard, so the focus moves along
  useAutoplay(autoplay, async ({ wait }) => { for (const n of [0, 1, 2]) { go(n); await wait(2300) } })

  const { title, text, button, Art, w, h, at, start, gap } = STATES[i]
  return (
    <div className="empty-states">
      <div className="empty-states-stage" aria-live="polite">
        <AnimatePresence>
          <motion.section key={run} className="empty-states-card" aria-label={title} style={{ width: w, height: h, marginLeft: -w / 2, marginTop: -h / 2, zIndex: run }}
            initial={{ scale: still ? 1 : 0, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}
            exit={still ? { opacity: 0, transition: { duration: 0.15 } } : { scale: 0.7, opacity: 0, transition: { duration: 0.38, ease: [0.3, 0.2, 0.6, 1] } }}
            transition={still ? { duration: 0.15 } : { scale: { duration: 1.2, ease: [0.16, 1, 0.3, 1] }, opacity: { duration: 0.22, ease: 'easeOut' } }}>
            <Art />
            <h3 className="empty-states-title" style={{ top: at[0] }}><Words line={title} start={start[0]} gap={gap[0]} /></h3>
            <p className="empty-states-text" style={{ top: at[1] }}>{text.map((l, n) => <Words key={n} line={l} start={start[1] + n * 0.16} gap={gap[1]} />)}</p>
            <button type="button" className="empty-states-button" style={{ top: at[2], '--d': `${start[2]}s` } as CSSProperties} autoFocus={key} onClick={(e) => go((i + 1) % STATES.length, e.detail === 0)}>
              <svg width="12" height="12" viewBox="0 0 12 12" stroke="currentColor" strokeWidth="1.2" aria-hidden="true"><path d="M6 1v10M1 6h10" /></svg>{button}
            </button>
          </motion.section>
        </AnimatePresence>
      </div>
      <div className="empty-states-dots" role="group" aria-label="Empty state">
        {STATES.map((s, n) => <button key={s.button} type="button" aria-label={n === i ? `Replay: ${s.title}` : s.title} aria-current={n === i} onClick={() => go(n)} />)}
      </div>
    </div>
  )
}
