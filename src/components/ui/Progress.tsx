'use client'

import { useLang } from '@/i18n/LanguageProvider'

type ProgressProps = {
  value: number
  max?: number
  /** Visible label and the bar's accessible name. */
  label: string
  /** Overrides the "value / max" readout, e.g. "ধাপ ৩/৮". */
  valueText?: string
  className?: string
}

export function Progress({ value, max = 100, label, valueText, className = '' }: ProgressProps) {
  const { fmt } = useLang()
  const clamped = Math.min(Math.max(value, 0), max)
  const ratio = max > 0 ? clamped / max : 0
  const readout = valueText ?? `${fmt.num(clamped)}/${fmt.num(max)}`
  return (
    <div className={`grid gap-2 ${className}`.trim()}>
      <div className="flex items-baseline justify-between gap-3 text-sm leading-snug">
        <span className="font-semibold text-ink">{label}</span>
        <span className="tabular font-medium text-ink-muted">{readout}</span>
      </div>
      <div
        role="progressbar"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={max}
        aria-valuenow={clamped}
        aria-valuetext={readout}
        className="h-2 overflow-hidden rounded-full bg-tin-200 shadow-[inset_0_1px_1px_color-mix(in_srgb,var(--color-ink)_8%,transparent)]"
      >
        <div
          className="h-full rounded-full bg-green-700 transition-transform duration-250 ease-out"
          style={{ transform: `translateX(${(ratio - 1) * 100}%)` }}
        />
      </div>
    </div>
  )
}
