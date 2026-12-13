'use client'

import { useEffect, useRef, useState, type CSSProperties } from 'react'
import Link from 'next/link'
import { toast } from 'sonner'
import {
  ArrowLeft, ArrowRight, Camera, ContactRound, FileScan, House, IdCard, ImageUp, Mic, Printer, QrCode, RefreshCw, ScanFace, Send,
  ShieldCheck, UserCheck, type LucideIcon,
} from 'lucide-react'
import { digits, fill } from '@/components/features/landing/parts'
import { EMPTY, heard, shown, typed, useVoice, type Spoken } from '@/components/features/join/voice'
import { Button } from '@/components/ui/Button'
import { useLang } from '@/i18n/LanguageProvider'
import { toAsciiDigits } from '@/i18n/format'
import { api, ApiError } from '@/lib/api'
import { errorText } from '@/lib/errors'
import type { GatePassView, PoliceFormView, VerificationStatus, VerificationView, WorkerMe } from '@/types/api'
import type { Badge } from '@/types/domain'
import { smallText, StepIntro } from './parts'
import { PHOTO_TYPES, PhotoError, preparePhoto, samplePhoto } from './photo'
import {
  BadgeStep, ChecksStep, CONTACT_KEYS, ContactNote, ContactStep, DETAIL_KEYS, DetailsStep, DocumentStep, ExtrasStep, FaceStep, GatePass,
  Ladder, PoliceStep, SelfieStep, type ContactKey, type DetailKey, type DocType, type ReferenceKey,
} from './Steps'

const STEPS = ['document', 'selfie', 'contact', 'ocr', 'face', 'checks', 'extras', 'badge', 'gatepass', 'police'] as const
type StepId = (typeof STEPS)[number]
const at = (id: StepId) => STEPS.indexOf(id)

const APPROVED: readonly VerificationView['status'][] = ['auto-approved', 'approved']
const IN_REVIEW: readonly VerificationView['status'][] = ['needs-review', 'blocked-review']

/** What the simulated voice "hears" for the contact, like the join form's sample answer. */
const CONTACT_SAMPLE = {
  name: { bn: 'আব্দুল জব্বার', en: 'Abdul Jabbar' },
  relation: { bn: 'বাবা', en: 'Father' },
  phone: '01710000090',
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

/** The API's rule: a Bangladesh mobile number, 01 then 3-9, 11 digits. */
function validPhone(input: string): boolean {
  let p = toAsciiDigits(input).replace(/[\s\-().]/g, '')
  if (p.startsWith('+880')) p = `0${p.slice(4)}`
  else if (p.startsWith('880') && p.length === 13) p = `0${p.slice(3)}`
  return /^01[3-9]\d{8}$/.test(p)
}

/** Where to open: a finished check shows the badge, one with a reviewer shows the checks. */
function startStep(status: VerificationStatus): number {
  const c = status.case
  if (!c || c.status === 'rejected') return 0
  if (IN_REVIEW.includes(c.status)) return at('checks')
  return status.badge ? at('badge') : at('checks')
}

type Photo = { file: File; url: string }
type Primary = { label: string; icon?: LucideIcon; trailing?: boolean; onClick?: () => void; href?: string; disabled?: boolean }

type Props = {
  me: WorkerMe
  /** Her latest ID check and badge, from the API. */
  status: VerificationStatus
  /** Demo mode offers sample photos, for a computer without a camera. */
  demo: boolean
}

export function VerifyFlow({ me, status, demo }: Props) {
  const { t, lang, pick, fmt } = useLang()
  const v = t.verify
  const live = status.case && status.case.status !== 'rejected' ? status.case : null

  const [step, setStep] = useState(() => startStep(status))
  const [dir, setDir] = useState<1 | -1>(1)
  const [docType, setDocType] = useState<DocType>(live?.documentType ?? 'smart')
  const [doc, setDoc] = useState<Photo | null>(null)
  const [selfie, setSelfie] = useState<Photo | null>(null)
  const [contact, setContact] = useState<Record<ContactKey, Spoken>>({ name: EMPTY, relation: EMPTY, phone: EMPTY })
  const [onFile, setOnFile] = useState(me.private.emergencyContact)
  const [details, setDetails] = useState<Record<DetailKey, string>>(() => ({ name: lang === 'bn' ? me.name.bn : me.name.en, nid: '', dob: '', father: '' }))
  const [result, setResult] = useState<VerificationView | null>(live)
  const [badge, setBadge] = useState<Badge | null>(status.badge)
  const [reference, setReference] = useState<Record<ReferenceKey, string>>({ name: '', phone: '', relation: '' })
  const [referenceAt, setReferenceAt] = useState<string | null>(live?.reference ?? null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [pass, setPass] = useState<GatePassView | null>(null)
  const [passFailed, setPassFailed] = useState(false)
  const [form, setForm] = useState<PoliceFormView | null>(null)
  const [formFailed, setFormFailed] = useState(false)

  const docInput = useRef<HTMLInputElement>(null)
  const selfieInput = useRef<HTMLInputElement>(null)
  const headingRef = useRef<HTMLHeadingElement>(null)
  const first = useRef(true)
  const id = STEPS[step]
  /** Sent: the photos and card details can no longer change. */
  const sent = result !== null
  const approved = result !== null && APPROVED.includes(result.status)

  // Free each photo preview when it is replaced, and when the page closes.
  useEffect(() => () => void (doc && URL.revokeObjectURL(doc.url)), [doc])
  useEffect(() => () => void (selfie && URL.revokeObjectURL(selfie.url)), [selfie])

  // A new step starts at the top, with focus on its heading (not on first load).
  useEffect(() => {
    if (first.current) {
      first.current = false
      return
    }
    window.scrollTo({ top: 0 })
    headingRef.current?.focus({ preventScroll: true })
  }, [step])

  const voice = useVoice<ContactKey | 'all'>((key) => {
    setContact((c) => {
      const n = { ...c }
      for (const k of key === 'all' ? CONTACT_KEYS : [key]) n[k] = heard
      return n
    })
  })
  const contactVoice: Record<ContactKey, string> = {
    name: pick(CONTACT_SAMPLE.name),
    relation: pick(CONTACT_SAMPLE.relation),
    phone: digits(CONTACT_SAMPLE.phone, lang),
  }
  const contactValues = Object.fromEntries(CONTACT_KEYS.map((k) => [k, shown(contact[k], contactVoice[k])])) as Record<ContactKey, string>
  const contactFilled = CONTACT_KEYS.every((k) => contactValues[k].trim().length > 0)
  const contactEmpty = CONTACT_KEYS.every((k) => contactValues[k].trim().length === 0)

  function failText(err: unknown): string {
    if (err instanceof PhotoError) return v.errors[err.reason]
    if (err instanceof ApiError) {
      if (err.status === 413) return v.errors.tooLarge
      const known: Record<string, string> = {
        upload_too_large: v.errors.tooLarge,
        upload_type: v.errors.type,
        upload_missing: v.errors.photos,
        nid_invalid: v.errors.nid,
        dob_invalid: v.errors.dob,
        verification_pending: v.errors.pending,
        already_verified: v.errors.verified,
      }
      if (known[err.code]) return known[err.code]
    }
    return errorText(err, t, lang)
  }

  async function loadPass() {
    setPassFailed(false)
    try {
      setPass(await api.get<GatePassView>('/worker/gate-pass'))
    } catch {
      setPassFailed(true)
    }
  }

  async function loadForm() {
    setFormFailed(false)
    try {
      setForm(await api.get<PoliceFormView>('/worker/police-form'))
    } catch {
      setFormFailed(true)
    }
  }

  function go(to: number) {
    setDir(to > step ? 1 : -1)
    setStep(to)
    setError(null)
    if (STEPS[to] === 'gatepass' && !pass) void loadPass()
    if (STEPS[to] === 'police' && !form) void loadForm()
  }
  const next = () => go(step + 1)

  async function keepPhoto(kind: 'document' | 'selfie', make: () => Promise<File>) {
    setError(null)
    setBusy(true)
    try {
      const file = await make()
      const photo = { file, url: URL.createObjectURL(file) }
      if (kind === 'document') setDoc(photo)
      else setSelfie(photo)
    } catch (err) {
      setError(failText(err))
    } finally {
      setBusy(false)
    }
  }

  async function saveContact() {
    if (contactValues.name.trim().length < 2 || contactValues.relation.trim().length < 2) return setError(v.errors.missing)
    if (!validPhone(contactValues.phone)) return setError(v.errors.phone)
    setError(null)
    setBusy(true)
    try {
      const saved = await api.patch<WorkerMe>('/worker/me', {
        emergencyContact: { name: contactValues.name.trim(), relation: contactValues.relation.trim(), phone: contactValues.phone },
      })
      setOnFile(saved.private.emergencyContact)
      setContact({ name: EMPTY, relation: EMPTY, phone: EMPTY })
      toast.success(v.contact.saved)
      next()
    } catch (err) {
      setError(failText(err))
    } finally {
      setBusy(false)
    }
  }

  async function send() {
    if (!doc || !selfie) return setError(v.errors.photos)
    if (DETAIL_KEYS.some((k) => details[k].trim().length < 2)) return setError(v.errors.missing)
    const nid = toAsciiDigits(details.nid).replace(/[\s-]/g, '')
    if (!/^(\d{10}|\d{13}|\d{17})$/.test(nid)) return setError(v.errors.nid)
    if (!/^\d{4}-\d{2}-\d{2}$/.test(details.dob)) return setError(v.errors.dob)
    const body = new FormData()
    body.set('documentType', docType)
    body.set('name', details.name.trim())
    body.set('nid', nid)
    body.set('dob', details.dob)
    body.set('fatherName', details.father.trim())
    body.set('document', doc.file)
    body.set('selfie', selfie.file)
    setError(null)
    setBusy(true)
    try {
      const r = await api.post<VerificationView>('/worker/verification', body)
      if (APPROVED.includes(r.status)) {
        const now = await api.get<VerificationStatus>('/worker/verification').catch(() => null)
        setBadge(now?.badge ?? 'bronze')
      }
      setResult(r)
      go(at('face'))
    } catch (err) {
      setError(failText(err))
    } finally {
      setBusy(false)
    }
  }

  async function addReference() {
    if (reference.name.trim().length < 2 || reference.relation.trim().length < 2) return setError(v.errors.missing)
    if (!validPhone(reference.phone)) return setError(v.errors.phone)
    setError(null)
    setBusy(true)
    try {
      const now = await api.post<VerificationStatus>('/worker/verification/extras', {
        reference: { name: reference.name.trim(), phone: reference.phone, relation: reference.relation.trim() },
      })
      setBadge(now.badge)
      if (now.case) setResult(now.case)
      setReferenceAt(now.case?.reference ?? new Date().toISOString())
    } catch (err) {
      setError(failText(err))
    } finally {
      setBusy(false)
    }
  }

  const forward: Primary = { label: v.continue, icon: ArrowRight, trailing: true, onClick: next }
  const retry: (load: () => Promise<void>) => Primary = (load) => ({ label: t.errors.retry, icon: RefreshCw, onClick: () => void load() })
  const primary: Primary = (() => {
    if (busy) return { label: id === 'ocr' ? v.ocr.working : id === 'extras' ? v.extras.working : v.wait, disabled: true }
    switch (id) {
      case 'document':
        return doc || sent ? forward : { label: v.document.capture, icon: Camera, onClick: () => docInput.current?.click() }
      case 'selfie':
        return selfie || sent ? forward : { label: v.selfie.capture, icon: ScanFace, onClick: () => selfieInput.current?.click() }
      case 'contact':
        if (contactEmpty && (onFile || sent)) return forward
        if (contactFilled) return { ...forward, onClick: () => void saveContact() }
        return voice.listening ? { label: v.contact.working, icon: Mic, disabled: true } : { label: v.contact.fill, icon: Mic, onClick: () => voice.listen('all') }
      case 'ocr':
        return sent ? forward : { label: v.ocr.send, icon: Send, onClick: () => void send() }
      case 'checks':
        return approved ? forward : { label: v.checks.home, icon: House, href: '/partner' }
      case 'extras':
        return referenceAt ? forward : { label: v.extras.add, icon: UserCheck, onClick: () => void addReference() }
      case 'badge':
        return { label: v.badge.cta, icon: QrCode, onClick: next }
      case 'gatepass':
        return passFailed ? retry(loadPass) : { label: v.gatepass.cta, icon: ArrowRight, trailing: true, onClick: next }
      case 'police':
        return formFailed ? retry(loadForm) : { label: v.police.download, icon: Printer, onClick: () => window.print(), disabled: !form }
      default:
        return forward
    }
  })()

  const count = fill(v.step, { n: fmt.num(step + 1), total: fmt.num(STEPS.length) })
  const short = v[id].short
  const PrimaryIcon = primary.icon
  const photoStep = id === 'document' || id === 'selfie'
  const photo = id === 'document' ? doc : selfie
  const input = id === 'document' ? docInput : selfieInput
  /** These steps show their own error, next to the fields it is about. */
  const ownError = id === 'contact' || id === 'ocr' || id === 'extras'
  const shownBadge = badge ?? 'bronze'

  return (
    <div className="app-screen app-single grid gap-5">
      <input
        ref={docInput}
        type="file"
        accept={PHOTO_TYPES.join(',')}
        capture="environment"
        hidden
        onChange={(e) => {
          const file = e.target.files?.[0]
          e.target.value = ''
          if (file) void keepPhoto('document', () => preparePhoto(file))
        }}
      />
      <input
        ref={selfieInput}
        type="file"
        accept={PHOTO_TYPES.join(',')}
        capture="user"
        hidden
        onChange={(e) => {
          const file = e.target.files?.[0]
          e.target.value = ''
          if (file) void keepPhoto('selfie', () => preparePhoto(file))
        }}
      />

      <div className="grid gap-2.5">
        <div className="flex min-h-11 items-center justify-between gap-3">
          <p data-testid="verify-step-count" className="tabular min-w-0 text-[15px] leading-snug font-bold text-green-700 [&:lang(bn)]:text-[16px]">
            {count}
            <span className="font-semibold text-ink-muted"> · {short}</span>
          </p>
          {step === 0 ? (
            <Link href="/partner/join" className={backClass}>
              <ArrowLeft aria-hidden className="size-[18px]" />
              {v.backToJoin}
            </Link>
          ) : (
            <button type="button" disabled={busy} onClick={() => go(step - 1)} className={backClass}>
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
          aria-valuenow={step + 1}
          aria-valuetext={`${count}: ${short}`}
          className="grid grid-flow-col gap-1"
        >
          {STEPS.map((s, i) => (
            <span
              key={s}
              className={`h-1.5 rounded-full transition-colors duration-200 ease-out ${i < step ? 'bg-green-700' : i === step ? 'bg-marigold' : 'bg-tin-300'}`}
            />
          ))}
        </div>
      </div>

      <div key={step} data-reveal className="step-in grid gap-5" style={{ '--step-dir': dir } as CSSProperties}>
        {id === 'badge' ? null : <StepIntro icon={ICONS[id]} title={v[id].title} body={v[id].body} headingRef={headingRef} />}

        {id === 'document' && status.case?.status === 'rejected' && !sent ? (
          <p role="status" className={`${smallText} rounded-xl border border-marigold-600 bg-marigold/15 px-3.5 py-2.5 font-semibold text-ink`}>
            {v.rejected}
          </p>
        ) : null}

        {id === 'document' ? <DocumentStep docType={docType} onDocType={setDocType} preview={doc?.url ?? null} locked={sent} /> : null}
        {id === 'selfie' ? <SelfieStep preview={selfie?.url ?? null} locked={sent} /> : null}
        {id === 'contact' ? (
          <ContactStep
            values={contactValues}
            listening={voice.listening}
            onListen={(k) => voice.listen(k)}
            onType={(k, text) => setContact((c) => ({ ...c, [k]: typed(text) }))}
            onFile={onFile}
            error={error}
          />
        ) : null}
        {id === 'ocr' ? (
          <DetailsStep values={details} onChange={(k, value) => setDetails((d) => ({ ...d, [k]: value }))} disabled={busy} error={error} result={result} />
        ) : null}
        {id === 'face' && result ? <FaceStep result={result} docPreview={doc?.url ?? null} selfiePreview={selfie?.url ?? null} /> : null}
        {id === 'checks' && result ? <ChecksStep result={result} /> : null}
        {id === 'extras' ? (
          <ExtrasStep values={reference} onChange={(k, value) => setReference((r) => ({ ...r, [k]: value }))} busy={busy} added={referenceAt} error={error} />
        ) : null}
        {id === 'badge' ? <BadgeStep me={me} badge={shownBadge} referenceAdded={referenceAt !== null} headingRef={headingRef} /> : null}
        {id === 'gatepass' ? <GatePass me={me} badge={shownBadge} pass={pass} failed={passFailed} /> : null}
        {id === 'police' ? <PoliceStep form={form} experience={me.yearsExperience} failed={formFailed} /> : null}

        <div className="grid gap-2">
          {error && !ownError ? (
            <p role="alert" className={`${smallText} font-semibold text-alert-700`}>
              {error}
            </p>
          ) : null}
          <Button data-testid="verify-primary" size="lg" className="w-full" disabled={primary.disabled} onClick={primary.onClick} href={primary.href}>
            {PrimaryIcon && !primary.trailing ? <PrimaryIcon aria-hidden /> : null}
            {primary.label}
            {PrimaryIcon && primary.trailing ? <PrimaryIcon aria-hidden /> : null}
          </Button>
          {photoStep && !sent && photo && !busy ? (
            <Button variant="ghost" className="w-full text-green-700" onClick={() => input.current?.click()}>
              <Camera aria-hidden />
              {v.retake}
            </Button>
          ) : null}
          {photoStep && !sent && demo && !busy ? (
            <Button variant="ghost" className="w-full text-green-700" onClick={() => void keepPhoto(id, () => samplePhoto(id))}>
              <ImageUp aria-hidden />
              {v.sample}
            </Button>
          ) : null}
          {id === 'contact' ? <ContactNote /> : null}
          {id === 'extras' && !referenceAt && !busy ? (
            <Button variant="ghost" className="w-full text-green-700" onClick={next}>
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
  'press -mr-2 inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-lg px-2.5 text-[15px] font-semibold text-green-700 no-underline hover:bg-green-700/8 disabled:opacity-50 [&:lang(bn)]:text-[16px]'
