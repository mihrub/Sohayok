'use client'

import { useEffect, useState, type CSSProperties } from 'react'
import { TrendingUp } from 'lucide-react'
import { PanelBorder } from '@/components/brand/PanelBorder'
import { TrustPlate } from '@/components/brand/TrustPlate'
import { plateParts, tierLabel } from '@/components/features/booking/parts'
import { RollingNumber, digits, fill, possessive } from '@/components/features/landing/parts'
import type { Worker } from '@/data'
import { useLang } from '@/i18n/LanguageProvider'
import { TierMedal } from './parts'

/**
 * The roll: one tick per point, each a little slower than the last, so the
 * figure settles like an odometer. Ticks retarget the digit's 250ms slide, so
 * it reads as one continuous roll. 150 + 720ms, done well under 900ms.
 */
const START_MS = 150
const TICKS_MS = [110, 120, 140, 160, 190]
/** When the roll lands: the delta chip and the tier step-up pop in then. */
export const LANDED_MS = START_MS + TICKS_MS.reduce((a, b) => a + b, 0)

const reducedMotion = () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches

/** Counts from `before` to `after` once on mount; under reduced motion it jumps straight to `after`. */
function useScoreRoll(before: number, after: number) {
  const [n, setN] = useState(before)
  useEffect(() => {
    if (reducedMotion()) {
      const id = window.setTimeout(() => setN(after), 0)
      return () => window.clearTimeout(id)
    }
    const ids: number[] = []
    let at = START_MS
    for (let v = before + 1, i = 0; v <= after; v++, i++) {
      at += TICKS_MS[Math.min(i, TICKS_MS.length - 1)]
      const value = v
      ids.push(window.setTimeout(() => setN(value), at))
    }
    return () => ids.forEach((id) => window.clearTimeout(id))
  }, [before, after])
  return n
}

type Props = { worker: Worker; before: number; after: number }

/** The hero: her plate on painted green, the score rolling 81 → 86, and what changed this month. */
export function ScoreHero({ worker, before, after }: Props) {
  const { t, lang, pick, fmt } = useLang()
  const s = t.score
  const n = useScoreRoll(before, after)
  const p = plateParts(worker, pick)
  const firstName = pick(worker.name).split(' ')[0]

  return (
    <PanelBorder tone="green">
      <div className="grid justify-items-center gap-3.5 text-center">
        <h1 className="text-[1.4rem] leading-snug font-bold text-tin-50 [&:lang(bn)]:text-[1.5rem]">{fill(s.title, { of: possessive(firstName, lang) })}</h1>
        <TrustPlate
          district={p.district}
          plateId={p.plateId}
          score={n}
          size="lg"
          scoreSlot={<RollingNumber text={fmt.num(n)} lang={lang} />}
        />
        <p className="flex flex-wrap items-center justify-center gap-x-2.5 gap-y-1.5">
          <span
            data-reveal
            className="badge-pop inline-flex min-h-8 items-center gap-1.5 rounded-full border border-ok-900 bg-ok-700 px-3 text-[15px] leading-tight font-bold text-tin-50 shadow-[0_2px_0_var(--color-ok-900)] [&:lang(bn)]:text-[16px]"
            style={{ '--reveal-delay': `${LANDED_MS}ms` } as CSSProperties}
          >
            <TrendingUp aria-hidden className="size-[18px]" strokeWidth={2.5} />
            <span className="tabular">{fill(s.delta, { n: fmt.num(after - before) })}</span>
          </span>
          <span className="tabular text-[15px] font-semibold text-tin/85 [&:lang(bn)]:text-[16px]">{fill(s.from, { before: fmt.num(before) })}</span>
        </p>
        {/* The step-up: the tier she now holds, settling in as the roll lands */}
        <div className="mt-1 flex w-full items-center gap-3 border-t border-tin/15 pt-4 text-left">
          <TierMedal tier={worker.tier} state="reached" pop delay={LANDED_MS + 80} />
          <div className="grid min-w-0 gap-0.5">
            <p className="text-[17px] leading-snug font-bold text-tin-50 [&:lang(bn)]:text-[18px]">{tierLabel(worker, t, pick, fmt.num)}</p>
            <p className="tabular text-[14px] leading-snug text-tin/85 [&:lang(bn)]:text-[15px]">
              <span className="font-semibold text-marigold">{s.reached}</span>
              {' · '}
              {fill(s.reachedMeta, { shifts: fmt.num(worker.confirmedShifts), rating: digits(worker.rating.toFixed(1), lang) })}
            </p>
          </div>
        </div>
      </div>
    </PanelBorder>
  )
}
