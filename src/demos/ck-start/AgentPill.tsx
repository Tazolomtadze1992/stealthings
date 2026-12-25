import { useEffect, useRef, useState } from 'react'
import './agent-pill.css'

/**
 * The small grey "copy prompt" button. Shared by ck-start and ck-wall.
 * Press: the words and the icon swap by a tiny blur and fade (0.13s) and the pill gets 14px shorter. After 2s it goes back.
 */
const PROMPT = 'Add sign-in, user profiles and organizations to this project with Tessera.'

export function AgentPill({ dark, pressed = false }: { dark?: boolean; pressed?: boolean }) {
  const [copied, setCopied] = useState(false), timer = useRef(0)
  useEffect(() => () => clearTimeout(timer.current), [])
  const copy = () => {
    navigator.clipboard?.writeText(PROMPT).catch(() => {})
    setCopied(true); clearTimeout(timer.current); timer.current = window.setTimeout(() => setCopied(false), 2000)
  }
  const done = copied || pressed
  return (
    <button type="button" className="ck-agent" data-done={done} data-dark={dark} onClick={copy} aria-label="Copy agent prompt">
      <span className="ck-agent-marks" aria-hidden="true">
        <i style={{ background: 'linear-gradient(#e0876a, #d97757)' }}><svg viewBox="0 0 16 16"><path d="M8 1.500c.6 4 2.500 5.900 6.500 6.500-4 .6-5.900 2.500-6.500 6.500C7.400 10.500 5.500 8.600 1.500 8 5.500 7.400 7.400 5.500 8 1.500Z" fill="#fff" /></svg></i>
        <i style={{ background: 'linear-gradient(#fff, #ededed)' }}><svg viewBox="0 0 16 16"><rect x="1" y="2.500" width="14" height="11" rx="4" fill="#4a7cff" /><path d="M8.500 10h3" stroke="#fff" strokeWidth="1.500" strokeLinecap="round" /></svg></i>
        <i className="is-black"><svg viewBox="0 0 16 16"><path d="m8 1.500 6 6.500-6 6.500L2 8z" fill="#fff" /><path d="M8 1.500 14 8H8z" fill="#111" fillOpacity="0.55" /></svg></i>
      </span>
      <span className="ck-agent-word" aria-hidden="true"><b>Prompt copied</b><b>Build with agents</b></span>
      <span className="ck-agent-icon" aria-hidden="true">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><rect x="9" y="9" width="13" height="13" rx="2" /><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" /></svg>
        <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.300" strokeLinecap="round" strokeLinejoin="round"><path d="m3 8 3 3 7-7" /></svg>
      </span>
      <span className="ck-agent-say" aria-live="polite">{copied ? 'Prompt copied' : ''}</span>
    </button>
  )
}
