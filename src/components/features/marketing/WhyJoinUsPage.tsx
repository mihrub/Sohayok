'use client'

import { Award, Check, HandCoins, HeartHandshake, ShieldCheck } from 'lucide-react'
import { Tag } from '@/components/features/landing/parts'
import { Badge } from '@/components/ui/Badge'
import { getBenefits, getDemoWorkerId, getScore } from '@/data'
import { useLang } from '@/i18n/LanguageProvider'
import { Band, Headline, MUTED, PageHero, Pill, Rows, StickyNote, TextLink, gutter } from './ui'

const BENEFITS = getBenefits()
const SCORE = getScore(getDemoWorkerId())
const PILLAR_ICONS = [HandCoins, Award, ShieldCheck, HeartHandshake]

export function WhyJoinUsPage() {
  const { t, pick, fmt } = useLang()
  const w = t.marketing.whyJoinUs
  const lead = w.pillars[0]

  return (
    <>
      <PageHero
        id="why-join-title"
        title={w.title}
        sub={w.sub}
        actions={
          <>
            <Pill href="/partner/join">{w.ctaJoin}</Pill>
            <TextLink href="/login?role=household">{w.ctaBook}</TextLink>
          </>
        }
        aside={
          <StickyNote title={lead.title} className="w-[270px]">
            <p>{lead.body}</p>
          </StickyNote>
        }
      />

      <Band tone="paper" aria-labelledby="pillars-title">
        <div className={`${gutter} grid gap-x-[13%] gap-y-12 lg:grid-cols-[0.95fr_1.05fr]`}>
          <Headline id="pillars-title" text={w.pillarsTitle} tone="paper" className="max-w-[13ch]" />
          <Rows tone="paper" items={w.pillars.map((pl, i) => ({ icon: PILLAR_ICONS[i], title: pl.title, body: pl.body }))} />
        </div>
      </Band>

      <Band tone="peach" aria-labelledby="tiers-title">
        <div className={gutter}>
          <div className="grid items-end gap-x-[10%] gap-y-6 lg:grid-cols-[1fr_0.8fr]">
            <Headline id="tiers-title" text={w.tiersTitle} tone="peach" size="statement" className="max-w-[13ch]" />
            <div className="grid max-w-[445px] justify-items-start gap-4">
              <p className="text-[17px] leading-[1.55]">{w.tiersLede}</p>
              <span className="inline-flex min-h-6 items-center rounded-full border border-teal-deep/35 px-2.5 text-[13px] font-semibold">{t.impact.target}</span>
            </div>
          </div>
          <ol className="mt-14 grid gap-x-10 gap-y-10 md:grid-cols-3 lg:mt-20">
            {SCORE.tiers.map((tier) => (
              <li key={tier.tier} className="grid content-between gap-8 border-t border-teal-deep/35 pt-5">
                <div className="grid justify-items-start gap-3">
                  <Badge tone={tier.tier === 3 ? 'gold' : tier.tier === 2 ? 'silver' : 'bronze'}>
                    {fmt.num(tier.tier)} · {pick(tier.name)}
                  </Badge>
                  <p className="text-[16px] leading-[1.55] text-teal-deep/85 [&:lang(bn)]:text-[17px]">{pick(tier.rule)}</p>
                </div>
                <div>
                  <p className="text-[13px] font-bold [&:lang(bn)]:text-[14px]">{w.tiersRangeLabel}</p>
                  <p className="tabular mt-1 text-[clamp(1.6rem,2.4vw,2.2rem)] leading-none font-bold tracking-[-0.03em]">
                    {fmt.taka(tier.projectedPay.low)}–{fmt.taka(tier.projectedPay.high)}
                  </p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </Band>

      <Band tone="light" aria-labelledby="welfare-title">
        <div className={gutter}>
          <div className="grid items-end gap-x-[13%] gap-y-6 lg:grid-cols-[0.95fr_1.05fr]">
            <Headline id="welfare-title" text={w.welfareTitle} tone="light" className="max-w-[12ch]" />
            <div className="grid justify-items-start gap-4">
              <p className={`max-w-[34rem] text-[clamp(17px,1.4vw,20px)] leading-[1.55] ${MUTED.light}`}>{w.welfareLede}</p>
              <Tag>{t.landing.demoData}</Tag>
            </div>
          </div>
          <div className="mt-14 grid gap-x-10 gap-y-12 md:grid-cols-2 lg:mt-20 lg:grid-cols-3">
            {BENEFITS.map((b) => (
              <article key={b.id} className="grid content-start gap-3 border-t border-ink/15 pt-5">
                <h3 className="text-[1.3rem] leading-tight font-bold tracking-[-0.02em]">{pick(b.title)}</h3>
                <p className={`text-[15.5px] leading-[1.55] [&:lang(bn)]:text-[16.5px] ${MUTED.light}`}>{pick(b.summary)}</p>
                <ul className="mt-1 grid gap-2">
                  {b.points.map((pt) => (
                    <li key={pt.en} className="flex items-start gap-2.5 text-[15px] leading-snug [&:lang(bn)]:text-[16px]">
                      <Check aria-hidden className="mt-0.5 size-4 shrink-0 text-green-700" strokeWidth={2.6} />
                      <span>{pick(pt)}</span>
                    </li>
                  ))}
                </ul>
              </article>
            ))}
          </div>
        </div>
      </Band>

      <Band tone="teal" aria-labelledby="why-household-title">
        <div className={`${gutter} grid gap-x-[13%] gap-y-12 lg:grid-cols-[0.95fr_1.05fr]`}>
          <div className="grid content-start justify-items-start gap-10">
            <Headline id="why-household-title" text={w.householdTitle} tone="teal" className="max-w-[12ch]" />
            <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
              <Pill href="/partner/join">{w.ctaJoin}</Pill>
              <TextLink href="/app/book">{w.ctaBook}</TextLink>
            </div>
          </div>
          <Rows tone="teal" items={w.householdPoints.map((pt) => ({ icon: ShieldCheck, title: pt.title, body: pt.body }))} />
        </div>
      </Band>
    </>
  )
}
