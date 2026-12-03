'use client'

import { CalendarClock, EyeOff, PhoneCall, UserRound } from 'lucide-react'
import { dateLabel } from '@/components/features/booking/parts'
import { digits, fill } from '@/components/features/landing/parts'
import { Badge, type BadgeTone } from '@/components/ui/Badge'
import type { GrievanceCase } from '@/data'
import { useLang } from '@/i18n/LanguageProvider'

export type TrackedCase = GrievanceCase & { anonymous?: boolean; fresh?: boolean }

const TONE: Record<GrievanceCase['status'], BadgeTone> = { open: 'info', 'in-progress': 'warn', resolved: 'ok' }

/** Every case with its person, status and deadline. The case she came for is ringed in marigold. */
export function CaseTracker({ cases, highlight }: { cases: TrackedCase[]; highlight: string | null }) {
  const { t, lang, pick } = useLang()
  const c = t.support.cases

  return (
    <section id="cases" aria-labelledby="cases-title" className="grid scroll-mt-24 gap-3">
      <div className="grid gap-0.5">
        <h2 id="cases-title" className="text-[17px] leading-snug font-bold [&:lang(bn)]:text-[18px]">
          {c.title}
        </h2>
        <p className="text-[14.5px] leading-snug text-ink-muted [&:lang(bn)]:text-[15.5px]">{c.lede}</p>
      </div>
      <ul className="grid gap-2.5">
        {cases.map((k) => {
          const lit = k.id === highlight || Boolean(k.fresh)
          const done = k.status === 'resolved'
          return (
            <li
              key={k.id}
              id={`case-${k.id}`}
              tabIndex={-1}
              data-testid="case-row"
              data-highlight={lit}
              className={`grid scroll-mt-24 gap-2 rounded-2xl border p-4 outline-none focus-visible:outline-2 focus-visible:outline-ink ${
                lit ? 'border-marigold-600 bg-marigold/10 shadow-[inset_0_0_0_1px_var(--color-marigold-600)]' : 'border-tin-300 bg-tin-50 shadow-card'
              } ${done ? 'text-ink-muted' : ''}`}
            >
              <div className="flex items-center justify-between gap-3">
                <span className="tabular text-[14px] font-bold tracking-[0.02em] text-ink-muted [&:lang(bn)]:text-[15px]">#{digits(k.id, lang)}</span>
                <Badge tone={TONE[k.status]}>{c.status[k.status]}</Badge>
              </div>
              <p className={`text-[16.5px] leading-snug font-bold [&:lang(bn)]:text-[17.5px] ${done ? 'text-ink-muted' : 'text-ink'}`}>{pick(k.type)}</p>
              <ul className="grid gap-1 text-[14.5px] leading-snug [&:lang(bn)]:text-[15.5px]">
                <li className="flex items-center gap-2">
                  <UserRound aria-hidden className="size-4 shrink-0 text-ink-muted" />
                  {fill(c.owner, { owner: pick(k.owner) })}
                </li>
                <li className={`tabular flex items-center gap-2 ${done ? '' : 'font-semibold'}`}>
                  <CalendarClock aria-hidden className="size-4 shrink-0 text-ink-muted" />
                  {fill(done ? c.closed : c.due, { date: dateLabel(k.deadline, lang, { year: false }) })}
                </li>
              </ul>
              {k.ivrScenario || k.anonymous || k.fresh ? (
                <div className="flex flex-wrap gap-1.5">
                  {k.fresh ? <Badge tone="ok">{c.fresh}</Badge> : null}
                  {k.ivrScenario ? (
                    <Badge tone="info" icon={<PhoneCall />}>
                      {c.fromHotline}
                    </Badge>
                  ) : null}
                  {k.anonymous ? (
                    <Badge tone="neutral" icon={<EyeOff />}>
                      {c.anon}
                    </Badge>
                  ) : null}
                </div>
              ) : null}
            </li>
          )
        })}
      </ul>
    </section>
  )
}
