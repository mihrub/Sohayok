'use client'

import type { CSSProperties } from 'react'
import { CircleCheck, FileSignature, HeartHandshake, Lock, PartyPopper, ShieldCheck } from 'lucide-react'
import { DisplayText } from '@/components/brand/DisplayText'
import { PanelBorder } from '@/components/brand/PanelBorder'
import { Rosette } from '@/components/brand/Ornament'
import { Tag, clock, fill } from '@/components/features/landing/parts'
import { ResultRow } from '@/components/features/verify/parts'
import { Card } from '@/components/ui/Card'
import { OTP_LENGTH, OtpInput } from '@/components/ui/OtpInput'
import { getPlans } from '@/data'
import type { Contract } from '@/data'
import { useLang } from '@/i18n/LanguageProvider'
import type { ContractView } from '@/types/api'
import { SectionTitle, WorkerAvatar, WorkerPlate, dateLabel, smallText } from '@/components/features/booking/parts'
import { Wordmark, type PayMethod } from './PaymentSheet'

const PLAN = getPlans()[0]

/** What is being signed, in one line, above the OTP and the signatures. */
function SigningSummary({ contract, wage }: { contract: Contract; wage: number }) {
  const { t, lang, pick, fmt } = useLang()
  return (
    <Card className="flex items-center gap-3">
      <WorkerAvatar worker={contract.worker} size="sm" />
      <div className="grid min-w-0 gap-0.5">
        <p className="text-[16px] leading-snug font-bold [&:lang(bn)]:text-[17px]">{pick(contract.worker.name)}</p>
        <p className={`${smallText} tabular text-ink-muted`}>
          {fill(t.contract.done.wage, { n: fmt.taka(wage) })} · {clock(contract.hours.start, lang)}–{clock(contract.hours.end, lang)}
        </p>
      </div>
    </Card>
  )
}

type OtpProps = {
  contract: Contract
  wage: number
  otp: string
  onOtp: (otp: string) => void
  /** Why the last try failed, already in the reader's language. */
  error: string | null
  notice: string | null
  status: 'waiting' | 'filled' | 'idle'
  /** The demo code the API returned; the boxes fill with it. Absent outside demo mode. */
  autofillCode?: string
  onAutofill: (filled: boolean) => void
  onResend: () => void
  busy: boolean
}

export function OtpPanel({ contract, wage, otp, onOtp, error, notice, status, autofillCode, onAutofill, onResend, busy }: OtpProps) {
  const { t } = useLang()
  const o = t.contract.otp
  return (
    <div className="grid gap-4">
      <SigningSummary contract={contract} wage={wage} />
      <div className="grid gap-3">
        <OtpInput
          value={otp}
          onChange={onOtp}
          groupLabel={o.groupLabel}
          digitLabel={o.digit}
          invalid={Boolean(error)}
          describedBy={error ? 'contract-otp-error' : 'contract-otp-status'}
          onAutofill={onAutofill}
          autofillCode={autofillCode}
        />
        <p id="contract-otp-status" role="status" className={`${smallText} min-h-6 font-semibold text-ok-700`}>
          {status === 'filled'
            ? o.autofilled
            : notice ?? (autofillCode ? (status === 'waiting' && otp.length < OTP_LENGTH ? o.waiting : '') : o.typeIt)}
        </p>
        {error ? (
          <p id="contract-otp-error" role="alert" className={`${smallText} -mt-2 font-semibold text-alert-700`}>
            {error}
          </p>
        ) : null}
        <button
          type="button"
          onClick={onResend}
          disabled={busy}
          className="press -ml-2 inline-flex min-h-11 items-center justify-self-start rounded-lg px-2 text-[15px] font-semibold text-green-700 hover:bg-green-700/8 disabled:opacity-60 [&:lang(bn)]:text-[16px]"
        >
          {o.resend}
        </button>
      </div>
    </div>
  )
}

/** Both signatures: the household's is done; the worker accepts on her own phone, with her own code. */
export function WorkerSign({ contract }: { contract: ContractView }) {
  const { t, pick } = useLang()
  const w = t.contract.worker
  const first = pick(contract.worker.name).split(' ')[0]
  const otp = t.home.shift.methods.otp
  const accepted = Boolean(contract.acceptance.worker)
  return (
    <div className="grid gap-4">
      <Card className="grid gap-4">
        <ResultRow state="done" title={w.you} chip={otp} />
        <ResultRow state={accepted ? 'done' : 'waiting'} title={fill(accepted ? w.accepted : w.pending, { name: first })} chip={otp}>
          <p className={`${smallText} text-ink`}>{accepted ? w.acceptedBody : w.payFirst}</p>
        </ResultRow>
      </Card>
      <div className="grid justify-items-center gap-3 rounded-2xl border border-tin-300 bg-tin-50 p-4 text-center shadow-card">
        <WorkerPlate worker={contract.worker} />
        <p className={`${smallText} max-w-[34ch] text-ink`}>{fill(w.body, { name: first })}</p>
      </div>
    </div>
  )
}

/** The quarterly plan: one flat fee, zero commission, part of it to the welfare fund. */
export function PlanStep() {
  const { t, pick, fmt } = useLang()
  const p = t.contract.pay
  return (
    <div className="grid gap-4">
      <section aria-labelledby="plan-title" className="surface-dark grid gap-3 rounded-2xl bg-green-900 bg-[radial-gradient(120%_80%_at_50%_0%,var(--color-green-800),var(--color-green-900)_70%)] p-4 shadow-card">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 id="plan-title" className="text-[16px] font-semibold text-tin/90 [&:lang(bn)]:text-[17px]">
            {pick(PLAN.name)}
          </h2>
          <Tag tone="dark">{t.landing.assumption}</Tag>
        </div>
        <p className="tabular flex flex-wrap items-baseline gap-x-2">
          <span className="text-[2.75rem] leading-none font-bold text-marigold">{fmt.taka(PLAN.pricePerQuarter)}</span>
          <span className="text-[15px] font-semibold text-tin/85 [&:lang(bn)]:text-[16px]">{p.perQuarter}</span>
        </p>
        <p className={`${smallText} text-tin/85`}>{fill(p.perMonth, { n: fmt.taka(PLAN.perMonthEquivalent) })}</p>
        <ul className="grid gap-2 border-t border-tin/15 pt-3">
          {PLAN.features.map((f, i) => (
            <li key={f.en} className="flex items-start gap-2 text-[15px] leading-snug [&:lang(bn)]:text-[16px]">
              {i === PLAN.features.length - 1 ? (
                <HeartHandshake aria-hidden className="mt-0.5 size-[18px] shrink-0 text-pink" />
              ) : (
                <CircleCheck aria-hidden className="mt-0.5 size-[18px] shrink-0 text-sky" />
              )}
              {pick(f)}
            </li>
          ))}
        </ul>
      </section>

      <Card as="section" aria-labelledby="addons-title" className="grid gap-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <SectionTitle id="addons-title">{p.addOns}</SectionTitle>
          <Tag>{t.landing.assumption}</Tag>
        </div>
        <ul className="grid">
          {PLAN.addOns.map((a) => (
            <li key={a.id} className="flex min-h-12 flex-wrap items-center justify-between gap-x-3 gap-y-1 border-t border-tin-200 py-2 first:border-t-0">
              <span className="text-[15px] leading-snug font-semibold text-ink-muted [&:lang(bn)]:text-[16px]">
                {pick(a.name)}
                {a.price > 0 ? (
                  <span className="tabular font-normal"> · {fill(t.contract.terms.stepney.price, { n: fmt.taka(a.price) })}</span>
                ) : null}
              </span>
              {a.comingNext ? (
                <span className="inline-flex min-h-7 items-center gap-1.5 rounded-full border border-pink-700/35 bg-pink/12 px-2.5 text-[13px] font-bold text-pink-700 [&:lang(bn)]:text-[14px]">
                  <Lock aria-hidden className="size-3.5" />
                  {t.contract.terms.soon}
                </span>
              ) : null}
            </li>
          ))}
        </ul>
      </Card>
    </div>
  )
}

type DoneProps = {
  contract: ContractView
  /** How the quarter was paid now; null when an earlier quarter covers it, or a person took the money. */
  method: PayMethod | null
  byHand?: boolean
  headingRef: React.Ref<HTMLHeadingElement>
}

/** The contract is signed and paid: the ID, the terms in one glance, and what happens next. */
export function Confirmed({ contract, method, byHand = false, headingRef }: DoneProps) {
  const { t, lang, pick, fmt } = useLang()
  const d = t.contract.done
  const w = contract.worker
  const first = pick(w.name).split(' ')[0]
  const active = contract.status === 'active'
  const start = contract.startDate ? dateLabel(contract.startDate, lang) : null
  const rows = [
    { k: d.rows.worker, v: pick(w.name) },
    { k: d.rows.wage, v: fill(d.wage, { n: fmt.taka(contract.wage) }) },
    { k: d.rows.hours, v: `${clock(contract.hours.start, lang)}–${clock(contract.hours.end, lang)}` },
    ...(start ? [{ k: d.rows.start, v: start }] : []),
  ]
  const price = contract.subscription?.pricePerQuarter ?? PLAN.pricePerQuarter
  return (
    <div className="grid gap-5">
      <PanelBorder tone="green">
        <div className="grid justify-items-center gap-2 text-center">
          <span
            data-reveal
            aria-hidden
            className="badge-pop relative inline-flex size-[76px] items-center justify-center rounded-full border-[3px] border-ink bg-ok shadow-[0_3px_0_color-mix(in_srgb,var(--color-ink)_35%,transparent)]"
            style={{ '--reveal-delay': '60ms' } as CSSProperties}
          >
            <Rosette tone="green" className="absolute -top-3 -right-3 size-8" />
            <PartyPopper className="size-9 text-tin-50" strokeWidth={2.2} />
          </span>
          <h1 ref={headingRef} tabIndex={-1} className="outline-none">
            <DisplayText className={`${lang === 'bn' ? 'text-[2.15rem]' : 'text-[1.85rem]'} text-tin`}>{active ? d.title : d.pendingTitle}</DisplayText>
          </h1>
          <p className="text-[17px] leading-snug font-semibold text-tin/90 [&:lang(bn)]:text-[18px]">
            {active && start ? fill(d.body, { name: first, date: start }) : fill(d.pendingBody, { name: first })}
          </p>
        </div>
      </PanelBorder>

      <article aria-labelledby="stub-title" className="overflow-hidden rounded-2xl border border-tin-300 bg-tin-50 shadow-card">
        <div className="flex items-center justify-between gap-3 border-b-2 border-dashed border-tin-300 px-4 py-3.5">
          <div className="grid gap-0.5">
            <h2 id="stub-title" className={`${smallText} font-semibold text-ink-muted`}>
              {d.id}
            </h2>
            <p lang="en" className="tabular text-[1.5rem] leading-tight font-bold tracking-[0.02em] text-green-700">
              {contract.id}
            </p>
          </div>
          <FileSignature aria-hidden className="size-8 text-green-700/70" />
        </div>
        <dl className="grid px-4 py-2">
          {rows.map((r) => (
            <div key={r.k} className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-0.5 border-t border-tin-200 py-2.5 first:border-t-0">
              <dt className={`${smallText} text-ink-muted`}>{r.k}</dt>
              <dd className="tabular text-[16px] font-semibold [&:lang(bn)]:text-[17px]">{r.v}</dd>
            </div>
          ))}
          <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1.5 border-t border-tin-200 py-2.5">
            <dt className={`${smallText} text-ink-muted`}>{d.rows.sub}</dt>
            <dd className="flex items-center gap-2">
              {method ? <Wordmark method={method} /> : <span className={`${smallText} font-semibold`}>{byHand ? d.byHand : d.carried}</span>}
            </dd>
          </div>
        </dl>
        <div className="grid gap-1.5 border-t border-tin-300 bg-ok/8 px-4 py-3">
          <p className={`${smallText} flex items-center gap-2 font-semibold text-ok-700`}>
            <ShieldCheck aria-hidden className="size-[18px] shrink-0" />
            {contract.acceptance.worker ? d.signed : d.signedYou}
          </p>
          {method ? (
            <p className={`${smallText} tabular flex items-center gap-2 text-ink`}>
              <CircleCheck aria-hidden className="size-[18px] shrink-0 text-ok" />
              {fill(d.paid, { amount: fmt.taka(price), method: t.contract.pay.methods[method] })}
            </p>
          ) : null}
        </div>
      </article>
    </div>
  )
}
