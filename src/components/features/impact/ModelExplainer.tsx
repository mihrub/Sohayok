'use client'

import { HandCoins, HeartHandshake, ShieldCheck } from 'lucide-react'
import { Tag, fill } from '@/components/features/landing/parts'
import type { Plan } from '@/data'
import { useLang } from '@/i18n/LanguageProvider'

/** ৳1,800 a quarter, split into the welfare fund and running costs; the wage itself goes past us untouched. */
export function ModelExplainer({ plan }: { plan: Plan }) {
  const { t, fmt } = useLang()
  const m = t.impact.model
  const price = plan.pricePerQuarter
  const fund = plan.welfareFundPerQuarter
  const ops = price - fund
  const parts = [
    { key: 'fund', amount: fund, title: m.fund, body: m.fundBody, swatch: 'bg-marigold', icon: HeartHandshake, iconTone: 'bg-marigold text-ink' },
    { key: 'ops', amount: ops, title: m.ops, body: m.opsBody, swatch: 'bg-green-700', icon: ShieldCheck, iconTone: 'bg-green-700 text-tin-50' },
  ]

  return (
    <section aria-labelledby="model-title" className="grid scroll-mt-6 gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="model-title" className="text-[1.3rem] leading-snug font-bold [&:lang(bn)]:text-[1.4rem]">
          {m.title}
        </h2>
        <Tag>{t.landing.assumption}</Tag>
      </div>

      <div className="grid overflow-hidden rounded-2xl border border-tin-300 bg-tin-50 shadow-card md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
        <div className="surface-dark grid content-center gap-3 bg-green-900 p-5 md:p-7">
          <p className="text-[16px] leading-relaxed text-tin/90 [&:lang(bn)]:text-[17px]">{m.lede}</p>
          <p className="flex flex-wrap items-baseline gap-x-2">
            <span className="tabular text-[2.8rem] leading-none font-bold text-marigold">{fmt.taka(price)}</span>
            <span className="text-[16px] font-semibold text-tin/90 [&:lang(bn)]:text-[17px]">{t.landing.calculator.sub.perQuarter}</span>
          </p>
          <p className="tabular text-[15px] text-tin/85 [&:lang(bn)]:text-[16px]">{fill(m.perMonth, { n: fmt.taka(plan.perMonthEquivalent) })}</p>
        </div>

        <div className="grid content-start gap-4 p-5 md:p-7">
          <h3 className="text-[15px] font-bold [&:lang(bn)]:text-[16px]">{m.split}</h3>
          <div aria-hidden className="flex h-4 overflow-hidden rounded-full bg-tin-200">
            {parts.map((p) => (
              <span key={p.key} className={`h-full ${p.swatch} not-first:border-l-2 not-first:border-tin-50`} style={{ width: `${(p.amount / price) * 100}%` }} />
            ))}
          </div>
          <ul className="grid gap-4 sm:grid-cols-2">
            {parts.map((p) => (
              <li key={p.key} className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-3 gap-y-0.5">
                <span aria-hidden className={`row-span-3 inline-flex size-9 items-center justify-center rounded-full ${p.iconTone}`}>
                  <p.icon className="size-[18px]" />
                </span>
                <p className="tabular text-[1.35rem] leading-tight font-bold">
                  {fmt.taka(p.amount)} <span className="text-[14px] font-semibold text-ink-muted">· {fmt.pct(p.amount / price)}</span>
                </p>
                <p className="text-[15px] leading-snug font-semibold [&:lang(bn)]:text-[16px]">{p.title}</p>
                <p className="text-[14px] leading-snug text-ink-muted [&:lang(bn)]:text-[15px]">{p.body}</p>
              </li>
            ))}
          </ul>
          <div className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-3 rounded-xl border border-ok/30 bg-ok/8 p-3.5">
            <span aria-hidden className="inline-flex size-9 items-center justify-center rounded-full bg-ok text-tin-50">
              <HandCoins className="size-[18px]" />
            </span>
            <div className="grid gap-0.5">
              <p className="text-[15px] leading-snug font-bold [&:lang(bn)]:text-[16px]">{m.wage}</p>
              <p className="text-[14px] leading-snug text-ink [&:lang(bn)]:text-[15px]">{m.wageBody}</p>
            </div>
            <span className="tabular text-[1.6rem] leading-none font-bold text-ok-700">{fmt.pct(plan.commissionPct)}</span>
          </div>
        </div>
      </div>
    </section>
  )
}
