'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { Asterisk, Hash } from 'lucide-react'
import { digits, fill } from '@/components/features/landing/parts'
import { useLang } from '@/i18n/LanguageProvider'
import { KEYS, isKey, type Key } from './call'

/** The letters printed under each digit on a real handset (decorative). */
const LETTERS: Record<Key, string> = {
  '1': '',
  '2': 'abc',
  '3': 'def',
  '4': 'ghi',
  '5': 'jkl',
  '6': 'mno',
  '7': 'pqrs',
  '8': 'tuv',
  '9': 'wxyz',
  '*': '',
  '0': '+',
  '#': '',
}

const BN_DIGITS = '০১২৩৪৫৬৭৮৯'

/** Text fields keep their own typing; radios, buttons and the page body do not. */
function isTyping(el: EventTarget | null): boolean {
  if (!(el instanceof HTMLElement)) return false
  if (el.isContentEditable) return true
  if (el instanceof HTMLTextAreaElement || el instanceof HTMLSelectElement) return true
  if (el instanceof HTMLInputElement) {
    return !['radio', 'checkbox', 'button', 'submit', 'reset', 'range', 'color', 'file', 'image'].includes(el.type)
  }
  return false
}

type Props = {
  /** Physical keys 0–9, * and # press the keypad only while the call is live. */
  listen: boolean
  onKey: (k: Key) => void
  /** Keys the current prompt takes: they glow marigold. */
  expected: Key[]
}

/**
 * The 12-key pad. Every key is a real button with its own name ("Key 1").
 * A key sinks 2px on press, whether it was clicked, tapped or typed on the
 * keyboard, so each press is felt the way a handset key gives under a thumb.
 */
export function Keypad({ listen, onKey, expected }: Props) {
  const { t, lang } = useLang()
  const p = t.ivr.phone
  const [down, setDown] = useState<Key | null>(null)
  const timer = useRef<number | undefined>(undefined)

  const flash = useCallback((k: Key) => {
    window.clearTimeout(timer.current)
    setDown(k)
    timer.current = window.setTimeout(() => setDown(null), 140)
  }, [])
  useEffect(() => () => window.clearTimeout(timer.current), [])

  useEffect(() => {
    if (!listen) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.repeat || e.ctrlKey || e.metaKey || e.altKey) return
      if (isTyping(e.target)) return
      // A Bangla keyboard types ১ for 1: both press the same key.
      const bnAt = BN_DIGITS.indexOf(e.key)
      const k = bnAt >= 0 ? String(bnAt) : e.key
      if (!isKey(k)) return
      flash(k)
      onKey(k)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [listen, onKey, flash])

  const name = (k: Key) => (k === '*' ? p.star : k === '#' ? p.hash : fill(p.key, { k: digits(k, lang) }))

  return (
    <div role="group" aria-label={p.keypad} className="grid grid-cols-3 gap-x-2.5 gap-y-2">
      {KEYS.map((k) => {
        const hint = expected.includes(k)
        return (
          <button
            key={k}
            type="button"
            aria-label={name(k)}
            data-key={k}
            data-pressed={down === k ? 'true' : undefined}
            onClick={(e) => {
              // Enter or Space on a focused key: show the press the pointer would have.
              if (e.detail === 0) flash(k)
              onKey(k)
            }}
            className="phone-key relative flex h-12 items-center justify-center gap-1.5 rounded-[14px] bg-tin-50 text-ink select-none"
          >
            {hint ? <span aria-hidden className="key-hint pointer-events-none absolute -inset-[3px] rounded-[17px] border-2 border-marigold" /> : null}
            <span aria-hidden className="tabular inline-flex w-6 justify-center text-[23px] leading-none font-bold">
              {k === '*' ? <Asterisk className="size-5" strokeWidth={2.8} /> : k === '#' ? <Hash className="size-5" strokeWidth={2.6} /> : digits(k, lang)}
            </span>
            <span aria-hidden className="w-[2.1rem] text-[12px] leading-none font-semibold tracking-[0.04em] text-ink-muted uppercase">
              {LETTERS[k]}
            </span>
          </button>
        )
      })}
    </div>
  )
}
