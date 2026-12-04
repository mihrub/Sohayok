'use client'

import type { ReactNode } from 'react'
import { BadgeCheck, Check, Medal, Wallet } from 'lucide-react'
import { TrustPlate } from '@/components/brand/TrustPlate'
import { Badge } from '@/components/ui/Badge'
import { DEMO_BOOKING, getContract, getDemoWorkerId, getFairWage, getShifts } from '@/data'
import { useLang } from '@/i18n/LanguageProvider'
import { Tag, clock, fill } from './parts'
import { Headline, gutter } from '@/components/features/marketing/ui'

const CONTRACT = getContract(getDemoWorkerId(), DEMO_BOOKING)
const WORKER = CONTRACT.worker
const FAIR = getFairWage(DEMO_BOOKING)
const WEEK = getShifts()
const TODAY = WEEK.find((s) => s.date === '2026-12-02')!

function Slip({ children }: { children: ReactNode }) {
  return (
    <div className="grid content-start gap-4 rounded-2xl border border-tin-300 bg-tin-50 p-4 text-ink shadow-raised sm:p-5">
      {children}
    </div>
  )
}

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex items-baseline justify-between gap-3 border-b border-dashed border-tin-300 pb-2 last:border-0 last:pb-0">
      <dt className="text-[14px] [&:lang(bn)]:text-[15px] text-ink-muted">{label}</dt>
      <dd className="tabular text-right text-[15px] font-semibold">{children}</dd>
    </div>
  )
}

export function HowItWorks() {
  const { t, lang, pick, fmt } = useLang()
  const h = t.landing.how
  const checks = [
    { label: h.worker.nid, done: WORKER.verification.nid },
    { label: h.worker.face, done: WORKER.verification.faceMatch },
    { label: h.worker.police, done: WORKER.verification.police },
    { label: h.worker.refs, done: WORKER.verification.references },
  ]
  const span = (a: string, b: string) => `${clock(a, lang)}–${clock(b, lang)}`

  const fragments = [
    <Slip key="verify">
      <div className="flex items-start gap-3">
        <span
          aria-hidden
          className="inline-flex size-12 shrink-0 items-center justify-center rounded-full bg-sky text-[17px] font-bold text-ink"
        >
          {WORKER.initials}
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-[17px] leading-snug font-bold">{pick(WORKER.name)}</p>
          <p className="text-[14px] [&:lang(bn)]:text-[15px] leading-snug text-ink-muted">
            {pick(WORKER.area)} · {fill(h.worker.years, { n: fmt.num(WORKER.yearsExperience) })}
          </p>
        </div>
        <Badge tone="silver" icon={<Medal />}>
          {h.worker.badge}
        </Badge>
      </div>
      <TrustPlate plateId={pick(WORKER.plateId)} score={WORKER.trustScore} size="sm" />
      <ul className="grid grid-cols-2 gap-x-3 gap-y-1.5">
        {checks.map((c) => (
          <li key={c.label} className="flex items-center gap-1.5 text-[14px] [&:lang(bn)]:text-[15px] leading-snug">
            <BadgeCheck aria-hidden className="size-4 shrink-0 text-ok" />
            {c.label}
          </li>
        ))}
      </ul>
    </Slip>,
    <Slip key="contract">
      <div className="flex items-baseline justify-between gap-3">
        <p className="text-[17px] font-bold">{h.contract.title}</p>
        <p className="tabular text-[13.5px] [&:lang(bn)]:text-[14.5px] text-ink-muted">{CONTRACT.id}</p>
      </div>
      <div>
        <p className="text-[14px] [&:lang(bn)]:text-[15px] text-ink-muted">{h.contract.wage}</p>
        <p className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
          <span className="tabular text-[2rem] leading-tight font-bold text-green-700">{fmt.taka(CONTRACT.wage)}</span>
          <span className="text-[15px] font-semibold text-ink-muted">{h.contract.perMonth}</span>
          <Tag className="self-center">{t.landing.demoData}</Tag>
        </p>
      </div>
      <dl className="grid gap-2">
        <Row label={h.contract.range}>
          {fmt.taka(FAIR.salary.low)}–{fmt.taka(FAIR.salary.high)}
        </Row>
        <Row label={h.contract.hours}>{span(CONTRACT.hours.start, CONTRACT.hours.end)}</Row>
      </dl>
      <div className="grid gap-2">
        <p className="text-[14px] [&:lang(bn)]:text-[15px] text-ink-muted">{h.contract.signed}</p>
        <div className="flex flex-wrap gap-2">
          {[h.contract.household, pick(WORKER.name).split(' ')[0]].map((who) => (
            <Badge key={who} tone="ok" icon={<Check />}>
              {who}
            </Badge>
          ))}
        </div>
      </div>
    </Slip>,
    <Slip key="shift">
      <div className="flex items-baseline justify-between gap-3">
        <p className="text-[17px] font-bold">{h.shift.title}</p>
        <p className="tabular text-[14px] [&:lang(bn)]:text-[15px] font-semibold">{span(TODAY.start, TODAY.end)}</p>
      </div>
      <dl className="grid gap-2">
        <Row label={h.shift.checkIn}>
          {clock(TODAY.checkIn!.time, lang)} · {h.shift.methods[TODAY.checkIn!.method]}
        </Row>
      </dl>
      <p className="flex items-start gap-2 rounded-xl border border-ok/30 bg-ok/10 px-3 py-2.5 text-[15px] leading-snug font-semibold text-ok-700">
        <BadgeCheck aria-hidden className="mt-0.5 size-[18px] shrink-0" />
        {fill(h.shift.verified, { time: clock(TODAY.confirmation!.time, lang) })}
      </p>
      <div className="grid gap-2">
        <p className="text-[14px] [&:lang(bn)]:text-[15px] text-ink-muted">{h.shift.week}</p>
        <ol className="grid grid-cols-6 gap-1.5">
          {WEEK.map((s) => {
            const result = s.confirmation?.result ?? 'none'
            const day = h.shift.days[new Date(`${s.date}T00:00:00`).getDay()]
            return (
              <li
                key={s.date}
                className={`grid justify-items-center gap-1 rounded-lg border px-0.5 py-1.5 text-[13px] [&:lang(bn)]:text-[14px] leading-tight font-semibold ${
                  s.date === TODAY.date ? 'border-ink/40' : 'border-transparent'
                }`}
              >
                <span>
                  {day}
                  <span className="sr-only">: {h.shift.status[result]}</span>
                </span>
                <span
                  aria-hidden
                  className={`size-3.5 rounded-full ${
                    result === 'green' ? 'bg-ok' : result === 'yellow' ? 'bg-marigold' : 'border-2 border-tin-300 bg-tin-50'
                  }`}
                />
              </li>
            )
          })}
        </ol>
      </div>
      <p className="flex items-center gap-2 text-[15px] leading-snug">
        <span aria-hidden className="inline-flex size-8 shrink-0 items-center justify-center rounded-full bg-pink text-tin-50">
          <Wallet className="size-4" />
        </span>
        {h.shift.pay}
      </p>
    </Slip>,
  ]

  return (
    <section id="how" aria-labelledby="how-title" className="surface-dark scroll-mt-16 bg-teal-deep py-20 text-paper md:scroll-mt-[91px] md:py-28 lg:py-32">
      <div className={gutter}>
        <div className="grid items-end gap-x-[13%] gap-y-6 lg:grid-cols-[0.95fr_1.05fr]">
          <Headline id="how-title" text={h.title} tone="deep" className="max-w-[12ch]" />
          <p className="max-w-[34rem] text-[clamp(17px,1.4vw,20px)] leading-[1.55] text-mist">{h.lede}</p>
        </div>

        <ol className="mt-12 grid gap-x-6 gap-y-14 md:mt-16 lg:grid-cols-3 lg:grid-rows-[auto_auto_1fr]">
          {h.steps.map((step, i) => (
            <li
              key={step.title}
              className="relative grid content-start gap-4 lg:row-span-3 lg:grid-rows-subgrid lg:gap-y-4 lg:[&:not(:last-child)]:before:absolute lg:[&:not(:last-child)]:before:top-6 lg:[&:not(:last-child)]:before:right-[-1.5rem] lg:[&:not(:last-child)]:before:left-16 lg:[&:not(:last-child)]:before:border-t lg:[&:not(:last-child)]:before:border-paper/25"
            >
              <div className="flex items-center gap-4">
                <span
                  aria-hidden
                  className="tabular inline-flex size-12 shrink-0 items-center justify-center rounded-full bg-lime text-[1.35rem] font-bold text-teal-deep"
                >
                  {fmt.num(i + 1)}
                </span>
                <h3 className="relative bg-teal-deep pr-3 text-[1.3rem] leading-snug font-bold tracking-[-0.01em] text-paper">{step.title}</h3>
              </div>
              <p className="max-w-[40ch] text-[15.5px] leading-relaxed text-mist [&:lang(bn)]:text-[16.5px]">{step.body}</p>
              {fragments[i]}
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}
