'use client'

import { Fragment, type ReactNode } from 'react'
import type { Lang } from '@/i18n/types'

/** One content column for every landing section, so all edges line up. */
export const wrap = 'mx-auto w-full max-w-6xl px-4 md:px-8'

/** Fills {key} slots in a dictionary string. */
export function fill(template: string, vars: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (m, k: string) => (k in vars ? String(vars[k]) : m))
}

/**
 * A name as an owner: "Rehana’s" / "রেহানার", "তানভীর আহমেদের". In Bangla the
 * ending follows the last letter: a vowel takes র, a consonant takes ের.
 */
export function possessive(name: string, lang: Lang): string {
  if (lang === 'en') return `${name}’s`
  return /[\u0985-\u0994\u09BE-\u09CC]$/.test(name) ? `${name}র` : `${name}ের`
}

/** Renders **marked** runs of a dictionary string with the given class (painted emphasis). */
export function Painted({ text, className }: { text: string; className: string }) {
  return (
    <>
      {text.split('**').map((part, i) =>
        i % 2 ? (
          <span key={i} className={className}>
            {part}
          </span>
        ) : (
          <Fragment key={i}>{part}</Fragment>
        ),
      )}
    </>
  )
}

const BN_DIGITS = '০১২৩৪৫৬৭৮৯'
const toBn = (s: string) => s.replace(/[0-9]/g, (d) => BN_DIGITS[Number(d)])

/** Digits of any ASCII string in the current script, e.g. a phone number or "4.6". */
export const digits = (s: string, lang: Lang) => (lang === 'bn' ? toBn(s) : s)

/** "11:32" -> "11:32 AM" or "সকাল ১১:৩২". */
export function clock(hhmm: string, lang: Lang): string {
  const [h, m] = hhmm.split(':').map(Number)
  const h12 = ((h + 11) % 12) + 1
  const mm = String(m).padStart(2, '0')
  if (lang === 'en') return `${h12}:${mm} ${h < 12 ? 'AM' : 'PM'}`
  const part = h < 12 ? 'সকাল' : h < 15 ? 'দুপুর' : h < 18 ? 'বিকেল' : h < 20 ? 'সন্ধ্যা' : 'রাত'
  return `${part} ${toBn(`${h12}:${mm}`)}`
}

/** Small painted label for demo numbers and assumptions. */
export function Tag({ children, tone = 'light', className = '' }: { children: ReactNode; tone?: 'light' | 'dark'; className?: string }) {
  const tones = {
    light: 'border-ink/15 bg-tin-200 text-ink-muted',
    dark: 'border-tin/25 bg-tin/10 text-tin/85',
  }
  return (
    <span
      className={`inline-flex min-h-6 items-center rounded-full border px-2.5 text-[13px] [&:lang(bn)]:text-[14px] leading-[1.4] font-semibold whitespace-nowrap ${tones[tone]} ${className}`.trim()}
    >
      {children}
    </span>
  )
}

const DIGIT_SETS = { en: '0123456789', bn: BN_DIGITS }
const digitOf = (c: string) => {
  const en = DIGIT_SETS.en.indexOf(c)
  return en >= 0 ? en : DIGIT_SETS.bn.indexOf(c)
}

/**
 * A formatted amount whose digits roll to their new value (250ms, ease-out).
 * Columns are keyed from the right, so the units digit stays put when the
 * number grows a digit. Screen readers get the plain text once.
 */
export function RollingNumber({ text, lang, className = '' }: { text: string; lang: Lang; className?: string }) {
  const chars = Array.from(text)
  const set = DIGIT_SETS[lang]
  return (
    <span className={`tabular relative inline-flex ${className}`.trim()}>
      <span className="sr-only">{text}</span>
      <span aria-hidden className="inline-flex items-start leading-[1.2]">
        {chars.map((c, i) => {
          const pos = chars.length - i
          const d = digitOf(c)
          if (d < 0) {
            return (
              <span key={`s${pos}`} className="h-[1.2em] whitespace-pre">
                {c}
              </span>
            )
          }
          return (
            // The invisible current digit sizes the column, so the number keeps its natural spacing
            <span key={`d${pos}`} className="relative inline-block h-[1.2em] overflow-hidden">
              <span className="invisible">{set[d]}</span>
              <span
                className="absolute inset-x-0 top-0 flex flex-col transition-transform duration-[250ms] ease-out"
                style={{ transform: `translateY(-${d * 10}%)` }}
              >
                {Array.from(set).map((x) => (
                  <span key={x} className="h-[1.2em] text-center">
                    {x}
                  </span>
                ))}
              </span>
            </span>
          )
        })}
      </span>
    </span>
  )
}
