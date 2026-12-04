'use client'

import type { ReactNode } from 'react'
import { useLang } from '@/i18n/LanguageProvider'

type PlateSize = 'sm' | 'lg'

type TrustPlateProps = {
  /** Optional subtitle label; defaults to "আইডি" / "ID". */
  district?: string
  /** Already in the current script, e.g. "১২৩৪৫" / "12345". */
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
  { root: string; pad: string; tape: string; label: string; id: string; num: string; of: string; score: string }
> = {
  sm: {
    root: 'w-[212px]',
    pad: 'gap-2.5 px-3.5 pt-3.5 pb-3',
    tape: 'left-5 h-3 w-6',
    label: 'text-[10px]',
    id: 'text-[19px]',
    num: 'text-[26px]',
    of: 'text-[10px]',
    score: 'pl-2.5',
  },
  lg: {
    root: 'w-full max-w-[344px]',
    pad: 'gap-4 px-5 pt-5 pb-4',
    tape: 'left-8 h-3.5 w-8',
    label: 'text-[12px]',
    id: 'text-[30px]',
    num: 'text-[44px]',
    of: 'text-[12px]',
    score: 'pl-4',
  },
}

const LABEL = { bn: 'আস্থা', en: 'Trust' }
const ID_LABEL = { bn: 'আইডি', en: 'ID' }

/**
 * The signature move: trust shown as a lime note pinned to the page, the way
 * a word gets its definition in a storybook. সহায়ক and the ID label run along
 * the top, the 5-digit worker ID sits large in the reading face, and the trust
 * score stands at the right. Tilted a touch, with a strip of paper tape.
 */
export function TrustPlate({ district, plateId, score, size = 'sm', className = '', scoreSlot }: TrustPlateProps) {
  const { lang, t, fmt } = useLang()
  const s = sizes[size]
  const clamped = Math.min(Math.max(Math.round(score), 0), 100)
  const value = fmt.num(clamped)
  const max = fmt.num(100)
  const subtitle = district || ID_LABEL[lang]
  const name =
    lang === 'bn'
      ? `আস্থা স্কোর ১০০-এর মধ্যে ${value}। সহায়ক কর্মী আইডি ${plateId}`
      : `Trust score ${value} out of 100. Shohayok worker ID ${plateId}`

  return (
    <div
      role="img"
      aria-label={name}
      data-testid="trust-plate"
      data-size={size}
      className={`tabular relative inline-block shrink-0 -rotate-2 select-none bg-lime text-teal-deep shadow-note ${s.root} ${className}`.trim()}
    >
      <span aria-hidden className={`absolute -top-1.5 rotate-[-4deg] bg-paper/85 ${s.tape}`} />
      <div className={`grid grid-cols-[minmax(0,1fr)_auto] items-end ${s.pad}`}>
        <div className="grid min-w-0 gap-1">
          <span className={`truncate font-extrabold uppercase leading-[1.4] tracking-[0.12em] ${s.label}`}>
            <span lang={lang}>{t.common.brand}</span> · {subtitle}
          </span>
          <span className={`truncate font-serif font-bold leading-none ${s.id}`}>{plateId}</span>
        </div>
        <div className={`grid justify-items-end border-l border-teal-deep/25 text-right ${s.score}`}>
          <span className={`font-extrabold uppercase leading-[1.4] tracking-[0.12em] ${s.label}`}>{LABEL[lang]}</span>
          <span className={`font-bold leading-none tracking-[-0.03em] ${s.num}`}>{scoreSlot ?? value}</span>
          <span className={`font-semibold leading-[1.4] ${s.of}`}>/{max}</span>
        </div>
      </div>
    </div>
  )
}
