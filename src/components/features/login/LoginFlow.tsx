'use client'

import { useEffect, useReducer, useRef } from 'react'
import Link from 'next/link'
import { ArrowLeft } from 'lucide-react'
import { useRouter, useSearchParams } from 'next/navigation'
import { Check } from 'lucide-react'
import { Logo } from '@/components/brand/Logo'
import { Headline } from '@/components/features/marketing/ui'
import { LanguageToggle } from '@/components/shell/LanguageToggle'
import { useLang } from '@/i18n/LanguageProvider'
import { ConsentStep } from './ConsentStep'
import { OtpStep } from './OtpStep'
import { PhoneStep } from './PhoneStep'
import { normalizePhone } from './phone'
import { ROLES, ROLE_HOME, RoleStep, type Role } from './RoleStep'

type Step = 'phone' | 'otp' | 'role' | 'consent'
const STEPS: readonly Step[] = ['phone', 'otp', 'role', 'consent']

type State = { step: Step; phone: string; otp: string; role: Role | null }
type Action =
  | { type: 'phoneSubmitted'; phone: string }
  | { type: 'otpChanged'; otp: string }
  | { type: 'otpVerified' }
  | { type: 'roleSelected'; role: Role }
  | { type: 'roleConfirmed' }
  | { type: 'changeNumber' }
  | { type: 'back' }

function reducer(state: State, action: Action): State {
  switch (action.type) {
    case 'phoneSubmitted':
      return { ...state, step: 'otp', phone: normalizePhone(action.phone), otp: '' }
    case 'otpChanged':
      return { ...state, otp: action.otp }
    case 'otpVerified':
      return state.step === 'otp' ? { ...state, step: 'role' } : state
    case 'roleSelected':
      return { ...state, role: action.role }
    case 'roleConfirmed':
      return state.role ? { ...state, step: 'consent' } : state
    case 'changeNumber':
      return { ...state, step: 'phone', otp: '' }
    case 'back':
      return state.step === 'role'
        ? { ...state, step: 'otp' }
        : state.step === 'consent'
          ? { ...state, step: 'role' }
          : state
  }
}

function parseRole(value: string | null): Role | null {
  return ROLES.find((r) => r === value) ?? null
}

export function LoginFlow() {
  const { t, fmt } = useLang()
  const router = useRouter()
  const params = useSearchParams()
  const [state, dispatch] = useReducer(reducer, { step: 'phone', phone: '', otp: '', role: parseRole(params.get('role')) })
  const headingRef = useRef<HTMLHeadingElement>(null)
  const first = useRef(true)
  const l = t.login

  // Move focus to the new step's heading, but not on first load.
  useEffect(() => {
    if (first.current) {
      first.current = false
      return
    }
    headingRef.current?.focus()
  }, [state.step])

  const index = STEPS.indexOf(state.step)
  const title = { phone: l.phone.title, otp: l.otp.title, role: l.role.title, consent: l.consent.title }[state.step]

  return (
    <div className="surface-dark flex min-h-dvh flex-col bg-teal px-4 pt-3 pb-32 text-paper md:pb-10">
      <header className="mx-auto flex w-full max-w-md items-center justify-between gap-3 border-b border-paper/30 pb-3 lg:max-w-[1180px] lg:pt-4 lg:pb-5">
        <Link href="/" aria-label={t.common.brand} className="press inline-block rounded-md no-underline">
          <Logo size="md" tone="green" />
        </Link>
        <LanguageToggle />
      </header>

      <main
        id="content"
        className="mx-auto flex w-full max-w-md flex-1 flex-col justify-start py-4 md:justify-center md:py-6 lg:grid lg:max-w-[1180px] lg:grid-cols-[minmax(0,1fr)_minmax(0,30rem)] lg:items-center lg:gap-[8%] lg:py-12"
      >
        {/* Desktop: the pitch and the four steps beside the card, so the screen reads as a place, not a popup */}
        <div className="hidden content-center gap-10 lg:grid">
          <Headline as="p" text={t.shell.tagline} tone="teal" size="statement" className="max-w-[14ch] [&:lang(bn)]:max-w-[15ch]" />
          <ol aria-label={l.title} className="grid max-w-[26rem] border-t border-paper/25">
            {STEPS.map((st, i) => {
              const done = i < index
              const current = i === index
              return (
                <li
                  key={st}
                  aria-current={current ? 'step' : undefined}
                  className={`flex items-center gap-4 border-b border-paper/25 py-4 text-[17px] [&:lang(bn)]:text-[18px] ${current ? 'font-bold text-paper' : done ? 'text-mist' : 'text-paper/60'}`}
                >
                  <span
                    aria-hidden
                    className={`tabular inline-flex size-8 shrink-0 items-center justify-center rounded-full text-[14px] font-bold ${
                      current ? 'bg-peach text-teal-deep' : done ? 'bg-lime text-teal-deep' : 'border border-paper/35'
                    }`}
                  >
                    {done ? <Check className="size-4" strokeWidth={3} /> : fmt.num(i + 1)}
                  </span>
                  {{ phone: l.phone.title, otp: l.otp.title, role: l.role.title, consent: l.consent.title }[st]}
                </li>
              )
            })}
          </ol>
        </div>

        <div>
        <div className="rounded-[22px] bg-paper-light p-5 text-ink shadow-device md:p-8">
          <div className="flex min-h-11 items-center justify-between gap-3">
            <p className="tabular text-sm font-semibold text-green-700">
              {l.step.replace('{n}', fmt.num(index + 1)).replace('{total}', fmt.num(STEPS.length))}
            </p>
            {state.step === 'role' || state.step === 'consent' ? (
              <button
                type="button"
                onClick={() => dispatch({ type: 'back' })}
                className="press -mr-2 inline-flex min-h-11 items-center gap-1 rounded-lg px-2 text-sm font-semibold text-green-700"
              >
                <ArrowLeft aria-hidden className="size-4" />
                {t.common.verbs.back}
              </button>
            ) : null}
          </div>
          <h1 ref={headingRef} tabIndex={-1} className="mb-5 text-[1.9rem] leading-tight font-bold tracking-[-0.03em] outline-none [&:lang(bn)]:tracking-normal">
            {title}
          </h1>

          {state.step === 'phone' ? (
            <PhoneStep initial={state.phone} onSubmit={(phone) => dispatch({ type: 'phoneSubmitted', phone })} />
          ) : null}
          {state.step === 'otp' ? (
            <OtpStep
              phone={state.phone}
              otp={state.otp}
              onChange={(otp) => dispatch({ type: 'otpChanged', otp })}
              onVerify={() => dispatch({ type: 'otpVerified' })}
              onChangeNumber={() => dispatch({ type: 'changeNumber' })}
            />
          ) : null}
          {state.step === 'role' ? (
            <RoleStep
              role={state.role}
              onSelect={(role) => dispatch({ type: 'roleSelected', role })}
              onContinue={() => dispatch({ type: 'roleConfirmed' })}
            />
          ) : null}
          {state.step === 'consent' && state.role ? (
            <ConsentStep
              role={state.role}
              onAgree={() => router.push(ROLE_HOME[state.role as Role])}
              onDecline={() => router.push('/')}
            />
          ) : null}
        </div>
        <p className="mt-4 text-center text-[13px] leading-snug text-tin/80">{l.demoNote}</p>
        </div>
      </main>
    </div>
  )
}
