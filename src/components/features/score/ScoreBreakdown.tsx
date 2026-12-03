'use client'

import { AudioLines, CalendarCheck, GraduationCap, ListChecks, Star, type LucideIcon } from 'lucide-react'
import { SectionTitle, smallText } from '@/components/features/booking/parts'
import { digits, fill } from '@/components/features/landing/parts'
import { Card } from '@/components/ui/Card'
import type { ScoreComponent } from '@/data'
import { useLang } from '@/i18n/LanguageProvider'

const ICONS: Record<string, LucideIcon> = {
  ratings: Star,
  sentiment: AudioLines,
  attendance: CalendarCheck,
  confirmation: ListChecks,
  training: GraduationCap,
}

/** Five parts, each a value out of 100 times its weight; the parts add up to the score. */
export function ScoreBreakdown({ components, total }: { components: ScoreComponent[]; total: number }) {
  const { t, lang, pick, fmt } = useLang()
  const b = t.score.breakdown

  return (
    <Card as="section" aria-labelledby="breakdown-title" className="grid gap-4">
      <div className="grid gap-0.5">
        <SectionTitle id="breakdown-title">{b.title}</SectionTitle>
        <p className={`${smallText} text-ink-muted`}>{b.lede}</p>
      </div>

      <ul className="grid gap-4">
        {components.map((c) => {
          const Icon = ICONS[c.key] ?? Star
          const points = digits((c.weight * c.value).toFixed(1), lang)
          return (
            <li key={c.key} className="grid grid-cols-[auto_minmax(0,1fr)] items-start gap-x-3">
              <span aria-hidden className="inline-flex size-10 items-center justify-center rounded-xl bg-green-700/10 text-green-700">
                <Icon className="size-5" strokeWidth={2.2} />
              </span>
              <div className="grid min-w-0 gap-1.5">
                <div className="flex items-baseline justify-between gap-3">
                  <p className="text-[16px] leading-snug font-semibold [&:lang(bn)]:text-[17px]">{pick(c.label)}</p>
                  <p className="tabular shrink-0 text-[20px] leading-none font-bold text-green-700">{fmt.num(c.value)}</p>
                </div>
                <div
                  role="meter"
                  aria-label={pick(c.label)}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={c.value}
                  aria-valuetext={`${fmt.num(c.value)}/${fmt.num(100)}`}
                  className="h-2.5 overflow-hidden rounded-full bg-tin-200 shadow-[inset_0_1px_1px_color-mix(in_srgb,var(--color-ink)_8%,transparent)]"
                >
                  <div className="h-full rounded-full bg-green-700" style={{ width: `${c.value}%` }} />
                </div>
                <p className={`${smallText} tabular text-ink-muted`}>
                  {fill(b.weight, { w: fmt.pct(c.weight) })} · {fill(b.points, { p: points })}
                </p>
              </div>
            </li>
          )
        })}
      </ul>

      <div className="flex items-center justify-between gap-3 border-t-2 border-ink/15 pt-3">
        <div className="grid">
          <p className="text-[16px] leading-snug font-bold [&:lang(bn)]:text-[17px]">{b.total}</p>
          <p className={`${smallText} text-ink-muted`}>{b.sum}</p>
        </div>
        <p className="tabular rounded-lg border-2 border-ink bg-marigold px-3 py-1 text-[1.6rem] leading-tight font-bold text-ink">{fmt.num(total)}</p>
      </div>
    </Card>
  )
}
