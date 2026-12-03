'use client'

import { useId, useState } from 'react'
import { ChevronDown, Sparkles } from 'lucide-react'
import { RANKER_WEIGHTS } from '@/data'
import type { Match } from '@/data'
import { useLang } from '@/i18n/LanguageProvider'
import { smallText } from '@/components/features/booking/parts'

/**
 * "Why this match": one horizontal bar per ranking feature. Each bar fills to
 * the points that feature gave out of its weight, and the points add up to the
 * match score shown on the card.
 */
export function WhyMatch({ match }: { match: Match }) {
  const { t, pick, fmt } = useLang()
  const m = t.matches
  const [open, setOpen] = useState(false)
  const id = useId()
  return (
    <div className="rounded-xl border border-tin-300 bg-tin">
      <button
        type="button"
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen((v) => !v)}
        className="press flex min-h-12 w-full items-center gap-2 rounded-xl px-3 text-left text-[15px] font-bold text-green-700 hover:bg-green-700/6 [&:lang(bn)]:text-[16px]"
      >
        <Sparkles aria-hidden className="size-[18px] shrink-0 text-marigold-600" />
        <span className="flex-1">{m.why}</span>
        <ChevronDown aria-hidden className={`size-5 shrink-0 transition-transform duration-200 ease-out ${open ? 'rotate-180' : ''}`} />
      </button>
      <div
        id={id}
        inert={!open}
        className={`grid transition-[grid-template-rows] duration-250 ease-out ${open ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'}`}
      >
        <div className="overflow-hidden">
          <div className="grid gap-3 px-3 pt-1 pb-3">
            <p className={`${smallText} text-ink-muted`}>{m.whyNote}</p>
            <ul data-testid="why-bars" className="grid gap-2.5">
              {match.reasons.map((r, i) => {
                const max = Math.round(RANKER_WEIGHTS[r.feature] * 100)
                const ratio = max > 0 ? r.contribution / max : 0
                return (
                  <li key={r.feature} className="grid gap-1">
                    <div className="flex items-baseline justify-between gap-3 text-[14px] leading-snug [&:lang(bn)]:text-[15px]">
                      <span className="font-semibold text-ink">{pick(r.label)}</span>
                      <span className="tabular shrink-0 text-ink-muted">
                        <span className="font-bold text-ink">{fmt.num(r.contribution)}</span>/{fmt.num(max)}
                      </span>
                    </div>
                    <div aria-hidden className="h-2 overflow-hidden rounded-full bg-tin-200 shadow-[inset_0_1px_1px_color-mix(in_srgb,var(--color-ink)_8%,transparent)]">
                      <div
                        className="h-full origin-left rounded-full bg-green-700 transition-transform duration-250 ease-out"
                        style={{ transform: `scaleX(${open ? ratio : 0})`, transitionDelay: open ? `${i * 30}ms` : '0ms' }}
                      />
                    </div>
                  </li>
                )
              })}
            </ul>
            <p className="tabular flex items-baseline justify-between gap-3 border-t border-tin-300 pt-2.5 text-[15px] font-bold [&:lang(bn)]:text-[16px]">
              <span>{m.total}</span>
              <span className="text-green-700">
                {fmt.num(match.score)}
                <span className="font-semibold text-ink-muted">/{fmt.num(100)}</span>
              </span>
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
