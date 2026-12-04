'use client'

import { CircleCheck, Home, LifeBuoy, Phone, ShieldCheck } from 'lucide-react'
import { ActionDock, Col, ScreenHeading, SectionTitle, Segmented, dateLabel, screenRoot, smallText } from '@/components/features/booking/parts'
import { Tag, digits, fill } from '@/components/features/landing/parts'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { DEMO_BOOKING, getContract, getDemoWorkerId, getPlans } from '@/data'
import type { Localized } from '@/data'
import { useLang } from '@/i18n/LanguageProvider'
import type { Lang } from '@/i18n/types'

// SYNTHETIC DEMO DATA: the household's own account (masked phone, demo address).
const contract = getContract(getDemoWorkerId(), DEMO_BOOKING)
const PHONE = '018XX-XXX214'
const ADDRESS: Localized = { bn: `বাড়ি ২৪, রোড ৭, ${contract.household.area.bn}, ঢাকা`, en: `House 24, Road 7, ${contract.household.area.en}, Dhaka` }
const INITIALS = 'TA'
/** The quarter paid at contract time runs to the end of March. */
const SUB_UNTIL = '2027-03-31'
const PLAN = getPlans()[0]

/** Household account: verified details, language, subscription; help sits in the dock. */
export function AccountScreen() {
  const { t, lang, setLang, pick, fmt } = useLang()
  const a = t.account
  const v = a.verified

  const rows = [
    { icon: Phone, k: v.phone, value: digits(PHONE, lang), how: v.phoneHow },
    { icon: Home, k: v.address, value: pick(ADDRESS), how: null },
  ]

  return (
    <div className={`${screenRoot} gap-6`}>
      <ScreenHeading title={a.title} lede={a.lede} />

      <Col>
      <Card as="section" aria-labelledby="verified-title" className="grid gap-4">
        <div className="flex items-start gap-2.5">
          <ShieldCheck aria-hidden className="mt-0.5 size-6 shrink-0 text-ok-700" />
          <div className="grid gap-0.5">
            <h2 id="verified-title" className="text-[17px] leading-snug font-bold text-ok-700 [&:lang(bn)]:text-[18px]">
              {v.title}
            </h2>
            <p className={`${smallText} text-ink`}>{v.body}</p>
          </div>
        </div>

        <div className="flex items-center gap-3.5 border-t border-tin-200 pt-4">
          <span
            aria-hidden
            className="tabular inline-flex size-14 shrink-0 items-center justify-center rounded-full border-2 border-marigold bg-green-700 text-[19px] font-bold tracking-[0.02em] text-tin-50 shadow-[0_2px_0_color-mix(in_srgb,var(--color-ink)_22%,transparent)]"
          >
            {INITIALS}
          </span>
          <p className="min-w-0 text-[19px] leading-snug font-bold [&:lang(bn)]:text-[20px]">{pick(contract.household.name)}</p>
        </div>

        <dl className="-mb-1 grid border-t border-tin-200">
          {rows.map(({ icon: Icon, k, value, how }) => (
            <div key={k} className="flex items-start gap-3 border-b border-tin-200 py-3 last:border-b-0">
              <Icon aria-hidden className="mt-0.5 size-5 shrink-0 text-green-700" />
              <div className="grid min-w-0 flex-1 gap-0.5">
                <dt className={`${smallText} text-ink-muted`}>{k}</dt>
                <dd className="tabular text-[16px] leading-snug font-semibold [&:lang(bn)]:text-[17px]">{value}</dd>
              </div>
              <span className={`${smallText} inline-flex shrink-0 items-center gap-1 pt-0.5 font-semibold text-ok-700`}>
                <CircleCheck aria-hidden className="size-[18px]" />
                {how ?? v.ok}
              </span>
            </div>
          ))}
        </dl>
      </Card>

      </Col>

      <Col side>
      <Card as="section" aria-labelledby="sub-title" className="grid gap-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <SectionTitle id="sub-title">{a.subscription.title}</SectionTitle>
          <Tag>{t.landing.demoData}</Tag>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5">
          <p className="text-[16px] font-semibold [&:lang(bn)]:text-[17px]">{pick(PLAN.name)}</p>
          <span className="inline-flex min-h-7 items-center gap-1.5 rounded-full bg-ok px-2.5 text-[13px] font-bold text-tin-50 [&:lang(bn)]:text-[14px]">
            <CircleCheck aria-hidden className="size-4" strokeWidth={2.5} />
            {a.subscription.active}
          </span>
        </div>
        <p className="tabular text-[1.35rem] leading-snug font-bold text-green-700">{fill(a.subscription.until, { date: dateLabel(SUB_UNTIL, lang) })}</p>
        <p className={`${smallText} tabular text-ink-muted`}>
          {fill(a.subscription.price, { n: fmt.taka(PLAN.pricePerQuarter) })} · {a.subscription.commission}
        </p>
      </Card>

      <section aria-labelledby="lang-title" className="grid gap-2">
        <SectionTitle id="lang-title">{a.language.title}</SectionTitle>
        <p className={`${smallText} text-ink-muted`}>{a.language.body}</p>
        <Segmented<Lang>
          name="account-lang"
          legend={a.language.title}
          hideLegend
          value={lang}
          onChange={setLang}
          options={(['bn', 'en'] as const).map((l) => ({ value: l, label: t.common.toggle[l] }))}
        />
      </section>

      <p className={`${smallText} text-ink-muted`}>{a.help.body}</p>

      </Col>

      <ActionDock>
        <Button href="/support" size="lg" className="w-full">
          <LifeBuoy aria-hidden />
          {a.help.link}
        </Button>
      </ActionDock>
    </div>
  )
}
