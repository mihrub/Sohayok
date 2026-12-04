'use client'

import Image from 'next/image'
import { Fragment, useState } from 'react'
import { BadgeCheck } from 'lucide-react'
import { DEMO_BOOKING, getContract, getDemoWorkerId, getFairWage } from '@/data'
import { useLang } from '@/i18n/LanguageProvider'
import { Headline, Pill, Source, StickyNote, TextLink, delay, gutter } from '@/components/features/marketing/ui'
import { Painted, digits, fill, possessive } from './parts'

const CONTRACT = getContract(getDemoWorkerId(), DEMO_BOOKING)
const WORKER = CONTRACT.worker
const FAIR = getFairWage(DEMO_BOOKING)

type Term = 'verified' | 'fair' | 'commission'

export function Hero() {
  const { t } = useLang()
  const h = t.landing.hero

  return (
    <section aria-labelledby="hero-title" className="surface-dark relative overflow-hidden bg-teal text-paper">
      <div
        className={`${gutter} grid items-center gap-x-[2vw] gap-y-6 pt-12 pb-16 md:pt-16 lg:min-h-[calc(100svh-91px)] lg:grid-cols-[minmax(0,0.82fr)_minmax(0,1.18fr)] lg:pt-2 lg:pb-24`}
      >
        <div className="relative z-10 grid content-start lg:pb-10">
          <Headline
            as="h1"
            id="hero-title"
            text={h.title}
            tone="teal"
            size="hero"
            className="rise max-w-[13ch] [&:lang(bn)]:max-w-[15ch]"
            style={delay(0)}
          />
          <p className="rise mt-7 max-w-[30rem] text-[clamp(17px,1.33vw,20px)] leading-[1.53] text-paper/95" style={delay(90)}>
            {h.sub}
          </p>
          <div className="rise mt-9 flex flex-wrap items-center gap-x-7 gap-y-3" style={delay(170)}>
            <Pill href="/login?role=household">{h.needHelp}</Pill>
            <TextLink href="/partner/join">{h.wantWork}</TextLink>
          </div>
          <p className="rise mt-7 max-w-[34rem] text-[13px] leading-relaxed text-mist [&:lang(bn)]:text-[14px]" style={delay(240)}>
            <Painted text={h.fact} className="font-bold text-paper" /> <Source tone="teal">{h.source}</Source>
          </p>
        </div>

        <HeroDevice />
      </div>

      {/* Sits above the floating Demo pill, which owns the screen's bottom-left corner */}
      <p
        aria-hidden
        className="absolute bottom-[104px] left-[max(3rem,calc(50vw-720px+3rem))] hidden items-center gap-[15px] text-[11px] tracking-[0.12em] text-mist uppercase before:block before:h-px before:w-[45px] before:bg-current lg:flex [&:lang(bn)]:text-[13px] [&:lang(bn)]:tracking-normal"
      >
        {h.scroll}
      </p>

    </section>
  )
}

/**
 * The real product on a tablet, tilted like it was set down on a table:
 * the household's first match. Highlighted words in the profile are buttons;
 * pressing one swaps the definition on the lime note.
 */
function HeroDevice() {
  const { t, lang, pick, fmt } = useLang()
  const d = t.landing.hero.device
  const n = t.landing.hero.note
  const [term, setTerm] = useState<Term>('commission')
  const [bump, setBump] = useState(0)

  const name = pick(WORKER.name)
  const first = name.split(' ')[0]
  const noteBody: Record<Term, string> = {
    verified: n.verified.body,
    fair: fill(n.fair.body, { low: fmt.taka(FAIR.salary.low), high: fmt.taka(FAIR.salary.high), floor: fmt.taka(FAIR.floor) }),
    commission: n.commission.body,
  }

  const choose = (next: Term) => {
    setTerm(next)
    setBump((b) => b + 1)
  }

  // The sentence template carries {verified} {fair} {commission} slots that become tappable terms
  const sentence = fill(d.sentence, { name: first, owner: possessive(first, lang) })
  const parts = sentence.split(/\{(verified|fair|commission)\}/)

  return (
    <div className="rise-device relative w-full" style={delay(120)}>
      <figure className="relative mx-auto w-full max-w-[760px] rotate-[2.5deg] pt-6 pb-36 sm:pt-10 sm:pb-28 lg:max-w-none">
        <span
          aria-hidden
          className="pointer-events-none absolute top-[15%] left-[26%] h-[70%] w-[55%] rounded-full bg-teal-raised opacity-60 blur-[70px]"
        />
        <div className="relative rounded-[18px] border-[7px] border-[#0a2a29] bg-[#183431] p-2 shadow-device sm:rounded-[24px] sm:border-[10px] sm:p-[13px]">
          <span aria-hidden className="absolute top-[3px] left-1/2 size-[5px] rounded-full bg-[#42615b]" />
          <div className="overflow-hidden rounded-[5px] bg-paper-light text-ink">
            <div className="flex h-[30px] items-center justify-between gap-3 px-3 text-[10px] font-bold tracking-[0.08em] text-[#476358] uppercase sm:h-[34px] sm:px-7 [&:lang(bn)]:text-[11.5px] [&:lang(bn)]:tracking-normal">
              <span className="truncate">{d.app}</span>
              <span className="flex shrink-0 items-center gap-[7px] text-[11px] font-semibold tracking-normal normal-case">
                {d.step}
                <i aria-hidden className="block h-1 w-[54px] overflow-hidden rounded-[5px] bg-[#d7dcc0] max-sm:hidden">
                  <i className="block h-full w-1/3 bg-[#54766b]" />
                </i>
              </span>
            </div>

            <div className="grid grid-cols-[minmax(0,0.78fr)_minmax(0,1.22fr)]">
              <div className="relative min-h-[190px] sm:min-h-[300px]">
                <Image
                  src="/images/trust/helper-portrait.jpg"
                  alt={d.photoAlt}
                  fill
                  unoptimized
                  priority
                  sizes="(max-width: 1023px) 35vw, 260px"
                  className="object-cover object-[50%_22%]"
                />
              </div>

              <div className="grid content-start gap-3 px-4 pt-4 pb-5 sm:gap-4 sm:px-8 sm:pt-6 sm:pb-8">
                <div className="flex items-baseline justify-between gap-3 border-b border-ink/15 pb-2.5">
                  <span className="text-[10px] font-extrabold tracking-[0.13em] text-green-700 uppercase [&:lang(bn)]:text-[11.5px] [&:lang(bn)]:tracking-normal">
                    <BadgeCheck aria-hidden className="mr-1 inline size-3.5 -translate-y-px" strokeWidth={2.4} />
                    {fill(d.meta, { area: pick(WORKER.area), years: fmt.num(WORKER.yearsExperience) })}
                  </span>
                </div>
                <p className="font-serif text-[clamp(1.3rem,2vw,1.9rem)] leading-none font-bold tracking-[-0.02em]">{name}</p>
                <p className="max-w-[36ch] font-serif text-[clamp(14px,1.3vw,19px)] leading-[1.38]">
                  {parts.map((part, i) =>
                    i % 2 ? (
                      <button
                        key={i}
                        type="button"
                        aria-pressed={term === part}
                        aria-controls="hero-note"
                        onClick={() => choose(part as Term)}
                        className="mark-word"
                      >
                        {d.terms[part as Term]}
                      </button>
                    ) : (
                      <Fragment key={i}>{part}</Fragment>
                    ),
                  )}
                </p>
                <dl className="mt-1 flex gap-10 border-t border-ink/15 pt-3 max-sm:hidden">
                  <div className="grid gap-0.5">
                    <dt className="text-[11px] font-bold text-ink-muted [&:lang(bn)]:text-[12px]">{d.wage}</dt>
                    <dd className="tabular text-[20px] leading-tight font-bold tracking-[-0.02em]">
                      {fmt.taka(CONTRACT.wage)} <span className="text-[12px] font-semibold text-ink-muted">{d.perMonth}</span>
                    </dd>
                  </div>
                  <div className="grid gap-0.5">
                    <dt className="text-[11px] font-bold text-ink-muted [&:lang(bn)]:text-[12px]">{d.score}</dt>
                    <dd className="tabular text-[20px] leading-tight font-bold tracking-[-0.02em]">
                      {fmt.num(WORKER.trustScore)}
                      <span className="text-[12px] font-semibold text-ink-muted">/{fmt.num(100)}</span>
                    </dd>
                  </div>
                </dl>
              </div>
            </div>
          </div>
        </div>

        <div
          className="rise-note absolute right-1 bottom-0 w-[min(72%,252px)] sm:-right-2 sm:bottom-0 lg:-right-4"
          style={delay(520)}
        >
          <StickyNote
            id="hero-note"
            aria-live="polite"
            label={n.label}
            title={n[term].title}
            tilt={bump % 2 ? -3 : -8.5}
            className="sm:min-h-[150px] max-sm:px-4 max-sm:pb-4 max-sm:[&_strong]:text-[23px]"
          >
            <p>{noteBody[term]}</p>
          </StickyNote>
        </div>
      </figure>
      <p className="-mt-10 ml-[8%] rotate-[2.5deg] text-[12px] text-mist max-sm:mt-2 sm:-mt-20 sm:ml-[30%] [&:lang(bn)]:text-[13px]">
        {digits(d.caption, lang)}
      </p>
    </div>
  )
}
