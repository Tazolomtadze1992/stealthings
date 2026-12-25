import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'

/**
 * A tiny audio player shared by every demo.
 *
 * Two kinds of track:
 *  - with `url`  → a real audio clip (album previews). Plays through an
 *                  <audio> element; the ring reads the element's own
 *                  currentTime, so buffering pauses the ring too.
 *  - text only   → read aloud by the browser's speech synthesis (the book
 *                  demos, which have no audio). The ring runs off this
 *                  player's own clock instead.
 */

export type Track = { previewId: string; text: string; url?: string }

type PlayerState = {
  previewId: string | null
  isPlaying: boolean
  duration: number // seconds
  elapsedAtPause: number // seconds played before the latest resume
  resumedAt: number | null // performance.now() of latest resume
}

type Player = PlayerState & {
  play: (track: Track) => void
  toggle: () => void
  playOrToggle: (track: Track) => boolean
  close: () => void
  /** Current playback position in seconds, computed on demand. */
  currentTime: () => number
}

const idle: PlayerState = { previewId: null, isPlaying: false, duration: 0, elapsedAtPause: 0, resumedAt: null }

const PlayerContext = createContext<Player | null>(null)

// Rough reading time at rate 1: ~2.6 words/s, with a floor so the ring
// always has time to be seen.
const estimateDuration = (text: string) => Math.max(4, text.split(/\s+/).length / 2.6)

const speech = typeof window !== 'undefined' ? window.speechSynthesis : undefined

export function PlayerProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<PlayerState>(idle)
  const stateRef = useRef(state)
  stateRef.current = state
  const endTimer = useRef<number | null>(null)
  const audio = useRef<HTMLAudioElement | null>(null)

  const clearEnd = () => {
    if (endTimer.current !== null) window.clearTimeout(endTimer.current)
    endTimer.current = null
  }

  const currentTime = useCallback(() => {
    const s = stateRef.current
    if (audio.current) return Math.min(s.duration, audio.current.currentTime)
    const live = s.isPlaying && s.resumedAt !== null ? (performance.now() - s.resumedAt) / 1000 : 0
    return Math.min(s.duration, s.elapsedAtPause + live)
  }, [])

  const stopAudio = () => {
    const a = audio.current
    if (!a) return
    a.onloadedmetadata = a.onended = null
    a.pause()
    a.removeAttribute('src')
    a.load()
    audio.current = null
  }

  const close = useCallback(() => {
    clearEnd()
    stopAudio()
    speech?.cancel()
    setState(idle)
  }, [])

  // Schedule "track finished" for whatever time remains.
  const scheduleEnd = useCallback(
    (remaining: number) => {
      clearEnd()
      endTimer.current = window.setTimeout(close, remaining * 1000)
    },
    [close],
  )

  const play = useCallback(
    (track: Track) => {
      speech?.cancel()
      clearEnd()
      stopAudio()

      if (track.url) {
        const a = new Audio(track.url)
        audio.current = a
        // Store previews are 30s; use that until the real length is known.
        a.onloadedmetadata = () => {
          if (audio.current === a && Number.isFinite(a.duration)) setState((s) => ({ ...s, duration: a.duration }))
        }
        a.onended = () => audio.current === a && close()
        a.play().catch(() => audio.current === a && close())
        setState({ previewId: track.previewId, isPlaying: true, duration: 30, elapsedAtPause: 0, resumedAt: performance.now() })
        return
      }

      const duration = estimateDuration(track.text)
      if (speech) speech.speak(new SpeechSynthesisUtterance(track.text))
      setState({ previewId: track.previewId, isPlaying: true, duration, elapsedAtPause: 0, resumedAt: performance.now() })
      scheduleEnd(duration)
    },
    [scheduleEnd],
  )

  const toggle = useCallback(() => {
    const s = stateRef.current
    if (!s.previewId) return
    if (audio.current) {
      if (s.isPlaying) audio.current.pause()
      else void audio.current.play()
      setState({ ...s, isPlaying: !s.isPlaying })
      return
    }
    if (s.isPlaying) {
      clearEnd()
      speech?.pause()
      setState({ ...s, isPlaying: false, elapsedAtPause: currentTime(), resumedAt: null })
    } else {
      speech?.resume()
      setState({ ...s, isPlaying: true, resumedAt: performance.now() })
      scheduleEnd(s.duration - s.elapsedAtPause)
    }
  }, [currentTime, scheduleEnd])

  // Click on a cover or its button: start this track, or pause/resume it if
  // it's already the current one. Returns true if it's now playing.
  const playOrToggle = useCallback(
    (track: Track) => {
      const s = stateRef.current
      if (s.previewId === track.previewId) {
        toggle()
        return !s.isPlaying
      }
      play(track)
      return true
    },
    [play, toggle],
  )

  useEffect(() => close, [close])

  const value = useMemo(
    () => ({ ...state, play, toggle, playOrToggle, close, currentTime }),
    [state, play, toggle, playOrToggle, close, currentTime],
  )
  return <PlayerContext.Provider value={value}>{children}</PlayerContext.Provider>
}

export function usePlayer() {
  const p = useContext(PlayerContext)
  if (!p) throw new Error('usePlayer must be used inside <PlayerProvider>')
  return p
}
