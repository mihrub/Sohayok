'use client'

import type { ReactNode } from 'react'
import { fill } from '@/components/features/landing/parts'
import type { AdminOverview } from '@/types/domain'
import { useLang } from '@/i18n/LanguageProvider'
import { Panel } from './parts'

type Revenue = AdminOverview['revenue']
const KINDS = ['insurance', 'kits', 'loans', 'education'] as const

/** This quarter's subscriptions, where the revenue goes, and what the welfare fund has paid for: plain horizontal bars. */
export function MoneyPanel({ revenue, icon }: { revenue: Revenue; icon: ReactNode }) {
  const { t, fmt } = useLang()
  const m = t.admin.overview.money
  const ops = revenue.quarterRevenue - revenue.welfareFund
  const used = KINDS.reduce((sum, k) => sum + revenue.welfareUsed[k], 0)
  const share = (n: number, of: number) => `${((n / of) * 100).toFixed(2)}%`

  return (
    <Panel id="money-title" title={m.title} icon={icon}>
      <div className="grid gap-5 px-4 py-4 md:px-5">
        <p className="-mt-1 text-[14px] leading-snug text-ink-muted [&:lang(bn)]:text-[15px]">{m.lede}</p>
        <dl className="grid grid-cols-3 gap-3">
          {[
            { label: m.subs, value: fmt.num(revenue.subscriptions) },
            { label: m.revenue, value: fmt.taka(revenue.quarterRevenue) },
            { label: m.fund, value: fmt.taka(revenue.welfareFund) },
          ].map((x) => (
            <div key={x.label} className="grid content-start gap-0.5">
              <dt className="text-[13px] leading-snug font-medium text-ink-muted [&:lang(bn)]:text-[14px]">{x.label}</dt>
              <dd className="tabular text-[1.2rem] leading-tight font-bold">{x.value}</dd>
            </div>
          ))}
        </dl>

        <div className="grid gap-2">
          <h3 className="text-[14px] font-semibold [&:lang(bn)]:text-[15px]">{m.split}</h3>
          <div aria-hidden className="flex h-3 overflow-hidden rounded-full bg-tin-200">
            <span className="h-full bg-green-700" style={{ width: share(ops, revenue.quarterRevenue) }} />
            <span className="h-full border-l-2 border-tin-50 bg-marigold" style={{ width: share(revenue.welfareFund, revenue.quarterRevenue) }} />
          </div>
          <ul className="grid gap-1 text-[14px] leading-snug [&:lang(bn)]:text-[15px]">
            <Legend swatch="bg-green-700" label={m.ops} value={fmt.taka(ops)} pct={fmt.pct(ops / revenue.quarterRevenue)} />
            <Legend swatch="bg-marigold" label={m.fund} value={fmt.taka(revenue.welfareFund)} pct={fmt.pct(revenue.welfareFund / revenue.quarterRevenue)} />
          </ul>
        </div>

        <div className="grid gap-2.5 border-t border-tin-300 pt-4">
          <div className="flex flex-wrap items-baseline justify-between gap-x-3">
            <h3 className="text-[14px] font-semibold [&:lang(bn)]:text-[15px]">{m.used}</h3>
            <p className="tabular text-[13px] text-ink-muted [&:lang(bn)]:text-[14px]">
              {fill(m.usedOf, { used: fmt.taka(used), total: fmt.taka(revenue.welfareFund) })}
            </p>
          </div>
          <ul className="grid gap-2.5">
            {KINDS.map((k) => (
              <li key={k} className="grid gap-1">
                <div className="flex items-baseline justify-between gap-3 text-[14px] leading-snug [&:lang(bn)]:text-[15px]">
                  <span>{m.kinds[k]}</span>
                  <span className="tabular font-semibold">{fmt.taka(revenue.welfareUsed[k])}</span>
                </div>
                <div aria-hidden className="h-2 overflow-hidden rounded-full bg-tin-200">
                  <div className="h-full rounded-full bg-marigold-600" style={{ width: share(revenue.welfareUsed[k], revenue.welfareFund) }} />
                </div>
              </li>
            ))}
          </ul>
          <p className="tabular text-[13.5px] font-semibold text-ok-700 [&:lang(bn)]:text-[14.5px]">
            {fill(m.left, { n: fmt.taka(revenue.welfareFund - used) })}
          </p>
        </div>
      </div>
    </Panel>
  )
}

function Legend({ swatch, label, value, pct }: { swatch: string; label: string; value: string; pct: string }) {
  return (
    <li className="flex items-center gap-2">
      <span aria-hidden className={`size-2.5 shrink-0 rounded-sm ${swatch}`} />
      <span className="min-w-0 flex-1">{label}</span>
      <span className="tabular font-semibold">{value}</span>
      <span className="tabular w-11 text-right text-ink-muted">{pct}</span>
    </li>
  )
}
