'use client'

import Link from 'next/link'
import { useEffect, useReducer, useRef, type CSSProperties } from 'react'
import { ArrowLeft, ArrowRight, CalendarCheck, House, KeyRound, NotebookPen, PenLine, Wallet } from 'lucide-react'
import { toast } from 'sonner'
import { fill } from '@/components/features/landing/parts'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { OTP_LENGTH } from '@/components/ui/OtpInput'
import { getPlans } from '@/data'
import type { HouseholdEstimate } from '@/data'
import { useLang } from '@/i18n/LanguageProvider'
import { ApiError, api, idempotencyKey } from '@/lib/api'
import { errorText } from '@/lib/errors'
import type { CheckoutResult, ContractView, PaymentView } from '@/types/api'
import { ActionDock, ScreenHeading, SectionTitle, screenRoot, smallText } from '@/components/features/booking/parts'
import { ContractTerms } from './ContractTerms'
import { PaymentSheet, type PayMethod } from './PaymentSheet'
import { Confirmed, OtpPanel, PlanStep, WorkerSign } from './Steps'
import { checkWage } from './WageEditor'

const STEPS = ['terms', 'otp', 'worker', 'pay'] as const
type Step = (typeof STEPS)[number] | 'done' | 'closed'
const PLAN = getPlans()[0]
/** How often the "waiting for the worker" step asks whether she has accepted. */
const POLL_MS = 5000

/** Where a contract stands decides the step it opens on. */
function stepOf(c: ContractView): Step {
  if (c.status === 'draft') return 'terms'
  if (c.status === 'active') return 'done'
  if (c.status !== 'signed') return 'closed'
  if (c.subscription?.status === 'active') return 'done'
  return c.acceptance.worker ? 'pay' : 'worker'
}

type State = {
  contract: ContractView
  step: Step
  dir: 1 | -1
  /** The wage as typed (ASCII digits); null until the person edits it. */
  wage: string | null
  otp: string
  demoCode: string | undefined
  /** Bumped on every new code, so the boxes start empty and can fill again. */
  sent: number
  otpStatus: 'waiting' | 'filled' | 'idle'
  notice: string | null
  /** The household asked to pay; a person has not confirmed the money yet. */
  payWaiting: boolean
  /** This visit ended with a person confirming the money. */
  paidByHand: boolean
  error: string | null
  busy: boolean
  sheet: boolean
  method: PayMethod | null
  /** One key per payment attempt: a retried request cannot charge twice. */
  payKey: string | null
  paidWith: PayMethod | null
}

type Action =
  | { type: 'wage'; text: string }
  | { type: 'busy' }
  | { type: 'failed'; error: string }
  | { type: 'otpSent'; contract: ContractView; demoCode?: string }
  | { type: 'otp'; otp: string }
  | { type: 'autofill'; filled: boolean }
  | { type: 'signed'; contract: ContractView }
  | { type: 'refreshed'; contract: ContractView }
  | { type: 'toPay' }
  | { type: 'sheet'; open: boolean }
  | { type: 'method'; method: PayMethod }
  | { type: 'paid'; contract: ContractView; method: PayMethod | null }
  | { type: 'payWaiting' }
  | { type: 'back' }

function init(contract: ContractView): State {
  return {
    contract,
    step: stepOf(contract),
    dir: 1,
    wage: null,
    otp: '',
    demoCode: undefined,
    sent: 0,
    otpStatus: 'waiting',
    notice: null,
    error: null,
    busy: false,
    sheet: false,
    method: null,
    payKey: null,
    paidWith: null,
    payWaiting: false,
    paidByHand: false,
  }
}

function reducer(s: State, a: Action): State {
  switch (a.type) {
    case 'wage':
      return { ...s, wage: a.text }
    case 'busy':
      return { ...s, busy: true, error: null }
    case 'failed':
      return { ...s, busy: false, error: a.error }
    case 'otpSent':
      return {
        ...s,
        contract: a.contract,
        step: 'otp',
        dir: s.step === 'otp' ? s.dir : 1,
        busy: false,
        error: null,
        otp: '',
        demoCode: a.demoCode,
        sent: s.sent + 1,
        otpStatus: 'waiting',
        notice: null,
      }
    case 'otp':
      return { ...s, otp: a.otp, error: null }
    case 'autofill':
      return { ...s, otpStatus: a.filled ? 'filled' : 'idle' }
    case 'signed':
      return { ...s, contract: a.contract, step: stepOf(a.contract), dir: 1, busy: false, error: null }
    case 'refreshed':
      return { ...s, contract: a.contract, ...(s.payWaiting && a.contract.status === 'active' ? { step: 'done' as const, dir: 1 as const, payWaiting: false, paidByHand: true } : {}) }
    case 'payWaiting':
      return { ...s, busy: false, sheet: false, payKey: null, payWaiting: true }
    case 'toPay':
      return { ...s, step: 'pay', dir: 1, error: null }
    case 'sheet':
      if (s.busy) return s
      return { ...s, sheet: a.open, error: null, payKey: a.open ? (s.payKey ?? idempotencyKey()) : s.payKey }
    case 'method':
      // A new method is a new payment: it gets its own key.
      return a.method === s.method ? s : { ...s, method: a.method, payKey: idempotencyKey() }
    case 'paid':
      return { ...s, contract: a.contract, step: 'done', dir: 1, busy: false, sheet: false, paidWith: a.method, payKey: null }
    case 'back':
      return s.step === 'otp' ? { ...s, step: 'terms', dir: -1, error: null } : s
  }
}

export function ContractFlow({ initial, sandbox }: { initial: ContractView; /** Demo payments settle themselves; without it a person confirms the money. */ sandbox: boolean }) {
  const { t, lang, pick, fmt } = useLang()
  const c = t.contract
  const [s, dispatch] = useReducer(reducer, initial, init)
  const headingRef = useRef<HTMLHeadingElement>(null)
  const first = useRef(true)
  const contract = s.contract
  const path = `/contracts/${encodeURIComponent(contract.key)}`

  const est: HouseholdEstimate = {
    salary: { low: contract.range.low, mid: contract.range.mid, high: contract.range.high },
    floor: contract.range.floor,
    subscriptionPerQuarter: PLAN.pricePerQuarter,
    subscriptionPerMonthEquivalent: PLAN.perMonthEquivalent,
    welfareFundPerQuarter: PLAN.welfareFundPerQuarter,
  }
  const [h1, m1] = contract.hours.start.split(':').map(Number)
  const [h2, m2] = contract.hours.end.split(':').map(Number)
  const hours = Math.max(1, Math.round((h2 * 60 + m2 - (h1 * 60 + m1)) / 60))
  const wageText = s.wage ?? String(contract.wage)
  const wage = wageText === '' ? NaN : Number(wageText)
  const wageOk = checkWage(wage, est) === 'ok'
  const firstName = pick(contract.worker.name).split(' ')[0]
  const index = s.step === 'done' || s.step === 'closed' ? STEPS.length : STEPS.indexOf(s.step)
  const fail = (err: unknown) => dispatch({ type: 'failed', error: errorText(err, t, lang) })

  // While the household waits, ask now and then whether the worker has accepted, or the payment is confirmed.
  useEffect(() => {
    if (!(s.step === 'worker' && !contract.acceptance.worker) && !s.payWaiting) return
    const id = window.setInterval(async () => {
      if (document.hidden) return
      try {
        dispatch({ type: 'refreshed', contract: await api.get<ContractView>(path) })
      } catch {
        // A missed poll is harmless: the next one tries again.
      }
    }, POLL_MS)
    return () => window.clearInterval(id)
  }, [s.step, s.payWaiting, contract.acceptance.worker, path])

  // A new step starts at the top, with focus on its heading (not on first load).
  useEffect(() => {
    if (first.current) {
      first.current = false
      return
    }
    window.scrollTo({ top: 0 })
    headingRef.current?.focus({ preventScroll: true })
  }, [s.step])

  /** Terms agreed: save a changed wage, then send the signing code to this phone. */
  const toOtp = async () => {
    dispatch({ type: 'busy' })
    try {
      const updated = wage === contract.wage ? contract : await api.patch<ContractView>(path, { wage })
      const r = await api.post<{ demoCode?: string }>(`${path}/otp`)
      dispatch({ type: 'otpSent', contract: updated, demoCode: r.demoCode })
    } catch (err) {
      fail(err)
    }
  }

  const resend = async () => {
    dispatch({ type: 'busy' })
    try {
      const r = await api.post<{ demoCode?: string }>(`${path}/otp`)
      dispatch({ type: 'otpSent', contract, demoCode: r.demoCode })
      toast.success(c.otp.resent)
    } catch (err) {
      fail(err)
    }
  }

  const sign = async () => {
    dispatch({ type: 'busy' })
    try {
      dispatch({ type: 'signed', contract: await api.post<ContractView>(`${path}/accept`, { code: s.otp }) })
    } catch (err) {
      if (err instanceof ApiError && err.code === 'otp_invalid') dispatch({ type: 'failed', error: c.otp.wrong })
      else fail(err)
    }
  }

  /** The sandbox checkout: start the quarter's payment, then settle it as the gateway would. */
  const pay = async () => {
    if (!s.method || !s.payKey) return
    const method = s.method
    dispatch({ type: 'busy' })
    try {
      const r = await api.post<CheckoutResult>(`${path}/checkout`, { method }, { 'Idempotency-Key': s.payKey })
      if (r.status === 'pending' && r.payment) {
        if (r.payment.status === 'initiated' && !r.payment.sandbox) {
          dispatch({ type: 'payWaiting' })
          return
        }
        const p = r.payment.status === 'initiated' ? await api.post<PaymentView>(`/payments/${encodeURIComponent(r.payment.id)}/sandbox`, { outcome: 'succeeded' }) : r.payment
        if (p.status !== 'succeeded') {
          dispatch({ type: 'failed', error: c.payFailed })
          return
        }
      }
      dispatch({ type: 'paid', contract: await api.get<ContractView>(path), method: r.status === 'pending' ? method : null })
    } catch (err) {
      fail(err)
    }
  }

  const titles = {
    terms: { title: c.terms.title, body: c.terms.body },
    otp: { title: c.otp.title, body: c.otp.body },
    worker: { title: c.worker.title, body: '' },
    pay: { title: c.pay.title, body: c.pay.body },
  }

  type Primary = { label: string; onClick?: () => void; disabled?: boolean; icon?: typeof ArrowRight; trailing?: boolean }
  const primary: Primary | null = (() => {
    switch (s.step) {
      case 'terms':
        return { label: c.terms.accept, icon: KeyRound, disabled: !wageOk || s.busy, onClick: toOtp }
      case 'otp':
        return { label: c.otp.confirm, icon: PenLine, disabled: s.otp.length < OTP_LENGTH || s.busy, onClick: sign }
      case 'worker':
        return { label: c.worker.continue, icon: ArrowRight, trailing: true, onClick: () => dispatch({ type: 'toPay' }) }
      case 'pay':
        if (s.payWaiting) return null
        return { label: c.pay.choose, icon: Wallet, onClick: () => dispatch({ type: 'sheet', open: true }) }
      default:
        return null
    }
  })()
  const PrimaryIcon = primary?.icon ?? KeyRound

  if (s.step === 'closed') {
    return (
      <div className={`${screenRoot} app-single gap-5`}>
        <Card as="section" aria-labelledby="closed-title" className="grid gap-3">
          <SectionTitle id="closed-title">{c.closed.title}</SectionTitle>
          <p className={`${smallText} text-ink-muted`}>{fill(t.home.pending.title, { id: contract.id })}</p>
          <p className={`${smallText} text-ink`}>{c.closed.body}</p>
        </Card>
        <ActionDock>
          <Button href="/app/book" size="lg" className="w-full">
            <NotebookPen aria-hidden />
            {t.home.quick.book}
          </Button>
        </ActionDock>
      </div>
    )
  }

  if (s.step === 'done') {
    return (
      <div className={`${screenRoot} app-single gap-5`}>
        <div data-reveal className="step-in grid gap-3" style={{ '--step-dir': 1 } as CSSProperties}>
          <Confirmed contract={contract} method={s.paidWith} byHand={s.paidByHand} headingRef={headingRef} />
          <Button href="/app" variant="ghost" className="w-full text-green-700">
            <House aria-hidden />
            {c.done.home}
          </Button>
        </div>
        {contract.status === 'active' ? (
          <ActionDock>
            <Button href="/app/attendance" size="lg" className="w-full">
              <CalendarCheck aria-hidden />
              {c.done.attendance}
            </Button>
          </ActionDock>
        ) : null}
      </div>
    )
  }

  const step = s.step
  const count = fill(c.step, { n: fmt.num(index + 1), total: fmt.num(STEPS.length) })

  return (
    <div className={`${screenRoot} app-single gap-5`}>
      <div className="grid gap-2.5">
        <div className="flex min-h-11 items-center justify-between gap-3">
          <p data-testid="contract-step-count" className="tabular min-w-0 text-[15px] leading-snug font-bold text-green-700 [&:lang(bn)]:text-[16px]">
            {count}
            <span className="font-semibold text-ink-muted"> · {c.steps[step]}</span>
          </p>
          {step === 'terms' ? (
            <Link href={`/app/matches?booking=${encodeURIComponent(contract.bookingId)}`} className={backClass}>
              <ArrowLeft aria-hidden className="size-[18px]" />
              {c.back}
            </Link>
          ) : step === 'otp' ? (
            <button type="button" onClick={() => dispatch({ type: 'back' })} className={backClass}>
              <ArrowLeft aria-hidden className="size-[18px]" />
              {c.back}
            </button>
          ) : null}
        </div>
        <div
          role="progressbar"
          aria-label={c.progress}
          aria-valuemin={1}
          aria-valuemax={STEPS.length}
          aria-valuenow={index + 1}
          aria-valuetext={`${count}: ${c.steps[step]}`}
          className="grid grid-flow-col gap-1"
        >
          {STEPS.map((x, i) => (
            <span
              key={x}
              className={`h-1.5 rounded-full transition-colors duration-200 ease-out ${i < index ? 'bg-green-700' : i === index ? 'bg-marigold' : 'bg-tin-300'}`}
            />
          ))}
        </div>
      </div>

      <div key={step} data-reveal className="step-in grid gap-5" style={{ '--step-dir': s.dir } as CSSProperties}>
        <ScreenHeading title={titles[step].title} lede={titles[step].body || undefined} headingRef={headingRef} />

        {step === 'terms' ? (
          <ContractTerms contract={contract} est={est} hours={hours} wageText={wageText} onWageText={(text) => dispatch({ type: 'wage', text })} />
        ) : null}
        {step === 'otp' ? (
          <OtpPanel
            key={s.sent}
            contract={contract}
            wage={contract.wage}
            otp={s.otp}
            onOtp={(otp) => dispatch({ type: 'otp', otp })}
            error={s.error}
            notice={s.notice}
            status={s.otpStatus}
            autofillCode={s.demoCode}
            onAutofill={(filled) => dispatch({ type: 'autofill', filled })}
            onResend={resend}
            busy={s.busy}
          />
        ) : null}
        {step === 'worker' ? <WorkerSign contract={contract} /> : null}
        {step === 'pay' ? <PlanStep /> : null}
        {step === 'pay' && s.payWaiting ? (
          <Card role="status" data-testid="payment-waiting" className="grid gap-1.5">
            <p className="text-[17px] leading-snug font-bold [&:lang(bn)]:text-[18px]">{c.pay.waitingTitle}</p>
            <p className={`${smallText} text-ink-muted`}>{c.pay.waitingBody}</p>
          </Card>
        ) : null}
      </div>

      {primary ? (
        <ActionDock>
          {s.error && step !== 'otp' && !s.sheet ? (
            <p role="alert" className={`${smallText} mb-2 font-semibold text-alert-700`}>
              {s.error}
            </p>
          ) : null}
          <Button size="lg" className="w-full" disabled={primary.disabled} onClick={primary.onClick}>
            {!primary.trailing ? <PrimaryIcon aria-hidden /> : null}
            {primary.label}
            {primary.trailing ? <PrimaryIcon aria-hidden /> : null}
          </Button>
        </ActionDock>
      ) : null}

      <PaymentSheet
        open={s.sheet}
        sandbox={sandbox}
        onOpenChange={(open) => dispatch({ type: 'sheet', open })}
        amount={contract.subscription?.pricePerQuarter ?? PLAN.pricePerQuarter}
        workerName={firstName}
        method={s.method}
        onMethod={(method) => dispatch({ type: 'method', method })}
        paying={s.busy}
        error={s.sheet ? s.error : null}
        onPay={pay}
      />
    </div>
  )
}

const backClass =
  'press -mr-2 inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-lg px-2.5 text-[15px] font-semibold text-green-700 no-underline hover:bg-green-700/8 [&:lang(bn)]:text-[16px]'
