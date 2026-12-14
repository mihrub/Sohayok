'use client'

import { useEffect, useReducer, useRef } from 'react'
import Link from 'next/link'
import { ArrowLeft, Check } from 'lucide-react'
import { useRouter, useSearchParams } from 'next/navigation'
import { Logo } from '@/components/brand/Logo'
import { Headline } from '@/components/features/marketing/ui'
import { LanguageToggle } from '@/components/shell/LanguageToggle'
import { useLang } from '@/i18n/LanguageProvider'
import { ApiError, CONSENT_VERSION, ROLE_HOME, api, safeNext, type SessionView } from '@/lib/api'
import { errorText } from '@/lib/errors'
import { ConsentStep } from './ConsentStep'
import { MfaStep } from './MfaStep'
import { OtpStep } from './OtpStep'
import { PhoneStep } from './PhoneStep'
import { normalizePhone } from './phone'
import { ROLES, RoleStep, type Role } from './RoleStep'

type Step = 'phone' | 'otp' | 'role' | 'consent' | 'mfa'
const PERSON_STEPS: readonly Step[] = ['phone', 'otp', 'role', 'consent']
const ADMIN_STEPS: readonly Step[] = ['phone', 'otp', 'mfa']

type State = {
  step: Step
  phone: string
  otp: string
  mfa: string
  demoCode?: string
  /** Bumped for every code sent, so the boxes start fresh. */
  sent: number
  role: Role | null
  busy: boolean
  error?: string
  notice?: string
}
type Action =
  | { type: 'busy' }
  | { type: 'failed'; error: string; clear?: boolean }
  | { type: 'codeSent'; phone: string; demoCode?: string; resent: boolean }
  | { type: 'otpChanged'; otp: string }
  | { type: 'mfaChanged'; mfa: string }
  | { type: 'step'; step: Step }
  | { type: 'roleSelected'; role: Role }
  | { type: 'startOver' }

function reducer(state: State, action: Action): State {
  switch (action.type) {
    case 'busy':
      return { ...state, busy: true, error: undefined, notice: undefined }
    case 'failed':
      return { ...state, busy: false, error: action.error, ...(action.clear ? { otp: '', mfa: '' } : {}) }
    case 'codeSent':
      return {
        ...state,
        step: 'otp',
        phone: action.phone,
        otp: '',
        demoCode: action.demoCode,
        sent: state.sent + 1,
        busy: false,
        notice: action.resent ? 'resent' : undefined,
      }
    case 'otpChanged':
      return { ...state, otp: action.otp, error: undefined }
    case 'mfaChanged':
      return { ...state, mfa: action.mfa, error: undefined }
    case 'step':
      return { ...state, step: action.step, busy: false, error: undefined, notice: undefined }
    case 'roleSelected':
      return { ...state, role: action.role }
    case 'startOver':
      return { ...state, step: 'phone', otp: '', mfa: '', demoCode: undefined, busy: false, error: undefined, notice: undefined }
  }
}

function parseRole(value: string | null): Role | null {
  return ROLES.find((r) => r === value) ?? null
}

/** Where the server says this person stopped: a half-finished sign-up resumes there. */
function resumeAt(session: SessionView | null): Step {
  return session && session.next !== 'home' ? session.next : 'phone'
}

type Props = { session: SessionView | null; demo: boolean }

export function LoginFlow({ session, demo }: Props) {
  const { t, fmt, lang } = useLang()
  const router = useRouter()
  const params = useSearchParams()
  const next = params.get('next')
  const [state, dispatch] = useReducer(reducer, {
    step: resumeAt(session),
    phone: normalizePhone(params.get('phone') ?? ''),
    otp: '',
    mfa: '',
    sent: 0,
    role: parseRole(params.get('role')),
    busy: false,
  })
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

  const fail = (err: unknown, clear = false) => dispatch({ type: 'failed', error: errorText(err, t, lang), clear })

  /** Follow the server's answer: the next step, or home with a full page load so every page sees the new session. */
  const advance = (s: SessionView) => {
    if (s.next !== 'home' || !s.user.role) return dispatch({ type: 'step', step: s.next === 'home' ? 'role' : s.next })
    window.location.assign(safeNext(next, s.user.role) ?? ROLE_HOME[s.user.role])
  }

  const sendCode = async (phone: string, resent = false) => {
    dispatch({ type: 'busy' })
    try {
      const r = await api.post<{ demoCode?: string }>('/auth/otp/request', { phone: normalizePhone(phone) })
      dispatch({ type: 'codeSent', phone: normalizePhone(phone), demoCode: r.demoCode, resent })
    } catch (err) {
      fail(err)
    }
  }

  const verifyCode = async () => {
    dispatch({ type: 'busy' })
    try {
      advance(await api.post<SessionView>('/auth/otp/verify', { phone: state.phone, code: state.otp }))
    } catch (err) {
      if (err instanceof ApiError && err.code === 'otp_invalid') dispatch({ type: 'failed', error: l.otp.wrong, clear: true })
      else fail(err, true)
    }
  }

  const chooseRole = async () => {
    if (!state.role) return
    dispatch({ type: 'busy' })
    try {
      advance(await api.post<SessionView>('/auth/role', { role: state.role }))
    } catch (err) {
      fail(err)
    }
  }

  const agree = async () => {
    dispatch({ type: 'busy' })
    try {
      advance(await api.post<SessionView>('/auth/consent', { version: CONSENT_VERSION, language: lang }))
    } catch (err) {
      fail(err)
    }
  }

  const verifyMfa = async () => {
    dispatch({ type: 'busy' })
    try {
      advance(await api.post<SessionView>('/auth/mfa/verify', { code: state.mfa }))
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) dispatch({ type: 'failed', error: l.mfa.wrong, clear: true })
      else fail(err, true)
    }
  }

  /** Signs out of the half-made session and returns to the phone step. */
  const startOver = async () => {
    dispatch({ type: 'busy' })
    await api.post('/auth/logout').catch(() => undefined)
    dispatch({ type: 'startOver' })
  }

  const decline = async () => {
    await api.post('/auth/logout').catch(() => undefined)
    router.push('/')
  }

  const steps = state.step === 'mfa' ? ADMIN_STEPS : PERSON_STEPS
  const index = steps.indexOf(state.step)
  const titles: Record<Step, string> = { phone: l.phone.title, otp: l.otp.title, role: l.role.title, consent: l.consent.title, mfa: l.mfa.title }
  // Someone already logged in (for example sent here from another side's page) can go straight home.
  const signedIn = session?.next === 'home' && session.user.role && state.step === 'phone' ? session : null
  // The role a half-finished sign-up already chose, so the consent text fits it.
  const consentRole: Role = session?.user.role === 'worker' || state.role === 'worker' ? 'worker' : 'household'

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
        {/* Desktop: the pitch and the steps beside the card, so the screen reads as a place, not a popup */}
        <div className="hidden content-center gap-10 lg:grid">
          <Headline as="p" text={t.shell.tagline} tone="teal" size="statement" className="max-w-[14ch] [&:lang(bn)]:max-w-[15ch]" />
          <ol aria-label={l.title} className="grid max-w-[26rem] border-t border-paper/25">
            {steps.map((st, i) => {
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
                  {titles[st]}
                </li>
              )
            })}
          </ol>
        </div>

        <div>
          <div className="rounded-[22px] bg-paper-light p-5 text-ink shadow-device md:p-8">
            <div className="flex min-h-11 items-center justify-between gap-3">
              <p className="tabular text-sm font-semibold text-green-700">
                {l.step.replace('{n}', fmt.num(index + 1)).replace('{total}', fmt.num(steps.length))}
              </p>
              {state.step === 'role' || state.step === 'consent' || state.step === 'mfa' ? (
                <button
                  type="button"
                  onClick={startOver}
                  disabled={state.busy}
                  className="press -mr-2 inline-flex min-h-11 items-center gap-1 rounded-lg px-2 text-sm font-semibold text-green-700"
                >
                  <ArrowLeft aria-hidden className="size-4" />
                  {l.otp.change}
                </button>
              ) : null}
            </div>
            <h1 ref={headingRef} tabIndex={-1} className="mb-5 text-[1.9rem] leading-tight font-bold tracking-[-0.03em] outline-none [&:lang(bn)]:tracking-normal">
              {titles[state.step]}
            </h1>

            {signedIn?.user.role ? (
              <p className="mb-5 rounded-xl border border-tin-300 bg-tin px-4 py-3 text-[15px] leading-snug">
                {l.signedInAs.replace('{phone}', signedIn.user.phoneMasked)}{' '}
                <a href={ROLE_HOME[signedIn.user.role]} className="font-semibold text-green-700">
                  {l.goHome}
                </a>
              </p>
            ) : null}

            {state.step === 'phone' ? <PhoneStep initial={state.phone} busy={state.busy} error={state.error} onSubmit={(phone) => sendCode(phone)} /> : null}
            {state.step === 'otp' ? (
              <OtpStep
                key={state.sent}
                phone={state.phone}
                otp={state.otp}
                demoCode={state.demoCode}
                busy={state.busy}
                error={state.error}
                notice={state.notice === 'resent' ? l.otp.resent : undefined}
                onChange={(otp) => dispatch({ type: 'otpChanged', otp })}
                onVerify={verifyCode}
                onResend={() => sendCode(state.phone, true)}
                onChangeNumber={() => dispatch({ type: 'startOver' })}
              />
            ) : null}
            {state.step === 'role' ? (
              <>
                <RoleStep role={state.role} busy={state.busy} onSelect={(role) => dispatch({ type: 'roleSelected', role })} onContinue={chooseRole} />
                {state.error ? (
                  <p role="alert" className="mt-4 text-sm font-medium text-alert-700">
                    {state.error}
                  </p>
                ) : null}
              </>
            ) : null}
            {state.step === 'consent' ? <ConsentStep role={consentRole} busy={state.busy} error={state.error} onAgree={agree} onDecline={decline} /> : null}
            {state.step === 'mfa' ? (
              <MfaStep code={state.mfa} busy={state.busy} error={state.error} onChange={(mfa) => dispatch({ type: 'mfaChanged', mfa })} onVerify={verifyMfa} />
            ) : null}
          </div>
          {demo ? <p className="mt-4 text-center text-[13px] leading-snug text-tin/80">{l.demoNote}</p> : null}
        </div>
      </main>
    </div>
  )
}
