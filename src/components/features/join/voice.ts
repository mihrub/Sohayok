'use client'

import { useCallback, useEffect, useRef, useState } from 'react'

/** How long the simulated speech-to-text "listens" before it fills a field. */
export const LISTEN_MS = 1000
/** Gap between fields when a whole answer is painted in, one field after another. */
export const PAINT_STAGGER_MS = 110

/**
 * A text answer that came either from the voice (shown in the current
 * language, so it follows the toggle) or from typing (kept as typed).
 */
export type Spoken = { heard: boolean; text: string }
export const EMPTY: Spoken = { heard: false, text: '' }
export const typed = (text: string): Spoken => ({ heard: false, text })
export const heard: Spoken = { heard: true, text: '' }

export function shown(value: Spoken, voiceValue: string): string {
  return value.heard ? voiceValue : value.text
}

/**
 * One microphone at a time. `listen(key)` shows the listening state for
 * LISTEN_MS, then calls `onHeard(key)`. Timers are cleared on unmount.
 */
export function useVoice<K extends string>(onHeard: (key: K) => void) {
  const [listening, setListening] = useState<K | null>(null)
  const timer = useRef<number | undefined>(undefined)
  const heardRef = useRef(onHeard)
  useEffect(() => {
    heardRef.current = onHeard
  }, [onHeard])
  useEffect(() => () => window.clearTimeout(timer.current), [])

  const listen = useCallback((key: K) => {
    window.clearTimeout(timer.current)
    setListening(key)
    timer.current = window.setTimeout(() => {
      setListening(null)
      heardRef.current(key)
    }, LISTEN_MS)
  }, [])

  return { listening, listen }
}
