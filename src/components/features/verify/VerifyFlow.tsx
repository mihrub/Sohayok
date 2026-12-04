'use client'

import { useEffect, useReducer, useRef, type CSSProperties } from 'react'
import Link from 'next/link'
import {
  ArrowLeft, ArrowRight, Camera, ContactRound, FileScan, IdCard, Mic, Printer, QrCode, ScanFace, ShieldCheck,
  UserCheck, type LucideIcon,
} from 'lucide-react'
import { fill, digits } from '@/components/features/landing/parts'
import { Button } from '@/components/ui/Button'
import { useLang } from '@/i18n/LanguageProvider'
import { EMPTY, heard, shown, typed, useVoice, type Spoken } from '@/components/features/join/voice'
import { StepIntro } from './parts'
import {
  BadgeStep, ChecksStep, CONTACT_KEYS, ContactNote, ContactStep, DocumentStep, ExtrasStep, FaceStep, GatePass, Ladder, OcrStep,
  PoliceStep,
  SelfieStep, type ContactKey, type DocType, type StepState,
} from './Steps'
import { CONTACT_PHONE, SUBJECT } from './subject'

const STEPS = ['document', 'selfie', 'contact', 'ocr', 'face', 'checks', 'extras', 'badge', 'gatepass', 'police'] as const
type StepId = (typeof STEPS)[number]
const LAST = STEPS.length - 1

/** Steps whose check starts by itself when the step opens. */
const AUTO: StepId[] = ['ocr', 'face', 'checks']
/** Simulated waits, each at most 1200ms. */
const WAIT: Record<'document' | 'selfie' | 'ocr' | 'face' | 'extras', number> = {
  document: 1200,
  selfie: 1200,
  ocr: 1000,
  face: 1100,
  extras: 900,
}
/** Tamper, NID database, age, duplicate. */
const CHECK_WAITS = [700, 1000, 600, 900] as const
/** Selfie: the eyes close and open twice inside the selfie wait. */
const BLINK_AT = [
  { at: 300, closed: true },
  { at: 420, closed: false },
  { at: 760, closed: true },
  { at: 880, closed: false },
] as const

type State = {
  step: number
  /** 1 when moving forward, -1 when going back: the side the next step slides in from. */
  dir: 1 | -1
  working: boolean
  done: boolean[]
  docType: DocType
  blinks: number
  eyesClosed: boolean
  contact: Record<ContactKey, Spoken>
  checks: number
}

type Action =
  | { type: 'start' }
  | { type: 'finish' }
  | { type: 'blink'; closed: boolean }
  | { type: 'check' }
  | { type: 'next' }
  | { type: 'back' }
  | { type: 'docType'; docType: DocType }
  | { type: 'contactHeard'; key: ContactKey }
  | { type: 'contactTyped'; key: ContactKey; text: string }

const INITIAL: State = {
  step: 0,
  dir: 1,
  working: false,
  done: STEPS.map(() => false),
  docType: 'smart',
  blinks: 0,
  eyesClosed: false,
  contact: { name: EMPTY, relation: EMPTY, phone: EMPTY },
  checks: 0,
}

const markDone = (done: boolean[], i: number) => done.map((d, j) => (j === i ? true : d))

function reducer(s: State, a: Action): State {
  const id = STEPS[s.step]
  switch (a.type) {
    case 'start':
      return { ...s, working: true, ...(id === 'selfie' ? { blinks: 0, eyesClosed: false } : {}) }
    case 'finish':
      return { ...s, working: false, eyesClosed: false, done: markDone(s.done, s.step) }
    case 'blink':
      return { ...s, eyesClosed: a.closed, blinks: a.closed ? s.blinks : s.blinks + 1 }
    case 'check': {
      const checks = s.checks + 1
      return checks >= CHECK_WAITS.length
        ? { ...s, checks, working: false, done: markDone(s.done, s.step) }
        : { ...s, checks }
    }
    case 'next': {
      if (s.step >= LAST) return s
      const step = s.step + 1
      const auto = AUTO.includes(STEPS[step]) && !s.done[step]
      return { ...s, step, dir: 1, working: auto, ...(STEPS[step] === 'checks' && auto ? { checks: 0 } : {}) }
    }
    case 'back':
      return s.step > 0 ? { ...s, step: s.step - 1, dir: -1, working: false } : s
    case 'docType':
      // A different document needs a new photo.
      return a.docType === s.docType ? s : { ...s, docType: a.docType, done: s.done.map((d, j) => (j === 0 ? false : d)) }
    case 'contactHeard':
      return { ...s, contact: { ...s.contact, [a.key]: heard } }
    case 'contactTyped':
      return { ...s, contact: { ...s.contact, [a.key]: typed(a.text) } }
  }
}

const ICONS: Record<StepId, LucideIcon> = {
  document: IdCard,
  selfie: Camera,
  contact: ContactRound,
  ocr: FileScan,
  face: ScanFace,
  checks: ShieldCheck,
  extras: UserCheck,
  badge: ShieldCheck,
  gatepass: QrCode,
  police: Printer,
}

export function VerifyFlow() {
  const { t, lang, pick, fmt } = useLang()
  const v = t.verify
  const [s, dispatch] = useReducer(reducer, INITIAL)
  const headingRef = useRef<HTMLHeadingElement>(null)
  const first = useRef(true)
  const id = STEPS[s.step]
  const done = s.done[s.step]

  // Every simulated wait runs from here, so leaving a step cancels it.
  useEffect(() => {
    if (!s.working) return
    if (id === 'checks') {
      if (s.checks >= CHECK_WAITS.length) return
      const timer = window.setTimeout(() => dispatch({ type: 'check' }), CHECK_WAITS[s.checks])
      return () => window.clearTimeout(timer)
    }
    if (id !== 'document' && id !== 'selfie' && id !== 'ocr' && id !== 'face' && id !== 'extras') return
    const timers = [window.setTimeout(() => dispatch({ type: 'finish' }), WAIT[id])]
    if (id === 'selfie') {
      for (const b of BLINK_AT) timers.push(window.setTimeout(() => dispatch({ type: 'blink', closed: b.closed }), b.at))
    }
    return () => timers.forEach((x) => window.clearTimeout(x))
  }, [s.working, id, s.checks])

  // A new step starts at the top, with focus on its heading (not on first load).
  useEffect(() => {
    if (first.current) {
      first.current = false
      return
    }
    window.scrollTo({ top: 0 })
    headingRef.current?.focus({ preventScroll: true })
  }, [s.step])

  const voice = useVoice<ContactKey | 'all'>((key) => {
    for (const k of key === 'all' ? CONTACT_KEYS : [key]) dispatch({ type: 'contactHeard', key: k })
  })
  const contactVoice: Record<ContactKey, string> = {
    name: pick(SUBJECT.father),
    relation: v.contact.relationValue,
    phone: digits(CONTACT_PHONE, lang),
  }
  const contactValues = Object.fromEntries(CONTACT_KEYS.map((k) => [k, shown(s.contact[k], contactVoice[k])])) as Record<ContactKey, string>
  const contactFilled = CONTACT_KEYS.every((k) => contactValues[k].trim().length > 0)

  const referenceAdded = s.done[STEPS.indexOf('extras')]
  const badge = referenceAdded ? 'silver' : 'bronze'
  const state: StepState = s.working ? 'running' : done ? 'done' : 'idle'

  const next = { label: v.continue, icon: ArrowRight, trailing: true, onClick: () => dispatch({ type: 'next' }) }
  const start = () => dispatch({ type: 'start' })
  type Primary = { label: string; icon?: LucideIcon; trailing?: boolean; onClick?: () => void; disabled?: boolean }
  const primary: Primary = (() => {
    if (s.working) return { label: v.wait, disabled: true }
    switch (id) {
      case 'document':
        return done ? next : { label: v.document.capture, icon: Camera, onClick: start }
      case 'selfie':
        return done ? next : { label: v.selfie.capture, icon: ScanFace, onClick: start }
      case 'contact':
        if (contactFilled) return next
        return voice.listening ? { label: v.contact.working, icon: Mic, disabled: true } : { label: v.contact.fill, icon: Mic, onClick: () => voice.listen('all') }
      case 'extras':
        return done ? next : { label: v.extras.add, icon: UserCheck, onClick: start }
      case 'badge':
        return { label: v.badge.cta, icon: QrCode, onClick: next.onClick }
      case 'gatepass':
        return { label: v.gatepass.cta, icon: ArrowRight, trailing: true, onClick: next.onClick }
      case 'police':
        return { label: v.police.download, icon: Printer, onClick: () => window.print() }
      default:
        return next
    }
  })()

  const count = fill(v.step, { n: fmt.num(s.step + 1), total: fmt.num(STEPS.length) })
  const short = v[id].short
  const intro = id === 'badge' ? null : (
    <StepIntro
      icon={ICONS[id]}
      title={v[id].title}
      body={v[id].body}
      headingRef={headingRef}
    />
  )
  const PrimaryIcon = primary.icon

  return (
    <div className="app-screen app-single grid gap-5">
      <div className="grid gap-2.5">
        <div className="flex min-h-11 items-center justify-between gap-3">
          <p data-testid="verify-step-count" className="tabular min-w-0 text-[15px] leading-snug font-bold text-green-700 [&:lang(bn)]:text-[16px]">
            {count}
            <span className="font-semibold text-ink-muted"> · {short}</span>
          </p>
          {s.step === 0 ? (
            <Link href="/partner/join" className={backClass}>
              <ArrowLeft aria-hidden className="size-[18px]" />
              {v.backToJoin}
            </Link>
          ) : (
            <button type="button" onClick={() => dispatch({ type: 'back' })} className={backClass}>
              <ArrowLeft aria-hidden className="size-[18px]" />
              {t.common.verbs.back}
            </button>
          )}
        </div>
        <div
          role="progressbar"
          aria-label={v.progress}
          aria-valuemin={1}
          aria-valuemax={STEPS.length}
          aria-valuenow={s.step + 1}
          aria-valuetext={`${count}: ${short}`}
          className="grid grid-flow-col gap-1"
        >
          {STEPS.map((step, i) => (
            <span
              key={step}
              className={`h-1.5 rounded-full transition-colors duration-200 ease-out ${
                i < s.step ? 'bg-green-700' : i === s.step ? 'bg-marigold' : 'bg-tin-300'
              }`}
            />
          ))}
        </div>
      </div>

      <div
        key={s.step}
        data-reveal
        className="step-in grid gap-5"
        style={{ '--step-dir': s.dir } as CSSProperties}
      >
        {intro}

        {id === 'document' ? (
          <DocumentStep docType={s.docType} onDocType={(d) => dispatch({ type: 'docType', docType: d })} state={state} ms={WAIT.document} />
        ) : null}
        {id === 'selfie' ? <SelfieStep state={state} blinks={s.blinks} eyesClosed={s.eyesClosed} ms={WAIT.selfie} /> : null}
        {id === 'contact' ? (
          <ContactStep
            values={contactValues}
            listening={voice.listening}
            onListen={(k) => voice.listen(k)}
            onType={(k, text) => dispatch({ type: 'contactTyped', key: k, text })}
          />
        ) : null}
        {id === 'ocr' ? <OcrStep state={state} ms={WAIT.ocr} /> : null}
        {id === 'face' ? <FaceStep state={state} ms={WAIT.face} /> : null}
        {id === 'checks' ? <ChecksStep completed={s.checks} running={s.working} waits={CHECK_WAITS} /> : null}
        {id === 'extras' ? <ExtrasStep state={state} ms={WAIT.extras} /> : null}
        {id === 'badge' ? <BadgeStep badge={badge} headingRef={headingRef} /> : null}
        {id === 'gatepass' ? <GatePass badge={badge} /> : null}
        {id === 'police' ? (
          <PoliceStep
            badge={badge}
            contact={`${contactValues.name || pick(SUBJECT.father)} (${contactValues.relation || v.contact.relationValue}), ${(contactValues.phone || digits(CONTACT_PHONE, lang)).replace(/-/g, '\u2011')}`}
          />
        ) : null}

        <div className="grid gap-2">
          <Button
            data-testid="verify-primary"
            size="lg"
            className="w-full"
            disabled={primary.disabled}
            onClick={primary.onClick}
          >
            {PrimaryIcon && !primary.trailing ? <PrimaryIcon aria-hidden /> : null}
            {primary.label}
            {PrimaryIcon && primary.trailing ? <PrimaryIcon aria-hidden /> : null}
          </Button>
          {id === 'contact' ? <ContactNote /> : null}
          {id === 'extras' && !done && !s.working ? (
            <Button variant="ghost" className="w-full text-green-700" onClick={() => dispatch({ type: 'next' })}>
              {v.extras.skip}
            </Button>
          ) : null}
          {id === 'police' ? (
            <Button variant="ghost" href="/partner" className="w-full text-green-700">
              {v.police.home}
              <ArrowRight aria-hidden />
            </Button>
          ) : null}
        </div>
        {id === 'extras' ? <Ladder current={badge} /> : null}
      </div>
    </div>
  )
}

const backClass =
  'press -mr-2 inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-lg px-2.5 text-[15px] font-semibold text-green-700 no-underline hover:bg-green-700/8 [&:lang(bn)]:text-[16px]'
