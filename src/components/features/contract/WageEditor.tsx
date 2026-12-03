'use client'

import { useId, type CSSProperties } from 'react'
import { Handshake, Minus, Plus } from 'lucide-react'
import { toAsciiDigits } from '@/components/features/login/phone'
import { fill } from '@/components/features/landing/parts'
import { inputClass } from '@/components/ui/Field'
import type { HouseholdEstimate } from '@/data'
import { useLang } from '@/i18n/LanguageProvider'
import { smallText } from '@/components/features/booking/parts'

export const WAGE_STEP = 100

export type WageCheck = 'ok' | 'below' | 'outside'

/** Below the floor is never allowed; between the floor and the range, or above it, is outside the fair range. */
export function checkWage(wage: number, est: HouseholdEstimate): WageCheck {
  if (!Number.isFinite(wage) || wage < est.floor) return 'below'
  if (wage < est.salary.low || wage > est.salary.high) return 'outside'
  return 'ok'
}

type Props = {
  /** ASCII digits as typed. */
  text: string
  onText: (text: string) => void
  est: HouseholdEstimate
  workerName: string
}

/** The agreed wage: a stepper with a typed amount, and a slider across the fair range. */
export function WageEditor({ text, onText, est, workerName }: Props) {
  const { t, lang, fmt } = useLang()
  const w = t.contract.terms.wage
  const id = useId()
  const wage = text === '' ? NaN : Number(text)
  const check = checkWage(wage, est)
  const { low, high } = est.salary
  // Out-of-range values snap back in on the first step.
  const step = (dir: 1 | -1) => {
    const base = Number.isFinite(wage) ? wage : est.salary.mid
    const next = base < low ? low : base > high ? high : Math.min(high, Math.max(low, Math.round(base / WAGE_STEP) * WAGE_STEP + dir * WAGE_STEP))
    onText(String(next))
  }
  const sliderValue = Number.isFinite(wage) ? Math.min(high, Math.max(low, wage)) : est.salary.mid
  const fillPct = high > low ? ((sliderValue - low) / (high - low)) * 100 : 100
  const error =
    check === 'below'
      ? fill(w.below, { wage: Number.isFinite(wage) ? fmt.taka(wage) : fmt.taka(0), floor: fmt.taka(est.floor) })
      : check === 'outside'
        ? fill(w.outside, { low: fmt.taka(low), high: fmt.taka(high) })
        : null

  return (
    <div className="grid gap-3">
      <div className="flex items-center gap-2">
        <button
          type="button"
          aria-label={w.less}
          disabled={Number.isFinite(wage) && wage <= low && wage >= est.floor}
          onClick={() => step(-1)}
          className="press inline-flex size-12 shrink-0 items-center justify-center rounded-xl border border-tin-300 bg-tin-50 text-green-700 hover:bg-tin-200 disabled:cursor-not-allowed disabled:opacity-35"
        >
          <Minus aria-hidden className="size-5" />
        </button>
        <div className="relative min-w-0 flex-1">
          <span aria-hidden className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-[1.2rem] font-bold text-ink-muted">
            {lang === 'bn' ? '৳' : 'Tk'}
          </span>
          <input
            id={`${id}-wage`}
            type="text"
            inputMode="numeric"
            aria-label={w.label}
            aria-invalid={check !== 'ok' || undefined}
            aria-describedby={`${id}-note`}
            value={Number.isFinite(wage) ? fmt.num(wage) : ''}
            onChange={(e) => onText(toAsciiDigits(e.target.value).replace(/\D/g, '').slice(0, 6))}
            className={`${inputClass} tabular h-12 ${lang === 'bn' ? 'pl-9' : 'pl-12'} text-[1.45rem] font-bold text-green-700 aria-invalid:text-alert-700`}
          />
        </div>
        <button
          type="button"
          aria-label={w.more}
          disabled={Number.isFinite(wage) && wage >= high}
          onClick={() => step(1)}
          className="press inline-flex size-12 shrink-0 items-center justify-center rounded-xl border border-tin-300 bg-tin-50 text-green-700 hover:bg-tin-200 disabled:cursor-not-allowed disabled:opacity-35"
        >
          <Plus aria-hidden className="size-5" />
        </button>
      </div>

      <div className="grid gap-1">
        <input
          type="range"
          aria-label={w.slider}
          aria-valuetext={fmt.taka(sliderValue)}
          min={low}
          max={high}
          step={WAGE_STEP}
          value={sliderValue}
          onChange={(e) => onText(e.target.value)}
          className="wage-range"
          style={{ '--fill': `${fillPct}%` } as CSSProperties}
        />
        <div aria-hidden className="tabular flex justify-between text-[13px] font-semibold text-ink-muted [&:lang(bn)]:text-[14px]">
          <span>{fmt.taka(low)}</span>
          <span>{fmt.taka(high)}</span>
        </div>
      </div>

      <div id={`${id}-note`} className="grid gap-2">
        {error ? (
          <p role="alert" className={`${smallText} rounded-xl border border-alert/35 bg-alert/8 px-3 py-2 font-semibold text-alert-700`}>
            {error}
          </p>
        ) : null}
        <p className={`${smallText} text-ink`}>{fill(w.body, { name: workerName })}</p>
        <p className={`${smallText} flex items-start gap-2 font-semibold text-green-700`}>
          <Handshake aria-hidden className="mt-0.5 size-[18px] shrink-0" />
          {w.agree}
        </p>
      </div>
    </div>
  )
}
