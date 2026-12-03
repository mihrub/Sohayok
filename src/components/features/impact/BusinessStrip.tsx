'use client'

import type { ReactNode } from 'react'
import { Tag, fill } from '@/components/features/landing/parts'
import { Stat } from '@/components/ui/Stat'
import type { BusinessMetrics, MetricSeries } from '@/data'
import { useLang } from '@/i18n/LanguageProvider'

/** Subscriptions, revenue and the welfare fund with their history, and the number that matters most: 0% commission. */
export function BusinessStrip({ business }: { business: BusinessMetrics }) {
  const { t, fmt } = useLang()
  const b = t.impact.business
  const week = (s: MetricSeries, f: (n: number) => string) => fill(t.impact.week, { n: f(s.value - s.history[s.history.length - 2]) })

  return (
    <section aria-labelledby="business-title" className="grid gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="business-title" className="text-[1.3rem] leading-snug font-bold [&:lang(bn)]:text-[1.4rem]">
          {b.title}
        </h2>
        <Tag>{t.landing.demoData}</Tag>
      </div>
      <div className="grid gap-px overflow-hidden rounded-2xl border border-tin-300 bg-tin-300 shadow-card sm:grid-cols-2 lg:grid-cols-4">
        <Cell>
          <Stat label={b.subs} value={fmt.num(business.subscriptions.value)} delta={week(business.subscriptions, fmt.num)} history={business.subscriptions.history} />
        </Cell>
        <Cell>
          <Stat label={b.revenue} value={fmt.taka(business.quarterRevenue.value)} delta={week(business.quarterRevenue, fmt.taka)} history={business.quarterRevenue.history} />
        </Cell>
        <Cell>
          <Stat label={b.fund} value={fmt.taka(business.welfareFund.value)} delta={week(business.welfareFund, fmt.taka)} history={business.welfareFund.history} />
        </Cell>
        <div className="grid content-between gap-3 bg-marigold p-4 text-ink sm:p-5">
          <p className="text-sm leading-snug font-semibold [&:lang(bn)]:text-[15px]">{b.commission}</p>
          <p className="tabular text-[3.2rem] leading-none font-bold tracking-[-0.02em]">{fmt.pct(business.commissionPct.value)}</p>
          <p className="text-[15px] leading-snug font-bold [&:lang(bn)]:text-[16px]">{b.commissionNote}</p>
        </div>
      </div>
    </section>
  )
}

function Cell({ children }: { children: ReactNode }) {
  return <div className="bg-tin-50 p-4 sm:p-5">{children}</div>
}
