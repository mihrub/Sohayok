'use client'

import type { ReactNode } from 'react'
import { CalendarCheck, Check, FileSignature, LifeBuoy, Lock, Repeat, type LucideIcon } from 'lucide-react'
import { Tag, clock, fill } from '@/components/features/landing/parts'
import { Card } from '@/components/ui/Card'
import type { Contract, HouseholdEstimate } from '@/data'
import { useLang } from '@/i18n/LanguageProvider'
import { SectionTitle, WorkerAvatar, smallText, tierLabel } from '@/components/features/booking/parts'
import { WageEditor, checkWage } from './WageEditor'

type Props = {
  contract: Contract
  est: HouseholdEstimate
  hours: number
  wageText: string
  onWageText: (s: string) => void
}

function Clause({ n, title, tag, aside, children }: { n: number; title: string; tag?: string; aside?: ReactNode; children: ReactNode }) {
  const { fmt } = useLang()
  return (
    <section className="grid gap-2.5 border-t border-tin-300 px-4 py-4 first:border-t-0">
      <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1.5">
        <span aria-hidden className="tabular inline-flex size-7 shrink-0 items-center justify-center rounded-full bg-green-700 text-[14px] font-bold text-tin-50">
          {fmt.num(n)}
        </span>
        <h3 className="flex-1 text-[16.5px] leading-snug font-bold [&:lang(bn)]:text-[17.5px]">{title}</h3>
        {tag ? <Tag>{tag}</Tag> : null}
        {aside}
      </div>
      <div className="pl-[38px]">{children}</div>
    </section>
  )
}

/** The contract as a document: parties, then numbered clauses in plain words. */
export function ContractTerms({ contract, est, hours, wageText, onWageText }: Props) {
  const { t, lang, pick, fmt } = useLang()
  const c = t.contract
  const w = contract.worker
  const firstName = pick(w.name).split(' ')[0]
  const wage = wageText === '' ? NaN : Number(wageText)
  const wageOk = checkWage(wage, est) === 'ok'

  return (
    <div className="grid gap-5">
      <article aria-labelledby="doc-title" className="overflow-hidden rounded-2xl border border-tin-300 bg-tin-50 shadow-card">
        <header className="surface-dark flex items-center justify-between gap-3 border-b-4 border-double border-marigold bg-green-900 px-4 py-3">
          <h2 id="doc-title" className="flex items-center gap-2 text-[16px] font-bold [&:lang(bn)]:text-[17px]">
            <FileSignature aria-hidden className="size-5 text-marigold" />
            {c.terms.doc}
          </h2>
          <span className="rounded-full border border-tin/30 px-2.5 text-[13px] leading-6 font-semibold text-tin/90 [&:lang(bn)]:text-[14px]">{c.draft}</span>
        </header>

        {/* Parties */}
        <div className="grid gap-3 border-b border-tin-300 bg-tin px-4 py-4">
          <div className="grid grid-cols-[auto_minmax(0,1fr)] items-baseline gap-x-3">
            <span className={`${smallText} w-16 text-ink-muted`}>{c.terms.household}</span>
            <span className="text-[16px] leading-snug font-semibold [&:lang(bn)]:text-[17px]">
              {pick(contract.household.name)} <span className="font-normal text-ink-muted">· {pick(contract.household.area)}</span>
            </span>
          </div>
          <div className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-3">
            <span className={`${smallText} w-16 text-ink-muted`}>{c.terms.worker}</span>
            <div className="flex min-w-0 items-center gap-2.5">
              <WorkerAvatar worker={w} size="sm" />
              <div className="grid min-w-0">
                <span className="text-[16px] leading-snug font-semibold [&:lang(bn)]:text-[17px]">{pick(w.name)}</span>
                <span className={`${smallText} text-ink-muted`}>
                  {w.badge ? `${fill(t.verify.badgeName, { badge: t.verify.badges[w.badge] })} · ` : ''}
                  {tierLabel(w, t, pick, fmt.num)}
                </span>
              </div>
            </div>
          </div>
        </div>

        <Clause
          n={1}
          title={c.terms.wage.title}
          tag={t.landing.demoData}
          aside={
            <span data-testid="agreed-wage" className={`tabular text-[17px] font-bold ${wageOk ? 'text-green-700' : 'text-alert-700'}`}>
              {Number.isFinite(wage) ? fmt.taka(wage) : '—'}
            </span>
          }
        >
          <WageEditor text={wageText} onText={onWageText} est={est} workerName={firstName} />
        </Clause>
        <Clause n={2} title={c.terms.hours.title}>
          <p className="tabular text-[16px] leading-relaxed [&:lang(bn)]:text-[17px]">
            {fill(c.terms.hours.body, {
              start: clock(contract.hours.start, lang),
              end: clock(contract.hours.end, lang),
              n: fmt.num(hours),
            })}
          </p>
        </Clause>
        <Clause n={3} title={c.terms.duties}>
          <ul className="grid gap-1.5">
            {contract.duties.map((d) => (
              <li key={d.en} className="flex items-start gap-2 text-[16px] leading-snug [&:lang(bn)]:text-[17px]">
                <Check aria-hidden className="mt-1 size-4 shrink-0 text-ok" strokeWidth={3} />
                {pick(d)}
              </li>
            ))}
          </ul>
        </Clause>
        <Clause n={4} title={c.terms.leave} tag={c.demoTerms}>
          <p className="text-[16px] leading-relaxed [&:lang(bn)]:text-[17px]">{pick(contract.leave)}</p>
        </Clause>
        <Clause n={5} title={c.terms.notice} tag={c.demoTerms}>
          <p className="text-[16px] leading-relaxed [&:lang(bn)]:text-[17px]">{pick(contract.notice)}</p>
        </Clause>
      </article>

      {/* What the platform promises with every contract */}
      <div className="grid gap-2.5">
        {contract.trialDay ? <Guarantee icon={CalendarCheck} title={c.terms.trial.title} body={c.terms.trial.body} /> : null}
        {contract.replacementGuarantee ? <Guarantee icon={Repeat} title={c.terms.replacement.title} body={c.terms.replacement.body} /> : null}
      </div>

      {/* Stepney backup: on the roadmap, shown but not selectable */}
      <Card as="section" aria-labelledby="stepney-title" aria-disabled="true" className="grid gap-2 border-dashed bg-tin shadow-none">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <SectionTitle id="stepney-title" className="flex items-center gap-2 text-ink-muted">
            <LifeBuoy aria-hidden className="size-5" />
            {c.terms.stepney.title}
          </SectionTitle>
          <span className="inline-flex min-h-7 items-center gap-1.5 rounded-full border border-pink-700/35 bg-pink/12 px-2.5 text-[13px] font-bold text-pink-700 [&:lang(bn)]:text-[14px]">
            <Lock aria-hidden className="size-3.5" />
            {c.terms.soon}
          </span>
        </div>
        <p className={`${smallText} text-ink-muted`}>{c.terms.stepney.body}</p>
        <div className="flex flex-wrap items-center gap-2">
          <span className="tabular text-[15px] font-bold text-ink-muted [&:lang(bn)]:text-[16px]">
            {fill(c.terms.stepney.price, { n: fmt.taka(contract.stepneyAddOn.price) })}
          </span>
          <Tag>{t.landing.assumption}</Tag>
        </div>
      </Card>
    </div>
  )
}

function Guarantee({ icon: Icon, title, body }: { icon: LucideIcon; title: string; body: string }) {
  return (
    <div className="flex items-start gap-3 rounded-2xl border border-ok/30 bg-ok/8 p-3.5">
      <span aria-hidden className="inline-flex size-10 shrink-0 items-center justify-center rounded-full bg-ok text-tin-50">
        <Icon className="size-5" />
      </span>
      <div className="grid gap-0.5">
        <p className="text-[16px] leading-snug font-bold text-ok-700 [&:lang(bn)]:text-[17px]">{title}</p>
        <p className={`${smallText} text-ink`}>{body}</p>
      </div>
    </div>
  )
}
