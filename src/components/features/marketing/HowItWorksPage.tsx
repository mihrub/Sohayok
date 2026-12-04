'use client'

import { Hotline } from '@/components/features/landing/Hotline'
import { HowItWorks } from '@/components/features/landing/HowItWorks'
import { useLang } from '@/i18n/LanguageProvider'
import { Band, Headline, MUTED, PageHero, Pill, StickyNote, TextLink, gutter } from './ui'

export function HowItWorksPage() {
  const { t, fmt } = useLang()
  const h = t.marketing.howItWorks
  const journeys = [
    { key: 'household', j: h.household, actions: <Pill href="/app/book">{h.household.cta}</Pill> },
    {
      key: 'worker',
      j: h.worker,
      actions: (
        <>
          <Pill href="/partner/join" variant="ink">
            {h.worker.cta}
          </Pill>
          <TextLink href="/partner/hotline">{h.worker.hotlineCta}</TextLink>
        </>
      ),
    },
  ]

  return (
    <>
      <PageHero
        id="how-page-title"
        title={h.title}
        sub={h.sub}
        actions={
          <>
            <Pill href="/app/book">{h.ctaBook}</Pill>
            <TextLink href="/partner/join">{h.ctaJoin}</TextLink>
          </>
        }
        aside={
          <StickyNote label={t.landing.nav.hotlineLabel} title={t.landing.nav.hotline} className="w-[260px]">
            <p>{t.landing.hotline.lede}</p>
          </StickyNote>
        }
      />

      <Band tone="paper" aria-labelledby="journeys-title">
        <div className={gutter}>
          <Headline id="journeys-title" text={h.journeysTitle} tone="paper" className="max-w-[16ch]" />
          <div className="mt-14 grid gap-y-16 lg:mt-20 lg:grid-cols-2">
            {journeys.map(({ key, j, actions }, col) => (
              <article key={key} className={`flex flex-col ${col ? 'lg:border-l lg:border-ink/20 lg:pl-[8%]' : 'lg:pr-[8%]'}`}>
                <h3 className="text-[clamp(1.75rem,2.6vw,2.5rem)] leading-tight font-bold tracking-[-0.03em]">{j.title}</h3>
                <p className={`mt-3 max-w-[40ch] text-[17px] leading-[1.55] ${MUTED.paper}`}>{j.lede}</p>
                <ol className="mt-8 border-t border-ink/20">
                  {j.steps.map((step, i) => (
                    <li key={step} className="grid grid-cols-[2.5rem_minmax(0,1fr)] gap-x-3 border-b border-ink/20 py-4 text-[16px] leading-[1.5] [&:lang(bn)]:text-[17px]">
                      <span className="tabular text-[1.35rem] leading-tight font-bold text-rust-deep">{fmt.num(i + 1)}</span>
                      <span>{step}</span>
                    </li>
                  ))}
                </ol>
                <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3">{actions}</div>
              </article>
            ))}
          </div>
        </div>
      </Band>

      <HowItWorks />
      <Hotline />
    </>
  )
}
