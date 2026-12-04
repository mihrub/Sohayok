'use client'

import { BadgeCheck, FileSignature, HandCoins, MapPin, Repeat } from 'lucide-react'
import { ServiceCards } from '@/components/features/landing/ServiceCards'
import { getAreas } from '@/data'
import { useLang } from '@/i18n/LanguageProvider'
import { Band, Headline, MUTED, PageHero, Pill, StickyNote, TextLink, gutter } from './ui'

const AREAS = getAreas()
const INCLUDE_ICONS = [BadgeCheck, FileSignature, Repeat, HandCoins]

export function ServicesPage() {
  const { t, pick } = useLang()
  const s = t.marketing.services
  const zero = s.included[3]

  return (
    <>
      <PageHero
        id="services-page-title"
        title={s.title}
        sub={s.sub}
        actions={
          <>
            <Pill href="/app/book">{s.ctaBook}</Pill>
            <TextLink href="/pricing">{s.ctaPricing}</TextLink>
          </>
        }
        aside={
          <StickyNote title={zero.title} className="w-[260px]">
            <p>{zero.body}</p>
          </StickyNote>
        }
      />

      <ServiceCards />

      <Band tone="peach" aria-labelledby="included-title">
        <div className={gutter}>
          <Headline id="included-title" text={s.includedTitle} tone="peach" size="statement" className="max-w-[14ch]" />
          <div className="mt-14 grid gap-x-10 gap-y-10 sm:grid-cols-2 lg:mt-20 lg:grid-cols-4">
            {s.included.map((item, i) => {
              const Icon = INCLUDE_ICONS[i] ?? BadgeCheck
              return (
                <article key={item.title} className="grid content-start gap-3 border-t border-teal-deep/35 pt-5">
                  <Icon aria-hidden className="size-7" strokeWidth={1.5} />
                  <h3 className="text-[1.3rem] leading-tight font-bold tracking-[-0.02em]">{item.title}</h3>
                  <p className="text-[15.5px] leading-[1.55] text-teal-deep/85 [&:lang(bn)]:text-[16.5px]">{item.body}</p>
                </article>
              )
            })}
          </div>
        </div>
      </Band>

      <Band tone="light" aria-labelledby="areas-title">
        <div className={`${gutter} grid gap-x-[13%] gap-y-12 lg:grid-cols-[0.95fr_1.05fr]`}>
          <div className="grid content-start gap-6">
            <Headline id="areas-title" text={s.areasTitle} tone="light" size="small" className="max-w-[14ch]" />
            <p className={`max-w-[30rem] text-[17px] leading-[1.55] ${MUTED.light}`}>{s.areasLede}</p>
          </div>
          <ul className="grid border-t border-ink/15 sm:grid-cols-2">
            {AREAS.map((area) => (
              <li
                key={area.id}
                className="flex items-center gap-3 border-b border-ink/15 py-5 text-[clamp(1.35rem,2vw,1.75rem)] leading-tight font-bold tracking-[-0.02em] sm:odd:pr-6 sm:even:border-l sm:even:pl-6"
              >
                <MapPin aria-hidden className="size-5 shrink-0 text-rust" strokeWidth={2} />
                {pick(area.name)}
              </li>
            ))}
          </ul>
        </div>
      </Band>
    </>
  )
}
