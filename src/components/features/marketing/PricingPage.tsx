'use client'

import { Check, Sparkles } from 'lucide-react'
import { ModelExplainer } from '@/components/features/impact/ModelExplainer'
import { Calculator } from '@/components/features/landing/Calculator'
import { Badge } from '@/components/ui/Badge'
import { getPlans } from '@/data'
import { useLang } from '@/i18n/LanguageProvider'
import { Band, Headline, PageHero, Pill, StickyNote, TextLink, gutter } from './ui'

const PLAN = getPlans()[0]

export function PricingPage() {
  const { t, pick, fmt } = useLang()
  const p = t.marketing.pricing

  return (
    <>
      <PageHero
        id="pricing-page-title"
        title={p.title}
        sub={p.sub}
        actions={
          <>
            <Pill href="/app/book">{p.ctaBook}</Pill>
            <TextLink href="/partner/join">{p.ctaJoin}</TextLink>
          </>
        }
        aside={
          <StickyNote label={p.quarterlyLabel} title={fmt.taka(PLAN.pricePerQuarter)} className="w-[268px]">
            <dl className="grid gap-1.5">
              <div className="flex justify-between gap-3 border-b border-teal-deep/25 pb-1.5">
                <dt>{p.monthlyLabel}</dt>
                <dd className="tabular font-bold">{fmt.taka(PLAN.perMonthEquivalent)}</dd>
              </div>
              <div className="flex justify-between gap-3 border-b border-teal-deep/25 pb-1.5">
                <dt>{p.commissionLabel}</dt>
                <dd className="tabular font-bold">{fmt.pct(PLAN.commissionPct)}</dd>
              </div>
              <p className="pt-1 text-[12.5px] font-semibold [&:lang(bn)]:text-[13.5px]">{t.landing.assumption}</p>
            </dl>
          </StickyNote>
        }
      />

      <Calculator />

      <Band tone="light" aria-labelledby="plan-details-title">
        <div className={`${gutter} grid gap-16`}>
          <ModelExplainer plan={PLAN} />

          <div className="grid gap-x-[8%] gap-y-12 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
            <div className="grid content-start">
              <Headline id="plan-details-title" text={p.featuresTitle} tone="light" size="small" />
              <ul className="mt-8 border-t border-ink/15">
                {PLAN.features.map((feat) => (
                  <li key={feat.en} className="flex items-start gap-3 border-b border-ink/15 py-3.5 text-[16px] leading-[1.5] [&:lang(bn)]:text-[17px]">
                    <Check aria-hidden className="mt-0.5 size-5 shrink-0 text-green-700" strokeWidth={2.4} />
                    <span>{pick(feat)}</span>
                  </li>
                ))}
              </ul>

              <h3 className="mt-12 text-[1.3rem] font-bold tracking-[-0.02em]">{p.addOnsTitle}</h3>
              <p className="mt-1 text-[15px] text-ink-muted">{p.addOnsLede}</p>
              <ul className="mt-5 border-t border-ink/15">
                {PLAN.addOns.map((addon) => (
                  <li key={addon.id} className="flex flex-wrap items-center justify-between gap-2 border-b border-ink/15 py-3.5">
                    <span className="text-[16px] font-semibold">{pick(addon.name)}</span>
                    <span className="flex items-center gap-2">
                      {addon.price > 0 ? (
                        <span className="tabular text-[15px] font-bold text-green-700">
                          {fmt.taka(addon.price)} {addon.perMonth ? p.perMonthUnit : ''}
                        </span>
                      ) : null}
                      {addon.comingNext ? (
                        <Badge tone="info" icon={<Sparkles />}>
                          {p.comingNext}
                        </Badge>
                      ) : null}
                    </span>
                  </li>
                ))}
              </ul>
            </div>

            <aside className="surface-dark flex flex-col justify-between gap-10 self-start rounded-[22px] bg-teal p-7 text-paper shadow-raised sm:p-9">
              <div className="grid gap-4">
                <h2 className="text-[1.5rem] leading-tight font-bold tracking-[-0.02em]">{p.freeForWorkersTitle}</h2>
                <p className="tabular text-[clamp(3.5rem,6vw,5rem)] leading-none font-bold tracking-[-0.04em] text-lime">{p.freeForWorkersAmount}</p>
                <p className="text-[16px] leading-[1.55] text-mist">{p.freeForWorkersBody}</p>
              </div>
              <div className="grid gap-3">
                <Pill href="/partner/join" className="w-full">
                  {p.ctaJoin}
                </Pill>
              </div>
            </aside>
          </div>
        </div>
      </Band>
    </>
  )
}
