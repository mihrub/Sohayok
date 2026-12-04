'use client'

import { EyeOff, HandCoins, PhoneCall, ShieldCheck } from 'lucide-react'
import { ImpactStrip } from '@/components/features/landing/ImpactStrip'
import { useLang } from '@/i18n/LanguageProvider'
import { Band, Headline, MUTED, PageHero, Pill, Rows, Source, StickyNote, TextLink, gutter } from './ui'

const PRINCIPLE_ICONS = [ShieldCheck, EyeOff, PhoneCall, HandCoins]

export function AboutPage() {
  const { t } = useLang()
  const a = t.marketing.about
  const lead = a.stats[0]

  return (
    <>
      <PageHero
        id="about-title"
        title={a.title}
        sub={a.sub}
        actions={
          <>
            <Pill href="/app/book">{a.ctaBook}</Pill>
            <TextLink href="/partner/join">{a.ctaJoin}</TextLink>
          </>
        }
        aside={
          <StickyNote label={lead.source} title={lead.value} className="w-[250px]">
            <p>{lead.label}</p>
          </StickyNote>
        }
      />

      <Band tone="paper" aria-labelledby="problem-title">
        <div className={`${gutter} grid gap-x-[13%] gap-y-12 lg:grid-cols-[0.95fr_1.05fr]`}>
          <div className="grid content-start gap-6">
            <Headline id="problem-title" text={a.problemTitle} tone="paper" className="max-w-[11ch]" />
            <p className={`max-w-[34rem] text-[clamp(17px,1.4vw,20px)] leading-[1.55] ${MUTED.paper}`}>{a.problemLede}</p>
          </div>
          <dl className="border-t border-ink/20 lg:mt-[68px]">
            {a.stats.map((st) => (
              <div key={st.source} className="grid grid-cols-[minmax(7rem,auto)_minmax(0,1fr)] items-baseline gap-x-8 border-b border-ink/20 py-6">
                <dd className="tabular text-[clamp(2.6rem,4.4vw,4rem)] leading-none font-bold tracking-[-0.04em] text-rust-deep">{st.value}</dd>
                <dt className="grid gap-1">
                  <span className="text-[17px] leading-snug font-bold [&:lang(bn)]:text-[18px]">{st.label}</span>
                  <Source tone="paper">{st.source}</Source>
                </dt>
              </div>
            ))}
          </dl>
        </div>
      </Band>

      <Band tone="peach" aria-labelledby="promises-title">
        <div className={gutter}>
          <Headline id="promises-title" text={a.promisesTitle} tone="peach" size="statement" />
          <div className="mt-14 grid gap-x-10 gap-y-10 md:grid-cols-3 lg:mt-20">
            {a.promises.map((p) => (
              <article key={p.who} className="grid content-start gap-3 border-t border-teal-deep/35 pt-5">
                <h3 className="text-[clamp(1.35rem,1.8vw,1.65rem)] leading-tight font-bold tracking-[-0.02em]">{p.title}</h3>
                <p className="text-[16px] leading-[1.55] text-teal-deep/85 [&:lang(bn)]:text-[17px]">{p.body}</p>
                <p className="text-[14px] font-bold [&:lang(bn)]:text-[15px]">— {p.who}</p>
              </article>
            ))}
          </div>
        </div>
      </Band>

      <Band tone="light" aria-labelledby="principles-title">
        <div className={`${gutter} grid gap-x-[13%] gap-y-12 lg:grid-cols-[0.95fr_1.05fr]`}>
          <Headline id="principles-title" text={a.principlesTitle} tone="light" className="max-w-[12ch]" />
          <Rows
            tone="light"
            items={a.principles.map((pr, i) => ({ icon: PRINCIPLE_ICONS[i], title: pr.title, body: pr.body }))}
          />
        </div>
      </Band>

      <Band tone="teal" className="[&>section]:mt-0">
        <ImpactStrip tone="teal" />
      </Band>
    </>
  )
}
