'use client'

import Link from 'next/link'
import { useEffect, useMemo, useReducer, useRef, type CSSProperties } from 'react'
import { ArrowLeft, ArrowRight, CalendarCheck, House, KeyRound, LoaderCircle, PenLine, Wallet } from 'lucide-react'
import { fill } from '@/components/features/landing/parts'
import { Button } from '@/components/ui/Button'
import { DEMO_OTP, OTP_LENGTH } from '@/components/ui/OtpInput'
import { getContract, getFairWage, getPlans } from '@/data'
import { useLang } from '@/i18n/LanguageProvider'
import { useStoredBooking } from '@/components/features/booking/booking'
import { ActionDock, ScreenHeading, screenRoot } from '@/components/features/booking/parts'
import { ContractTerms } from './ContractTerms'
import { PAY_MS, PaymentSheet, type PayMethod } from './PaymentSheet'
import { Confirmed, OtpPanel, PlanStep, WorkerSign } from './Steps'
import { checkWage } from './WageEditor'

const STEPS = ['terms', 'otp', 'worker', 'pay'] as const
type Step = (typeof STEPS)[number] | 'done'
/** The worker's acceptance is simulated: about a second after the household signs. */
const WORKER_MS = 1000
const PLAN = getPlans()[0]

type State = {
  step: Step
  dir: 1 | -1
  /** The wage as typed (ASCII digits); null until the person edits it, so it follows the booking. */
  wage: string | null
  otp: string
  otpWrong: boolean
  otpStatus: 'waiting' | 'filled' | 'idle'
  accepted: boolean
  sheet: boolean
  method: PayMethod | null
  paying: boolean
}

type Action =
  | { type: 'wage'; text: string }
  | { type: 'toOtp' }
  | { type: 'otp'; otp: string }
  | { type: 'autofill'; filled: boolean }
  | { type: 'sign' }
  | { type: 'accepted' }
  | { type: 'toPay' }
  | { type: 'sheet'; open: boolean }
  | { type: 'method'; method: PayMethod }
  | { type: 'pay' }
  | { type: 'paid' }
  | { type: 'back' }

const INITIAL: State = {
  step: 'terms',
  dir: 1,
  wage: null,
  otp: '',
  otpWrong: false,
  otpStatus: 'waiting',
  accepted: false,
  sheet: false,
  method: null,
  paying: false,
}

function reducer(s: State, a: Action): State {
  switch (a.type) {
    case 'wage':
      return { ...s, wage: a.text }
    case 'toOtp':
      return { ...s, step: 'otp', dir: 1, otp: '', otpWrong: false, otpStatus: 'waiting' }
    case 'otp':
      return { ...s, otp: a.otp, otpWrong: false }
    case 'autofill':
      return { ...s, otpStatus: a.filled ? 'filled' : 'idle' }
    case 'sign':
      if (s.otp !== DEMO_OTP) return { ...s, otpWrong: true }
      return { ...s, step: 'worker', dir: 1, accepted: false }
    case 'accepted':
      return { ...s, accepted: true }
    case 'toPay':
      return { ...s, step: 'pay', dir: 1 }
    case 'sheet':
      return s.paying ? s : { ...s, sheet: a.open }
    case 'method':
      return { ...s, method: a.method }
    case 'pay':
      return s.method ? { ...s, paying: true } : s
    case 'paid':
      return { ...s, paying: false, sheet: false, step: 'done', dir: 1 }
    case 'back':
      return s.step === 'otp' ? { ...s, step: 'terms', dir: -1 } : s
  }
}

export function ContractFlow({ workerId }: { workerId: string }) {
  const { t, pick, fmt } = useLang()
  const c = t.contract
  const booking = useStoredBooking()
  const contract = useMemo(() => getContract(workerId, booking), [workerId, booking])
  const est = useMemo(() => getFairWage(booking), [booking])
  const [s, dispatch] = useReducer(reducer, INITIAL)
  const headingRef = useRef<HTMLHeadingElement>(null)
  const first = useRef(true)

  const wageText = s.wage ?? String(contract.wage)
  const wage = wageText === '' ? NaN : Number(wageText)
  const wageOk = checkWage(wage, est) === 'ok'
  const firstName = pick(contract.worker.name).split(' ')[0]
  const index = s.step === 'done' ? STEPS.length : STEPS.indexOf(s.step)

  // Simulated waits run from here, so leaving the screen cancels them.
  useEffect(() => {
    if (s.step !== 'worker' || s.accepted) return
    const id = window.setTimeout(() => dispatch({ type: 'accepted' }), WORKER_MS)
    return () => window.clearTimeout(id)
  }, [s.step, s.accepted])
  useEffect(() => {
    if (!s.paying) return
    const id = window.setTimeout(() => dispatch({ type: 'paid' }), PAY_MS)
    return () => window.clearTimeout(id)
  }, [s.paying])

  // A new step starts at the top, with focus on its heading (not on first load).
  useEffect(() => {
    if (first.current) {
      first.current = false
      return
    }
    window.scrollTo({ top: 0 })
    headingRef.current?.focus({ preventScroll: true })
  }, [s.step])

  const titles = {
    terms: { title: c.terms.title, body: c.terms.body },
    otp: { title: c.otp.title, body: c.otp.body },
    worker: { title: c.worker.title, body: '' },
    pay: { title: c.pay.title, body: c.pay.body },
  }

  type Primary = { label: string; onClick?: () => void; disabled?: boolean; icon?: typeof ArrowRight; busy?: boolean; trailing?: boolean }
  const primary: Primary | null = (() => {
    switch (s.step) {
      case 'terms':
        return { label: c.terms.accept, icon: KeyRound, disabled: !wageOk, onClick: () => dispatch({ type: 'toOtp' }) }
      case 'otp':
        return { label: c.otp.confirm, icon: PenLine, disabled: s.otp.length < OTP_LENGTH, onClick: () => dispatch({ type: 'sign' }) }
      case 'worker':
        return s.accepted
          ? { label: c.worker.continue, icon: ArrowRight, trailing: true, onClick: () => dispatch({ type: 'toPay' }) }
          : { label: c.worker.waiting, icon: LoaderCircle, busy: true, disabled: true }
      case 'pay':
        return { label: c.pay.choose, icon: Wallet, onClick: () => dispatch({ type: 'sheet', open: true }) }
      default:
        return null
    }
  })()
  const PrimaryIcon = primary?.icon ?? KeyRound

  if (s.step === 'done' && s.method) {
    return (
      <div className={`${screenRoot} app-single gap-5`}>
        <div data-reveal className="step-in grid gap-3" style={{ '--step-dir': 1 } as CSSProperties}>
          <Confirmed contract={contract} wage={wage} method={s.method} headingRef={headingRef} />
          <Button href="/app" variant="ghost" className="w-full text-green-700">
            <House aria-hidden />
            {c.done.home}
          </Button>
        </div>
        <ActionDock>
          <Button href="/app/attendance" size="lg" className="w-full">
            <CalendarCheck aria-hidden />
            {c.done.attendance}
          </Button>
        </ActionDock>
      </div>
    )
  }

  const step = s.step as (typeof STEPS)[number]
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
            <Link href="/app/matches" className={backClass}>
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
          <ContractTerms
            contract={contract}
            est={est}
            hours={Math.min(12, Math.max(1, booking.hoursPerDay))}
            wageText={wageText}
            onWageText={(text) => dispatch({ type: 'wage', text })}
          />
        ) : null}
        {step === 'otp' ? (
          <OtpPanel
            contract={contract}
            wage={wage}
            otp={s.otp}
            onOtp={(otp) => dispatch({ type: 'otp', otp })}
            wrong={s.otpWrong}
            status={s.otpStatus}
            onAutofill={(filled) => dispatch({ type: 'autofill', filled })}
          />
        ) : null}
        {step === 'worker' ? <WorkerSign contract={contract} accepted={s.accepted} ms={WORKER_MS} /> : null}
        {step === 'pay' ? <PlanStep /> : null}
      </div>

      {primary ? (
        <ActionDock>
          <Button size="lg" className="w-full" disabled={primary.disabled} onClick={primary.onClick}>
            {!primary.trailing ? <PrimaryIcon aria-hidden className={primary.busy ? 'animate-spin' : undefined} /> : null}
            {primary.label}
            {primary.trailing ? <PrimaryIcon aria-hidden /> : null}
          </Button>
        </ActionDock>
      ) : null}

      <PaymentSheet
        open={s.sheet}
        onOpenChange={(open) => dispatch({ type: 'sheet', open })}
        amount={PLAN.pricePerQuarter}
        workerName={firstName}
        method={s.method}
        onMethod={(method) => dispatch({ type: 'method', method })}
        paying={s.paying}
        onPay={() => dispatch({ type: 'pay' })}
      />
    </div>
  )
}

const backClass =
  'press -mr-2 inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-lg px-2.5 text-[15px] font-semibold text-green-700 no-underline hover:bg-green-700/8 [&:lang(bn)]:text-[16px]'
