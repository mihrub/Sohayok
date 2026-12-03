'use client'

import type { ReactNode } from 'react'
import { useLang } from '@/i18n/LanguageProvider'

type PlateSize = 'sm' | 'lg'

type TrustPlateProps = {
  /** Already in the current script, e.g. "ঢাকা মেট্রো-স" / "Dhaka Metro-S". */
  district: string
  /** Already in the current script, e.g. "১২-৩৪৫" / "12-345". */
  plateId: string
  /** 0–100 */
  score: number
  size?: PlateSize
  className?: string
  /** Draws the score figure instead of plain text, e.g. a rolling number. The plate's name still reads `score`. */
  scoreSlot?: ReactNode
}

const sizes: Record<
  PlateSize,
  { root: string; band: string; rivet: string; id: string; cell: string; label: string; num: string; of: string }
> = {
  sm: {
    root: 'w-[212px]',
    band: 'gap-1.5 px-1.5 py-[3px] text-[10.5px]',
    rivet: 'size-[7px]',
    id: 'px-2 pt-1 pb-[3px] text-[25px] tracking-[0.03em]',
    cell: 'w-[60px] px-1 py-1',
    label: 'text-[10px]',
    num: 'text-[22px]',
    of: 'text-[10px]',
  },
  lg: {
    root: 'w-full max-w-[344px]',
    band: 'gap-2.5 px-2.5 py-1.5 text-[13px]',
    rivet: 'size-[10px]',
    id: 'px-3 pt-2 pb-1.5 text-[42px] tracking-[0.04em]',
    cell: 'w-[96px] px-2 py-2',
    label: 'text-[12px]',
    num: 'text-[36px]',
    of: 'text-[13px]',
  },
}

const LABEL = { bn: 'আস্থা', en: 'Trust' }

/**
 * The signature move: trust shown as a Dhaka licence plate. A tin-white plate
 * with a double ink rule and two rivets; the district and সহায়ক run along the
 * top band, the plate ID sits large below, and the trust score is painted on a
 * marigold tag at the right like a fitness sticker.
 */
export function TrustPlate({ district, plateId, score, size = 'sm', className = '', scoreSlot }: TrustPlateProps) {
  const { lang, fmt } = useLang()
  const s = sizes[size]
  const clamped = Math.min(Math.max(Math.round(score), 0), 100)
  const value = fmt.num(clamped)
  const max = fmt.num(100)
  const name =
    lang === 'bn'
      ? `আস্থা স্কোর ১০০-এর মধ্যে ${value}। সহায়ক প্লেট ${district} ${plateId}`
      : `Trust score ${value} out of 100. Shohayok plate ${district} ${plateId}`

  return (
    <div
      role="img"
      aria-label={name}
      data-testid="trust-plate"
      data-size={size}
      className={`tabular inline-block shrink-0 select-none rounded-[6px] border-2 border-ink bg-[linear-gradient(180deg,var(--color-tin-50),var(--color-tin)_60%,var(--color-tin-200))] p-[2.5px] text-ink shadow-plate ${s.root} ${className}`.trim()}
    >
      <div className="grid grid-cols-[1fr_auto] overflow-hidden rounded-[3px] border border-ink">
        <div className={`col-span-2 flex items-center border-b border-ink font-semibold leading-[1.45] ${s.band}`}>
          <Rivet className={s.rivet} />
          <span className="min-w-0 flex-1 truncate uppercase tracking-[0.07em]">{district}</span>
          <span lang="bn" className="shrink-0 text-green-700">
            সহায়ক
          </span>
          <Rivet className={s.rivet} />
        </div>
        <div className={`flex min-w-0 items-center justify-center font-bold leading-[1.15] whitespace-nowrap ${s.id}`}>
          {plateId}
        </div>
        <div
          className={`flex flex-col items-center justify-center border-l border-ink bg-marigold text-center leading-none ${s.cell}`}
        >
          <span className={`font-semibold leading-[1.3] ${s.label}`}>{LABEL[lang]}</span>
          <span className={`font-bold leading-[1.1] ${s.num}`}>{scoreSlot ?? value}</span>
          <span className={`font-semibold leading-[1.3] ${s.of}`}>/{max}</span>
        </div>
      </div>
    </div>
  )
}

function Rivet({ className }: { className: string }) {
  return (
    <span
      aria-hidden
      className={`shrink-0 rounded-full border border-ink/70 bg-[radial-gradient(circle_at_35%_30%,var(--color-tin-50)_0%,var(--color-tin-300)_45%,var(--color-ink-muted)_100%)] shadow-[0_1px_0_var(--color-tin-50)] ${className}`}
    />
  )
}
