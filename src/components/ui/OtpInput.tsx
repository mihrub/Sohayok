'use client'

import { useEffect, useRef } from 'react'
import { toAsciiDigits } from '@/components/features/login/phone'
import { useLang } from '@/i18n/LanguageProvider'
import { toBanglaDigits } from '@/i18n/format'
import { inputClass } from './Field'

export const DEMO_OTP = '482913'
export const OTP_LENGTH = 6
const AUTOFILL_MS = 800

type OtpInputProps = {
  value: string
  onChange: (otp: string) => void
  /** Accessible name of the group and the prefix of each box, e.g. "Digit 3". */
  groupLabel: string
  digitLabel: string
  invalid?: boolean
  describedBy?: string
  /**
   * Called once, AUTOFILL_MS after mount: `true` when the demo code was filled
   * in, `false` when the person had already started typing.
   */
  onAutofill?: (filled: boolean) => void
  /** Number of boxes (default 6). */
  length?: number
  /** Fill the demo code as if the SMS arrived (default true). Off when the person reads the code from someone else. */
  autofill?: boolean
}

/**
 * One-digit boxes (six by default). The demo code lands 800ms after they
 * appear, as if the SMS had arrived; digits the person already typed are never
 * overwritten. With `autofill={false}` the person types the code themselves.
 */
export function OtpInput({ value, onChange, groupLabel, digitLabel, invalid, describedBy, onAutofill, length = OTP_LENGTH, autofill = true }: OtpInputProps) {
  const { lang, fmt } = useLang()
  const local = (s: string) => (lang === 'bn' ? toBanglaDigits(s) : s)
  const refs = useRef<(HTMLInputElement | null)[]>([])
  const valueRef = useRef(value)
  const handlers = useRef({ onChange, onAutofill })
  useEffect(() => {
    valueRef.current = value
    handlers.current = { onChange, onAutofill }
  })

  useEffect(() => {
    if (!autofill || valueRef.current.length > 0) return
    const id = window.setTimeout(() => {
      const empty = valueRef.current.length === 0
      if (empty) handlers.current.onChange(DEMO_OTP)
      handlers.current.onAutofill?.(empty)
    }, AUTOFILL_MS)
    return () => window.clearTimeout(id)
  }, [autofill])

  const setDigits = (typed: string, from: number) => {
    const digits = toAsciiDigits(typed).replace(/\D/g, '')
    const chars = value.padEnd(length, ' ').split('')
    for (let i = 0; i < digits.length && from + i < length; i++) chars[from + i] = digits[i]
    // Boxes fill left to right; a gap (space) ends the code.
    onChange(chars.join('').trimEnd().replace(/ .*/, ''))
    refs.current[Math.min(from + Math.max(digits.length, 1), length - 1)]?.focus()
  }

  return (
    <div role="group" aria-label={groupLabel} data-otp className="grid gap-2" style={{ gridTemplateColumns: `repeat(${length}, minmax(0, 1fr))` }}>
      {Array.from({ length }, (_, i) => (
        <input
          key={i}
          ref={(el) => {
            refs.current[i] = el
          }}
          type="text"
          inputMode="numeric"
          autoComplete={i === 0 ? 'one-time-code' : 'off'}
          aria-label={`${digitLabel} ${fmt.num(i + 1)}`}
          aria-invalid={invalid || undefined}
          aria-describedby={describedBy}
          value={value[i] ? local(value[i]) : ''}
          onChange={(e) => setDigits(e.target.value.slice(-1) || '', i)}
          onPaste={(e) => {
            e.preventDefault()
            setDigits(e.clipboardData.getData('text'), 0)
          }}
          onKeyDown={(e) => {
            if (e.key === 'Backspace' && !value[i]) refs.current[i - 1]?.focus()
            if (e.key === 'Backspace' && value[i]) {
              e.preventDefault()
              onChange(value.slice(0, i))
            }
          }}
          className={`${inputClass} tabular h-13 !px-0 text-center text-xl font-semibold`}
        />
      ))}
    </div>
  )
}
