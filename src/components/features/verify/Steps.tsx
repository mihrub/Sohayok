'use client'

import type { Ref } from 'react'
import { Award, CircleCheck, Eye, HeartHandshake, Link2, Lock, Phone, ScanLine, ShieldCheck, UserCheck, UserRound } from 'lucide-react'
import { DisplayText } from '@/components/brand/DisplayText'
import { PanelBorder } from '@/components/brand/PanelBorder'
import { TrustPlate } from '@/components/brand/TrustPlate'
import { Logo } from '@/components/brand/Logo'
import { momentLabel } from '@/components/features/booking/parts'
import { Choice } from '@/components/features/join/parts'
import { VoiceFieldButton } from '@/components/features/join/VoiceFieldButton'
import { Tag, digits, fill } from '@/components/features/landing/parts'
import { Badge } from '@/components/ui/Badge'
import { inputClass } from '@/components/ui/Field'
import { QrCode } from '@/components/ui/QrCode'
import { useLang } from '@/i18n/LanguageProvider'
import type { GatePassView, PoliceFormView, VerificationView, WorkerMe } from '@/types/api'
import type { Badge as BadgeLevel } from '@/types/domain'
import { Face, IdCardCapture, Medal, Portrait, SelfieCapture, Viewfinder } from './Illustrations'
import { HumanNote, Panel, ResultRow, smallText } from './parts'
import { PoliceForm } from './PoliceForm'

/** The face-match pass line; below it a person compares the photos (the API's rule). */
export const FACE_THRESHOLD = 0.8
/** A field read with less confidence than this goes to a person (the API's rule). */
export const OCR_REVIEW_BELOW = 0.9

/** "0.94" in the current script: "০.৯৪" in Bangla. */
function useDecimal() {
  const { lang } = useLang()
  return (n: number) => digits(n.toFixed(2), lang)
}

/** A photo she just took, from a local blob: URL. Nothing is uploaded until she sends her details. */
function Preview({ src, alt, round = false }: { src: string; alt: string; round?: boolean }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element -- a local blob: preview; next/image cannot optimise it
    <img
      src={src}
      alt={alt}
      className={round ? 'mx-auto size-[184px] rounded-full object-cover' : 'mx-auto max-h-[220px] w-auto max-w-full rounded-lg object-contain'}
    />
  )
}

/** Marks the checks that ran on stand-in providers, so a demo never passes for the real thing. */
function SimulatedTag({ provider }: { provider: string }) {
  const { t } = useLang()
  return provider === 'simulated' ? <Tag>{t.verify.simulated}</Tag> : null
}

/* ---------- 1. Document ---------- */

export const DOC_TYPES = ['smart', 'legacy', 'birth', 'passport'] as const
export type DocType = (typeof DOC_TYPES)[number]

type DocumentProps = { docType: DocType; onDocType: (d: DocType) => void; preview: string | null; locked: boolean }

export function DocumentStep({ docType, onDocType, preview, locked }: DocumentProps) {
  const { t } = useLang()
  const d = t.verify.document
  return (
    <div className="grid gap-4">
      <div className="grid gap-2">
        <p id="doc-type-label" className="text-[16px] leading-snug font-bold [&:lang(bn)]:text-[17px]">
          {d.typeLabel}
        </p>
        <div role="radiogroup" aria-labelledby="doc-type-label" className="grid grid-cols-2 gap-2">
          {DOC_TYPES.map((id) => (
            <Choice key={id} type="radio" size="sm" name="doc-type" checked={docType === id} disabled={locked} onChange={() => onDocType(id)}>
              {d.types[id]}
            </Choice>
          ))}
        </div>
      </div>
      <Viewfinder>{preview ? <Preview src={preview} alt={d.previewAlt} /> : <IdCardCapture state="idle" />}</Viewfinder>
      {preview || locked ? (
        <Panel>
          <ResultRow state="done" title={d.result} chip={d.chip} why={locked ? d.sent : d.why} />
        </Panel>
      ) : null}
    </div>
  )
}

/* ---------- 2. Selfie ---------- */

export function SelfieStep({ preview, locked }: { preview: string | null; locked: boolean }) {
  const { t } = useLang()
  const s = t.verify.selfie
  return (
    <div className="grid gap-4">
      {preview ? (
        <Viewfinder>
          <Preview src={preview} alt={s.previewAlt} round />
        </Viewfinder>
      ) : (
        <SelfieCapture state={locked ? 'done' : 'idle'} eyesClosed={false} counter={s.oval} />
      )}
      {preview || locked ? (
        <Panel>
          <ResultRow state="done" title={s.result} chip={t.verify.document.chip} why={locked ? t.verify.document.sent : s.why} />
        </Panel>
      ) : null}
    </div>
  )
}

/* ---------- 3. Emergency contact ---------- */

export const CONTACT_KEYS = ['name', 'relation', 'phone'] as const
export type ContactKey = (typeof CONTACT_KEYS)[number]

type ContactProps = {
  values: Record<ContactKey, string>
  listening: ContactKey | 'all' | null
  onListen: (k: ContactKey) => void
  onType: (k: ContactKey, text: string) => void
  /** The contact already saved, masked: she only fills the form to change it. */
  onFile: WorkerMe['private']['emergencyContact']
  error: string | null
}

const CONTACT_ICONS = { name: UserRound, relation: HeartHandshake, phone: Phone }

export function ContactStep({ values, listening, onListen, onType, onFile, error }: ContactProps) {
  const { t, lang } = useLang()
  const c = t.verify.contact
  return (
    <div className="grid gap-3">
      {onFile ? (
        <p className={`${smallText} flex items-start gap-2 rounded-xl border border-ok/35 bg-ok/8 px-3.5 py-2.5 font-semibold text-ink`}>
          <CircleCheck aria-hidden className="mt-0.5 size-[18px] shrink-0 text-ok-700" />
          {fill(c.onFile, { name: onFile.name, relation: onFile.relation, phone: digits(onFile.phoneMasked, lang) })}
        </p>
      ) : null}
      <Panel className="grid gap-0 py-1">
        {CONTACT_KEYS.map((k) => {
          const Icon = CONTACT_ICONS[k]
          return (
            <div key={k} className="grid gap-2 border-t border-tin-200 py-3.5 first:border-t-0">
              <label htmlFor={`contact-${k}`} className="flex items-center gap-2.5 text-[16.5px] leading-snug font-bold [&:lang(bn)]:text-[17.5px]">
                <span aria-hidden className="inline-flex size-8 shrink-0 items-center justify-center rounded-lg bg-green-700/10 text-green-700">
                  <Icon className="size-5" />
                </span>
                {c[k]}
              </label>
              <div className="flex items-center gap-2.5">
                <input
                  id={`contact-${k}`}
                  type={k === 'phone' ? 'tel' : 'text'}
                  inputMode={k === 'phone' ? 'tel' : undefined}
                  autoComplete="off"
                  maxLength={k === 'phone' ? 20 : 80}
                  value={values[k]}
                  placeholder={listening === k || listening === 'all' ? c.working : undefined}
                  aria-invalid={k === 'phone' && error ? true : undefined}
                  aria-describedby={k === 'phone' && error ? 'contact-error' : undefined}
                  onChange={(e) => onType(k, e.target.value)}
                  className={`${inputClass} min-h-12! min-w-0 flex-1 text-[17px]! font-semibold ${k === 'phone' ? 'tabular' : ''}`}
                />
                <VoiceFieldButton field={c[k]} listening={listening === k} disabled={listening !== null} onClick={() => onListen(k)} />
              </div>
            </div>
          )
        })}
      </Panel>
      {error ? (
        <p id="contact-error" role="alert" className={`${smallText} font-semibold text-alert-700`}>
          {error}
        </p>
      ) : null}
    </div>
  )
}

/** Sits under the step's button: who sees the contact, and when it is used. */
export function ContactNote() {
  const { t } = useLang()
  return (
    <p className={`${smallText} flex items-start justify-center gap-2 text-center text-ink-muted`}>
      <Lock aria-hidden className="mt-0.5 size-[18px] shrink-0 text-green-700" />
      {t.verify.contact.note}
    </p>
  )
}

/* ---------- 4. Card details ---------- */

export const DETAIL_KEYS = ['name', 'nid', 'dob', 'father'] as const
export type DetailKey = (typeof DETAIL_KEYS)[number]

type DetailsProps = {
  values: Record<DetailKey, string>
  onChange: (k: DetailKey, v: string) => void
  disabled: boolean
  error: string | null
  /** After sending: what was read, and how sure each read is. */
  result: VerificationView | null
}

export function DetailsStep({ values, onChange, disabled, error, result }: DetailsProps) {
  const { t, pick, fmt } = useLang()
  const o = t.verify.ocr
  if (result) {
    const doubtful = result.ocr.some((f) => f.confidence < OCR_REVIEW_BELOW)
    return (
      <div className="grid gap-4">
        <Panel className="py-1.5">
          <ul>
            {result.ocr.map((f) => (
              <li key={f.field.en} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-2 border-t border-tin-200 py-3 first:border-t-0">
                <div className="grid min-w-0 gap-0.5">
                  <span className={`${smallText} font-semibold text-ink-muted`}>{pick(f.field)}</span>
                  <span className="tabular text-[18px] leading-snug font-bold [&:lang(bn)]:text-[19px]">{pick(f.value)}</span>
                </div>
                {f.confidence < OCR_REVIEW_BELOW ? (
                  <span className="tabular inline-flex min-h-7 items-center gap-1 rounded-full border border-marigold-600 bg-marigold/25 px-2.5 text-[13.5px] leading-tight font-bold whitespace-nowrap text-ink [&:lang(bn)]:text-[14.5px]">
                    <Eye aria-hidden className="size-3.5" strokeWidth={2.6} />
                    {fmt.pct(f.confidence)} · {o.check}
                  </span>
                ) : (
                  <span className="tabular inline-flex min-h-7 items-center rounded-full bg-ok/10 px-2.5 text-[13.5px] leading-tight font-bold whitespace-nowrap text-ok-700 [&:lang(bn)]:text-[14.5px]">
                    {fmt.pct(f.confidence)} {o.sure}
                  </span>
                )}
              </li>
            ))}
          </ul>
        </Panel>
        <Panel className="grid gap-3">
          <ResultRow state="done" flagged={doubtful} title={o.result} chip={doubtful ? o.reviewChip : o.chip} why={o.why} />
          <SimulatedTag provider={result.provider} />
        </Panel>
      </div>
    )
  }

  const types: Record<DetailKey, { type: string; inputMode?: 'numeric'; autoComplete: string; maxLength: number }> = {
    name: { type: 'text', autoComplete: 'name', maxLength: 80 },
    nid: { type: 'text', inputMode: 'numeric', autoComplete: 'off', maxLength: 30 },
    dob: { type: 'date', autoComplete: 'bday', maxLength: 10 },
    father: { type: 'text', autoComplete: 'off', maxLength: 80 },
  }
  return (
    <div className="grid gap-3">
      <Panel className="grid gap-0 py-1">
        {DETAIL_KEYS.map((k) => (
          <div key={k} className="grid gap-1.5 border-t border-tin-200 py-3.5 first:border-t-0">
            <label htmlFor={`detail-${k}`} className="text-[16.5px] leading-snug font-bold [&:lang(bn)]:text-[17.5px]">
              {o.fields[k]}
            </label>
            <input
              id={`detail-${k}`}
              {...types[k]}
              required
              disabled={disabled}
              value={values[k]}
              onChange={(e) => onChange(k, e.target.value)}
              aria-describedby={k === 'nid' ? 'detail-nid-hint' : undefined}
              className={`${inputClass} min-h-12! text-[17px]! font-semibold ${k === 'nid' || k === 'dob' ? 'tabular' : ''}`}
            />
            {k === 'nid' ? (
              <p id="detail-nid-hint" className={`${smallText} text-ink-muted`}>
                {o.nidHint}
              </p>
            ) : null}
          </div>
        ))}
      </Panel>
      {error ? (
        <p role="alert" className={`${smallText} font-semibold text-alert-700`}>
          {error}
        </p>
      ) : null}
    </div>
  )
}

/* ---------- 5. Face match ---------- */

export function FaceStep({ result, docPreview, selfiePreview }: { result: VerificationView; docPreview: string | null; selfiePreview: string | null }) {
  const { t } = useLang()
  const f = t.verify.face
  const dec = useDecimal()
  const score = result.faceMatch
  const pass = score >= FACE_THRESHOLD
  return (
    <div className="grid gap-4">
      <Panel className="grid gap-5">
        <div className="flex items-center justify-center gap-3">
          {docPreview ? <Thumb src={docPreview} label={f.nidPhoto} /> : <Portrait kind="card" label={f.nidPhoto} />}
          <span aria-hidden className={`mb-6 inline-flex size-10 items-center justify-center rounded-full ${pass ? 'bg-ok text-tin-50' : 'bg-marigold text-ink'}`}>
            <Link2 className="size-5" />
          </span>
          {selfiePreview ? <Thumb src={selfiePreview} label={f.selfie} round /> : <Portrait kind="selfie" label={f.selfie} />}
        </div>

        <div className="grid gap-1.5">
          <div className="flex items-baseline justify-between gap-3">
            <span className="text-[16px] font-bold [&:lang(bn)]:text-[17px]">{f.match}</span>
            <span className={`tabular text-[1.9rem] leading-none font-bold ${pass ? 'text-ok-700' : 'text-ink'}`}>{dec(score)}</span>
          </div>
          <div
            role="meter"
            aria-label={f.match}
            aria-valuemin={0}
            aria-valuemax={1}
            aria-valuenow={score}
            aria-valuetext={`${dec(score)}, ${fill(f.line, { n: dec(FACE_THRESHOLD) })}`}
            className="relative mt-1 h-3.5 rounded-full bg-tin-200 shadow-[inset_0_1px_1px_color-mix(in_srgb,var(--color-ink)_10%,transparent)]"
          >
            <div data-reveal className={`absolute inset-y-0 left-0 rounded-full ${pass ? 'bg-ok' : 'bg-marigold'}`} style={{ width: `${score * 100}%` }} />
            <span aria-hidden className="absolute -top-1.5 -bottom-1.5 w-[3px] -translate-x-1/2 rounded-full bg-ink" style={{ left: `${FACE_THRESHOLD * 100}%` }} />
          </div>
          <div aria-hidden className="relative h-6">
            <span className="tabular absolute -translate-x-1/2 text-[13.5px] font-bold whitespace-nowrap text-ink [&:lang(bn)]:text-[14.5px]" style={{ left: `${FACE_THRESHOLD * 100}%` }}>
              {fill(f.line, { n: dec(FACE_THRESHOLD) })}
            </span>
          </div>
        </div>
      </Panel>

      <Panel className="grid gap-4">
        <ResultRow
          state="done"
          flagged={!pass}
          title={pass ? f.result : f.flagged}
          chip={pass ? f.chip : f.flaggedChip}
          why={fill(pass ? f.why : f.belowWhy, { score: dec(score), line: dec(FACE_THRESHOLD) })}
        />
        <div className="border-t border-tin-200 pt-4">
          <ResultRow
            state="done"
            flagged={!result.liveness}
            title={f.liveness}
            chip={result.liveness ? f.livenessChip : f.flaggedChip}
            why={result.liveness ? f.livenessWhy : f.livenessFail}
          />
        </div>
        <SimulatedTag provider={result.provider} />
      </Panel>
    </div>
  )
}

function Thumb({ src, label, round = false }: { src: string; label: string; round?: boolean }) {
  return (
    <figure className="grid justify-items-center gap-1.5">
      {/* eslint-disable-next-line @next/next/no-img-element -- a local blob: preview */}
      <img src={src} alt="" className={`border-2 border-ink/80 object-cover ${round ? 'size-[92px] rounded-full' : 'h-[92px] w-[76px] rounded-[8px]'}`} />
      <figcaption className="text-[14px] leading-tight font-semibold text-ink-muted [&:lang(bn)]:text-[15px]">{label}</figcaption>
    </figure>
  )
}

/* ---------- 6. Safety checks ---------- */

export const CHECK_KEYS = ['tamper', 'nid', 'age', 'duplicate'] as const

/** The four checks, each with its result and why. A doubtful one is marked for a person. */
export function ChecksStep({ result }: { result: VerificationView }) {
  const { t, fmt, pick } = useLang()
  const c = t.verify.checks
  const ok = {
    tamper: result.tamper === 'clear',
    nid: result.registry === 'match',
    age: result.age >= 18,
    duplicate: result.duplicate === 'none',
  }
  const chip = {
    tamper: ok.tamper ? c.tamper.chip : c.flagChip,
    nid: result.registry === 'match' ? c.nid.chip : result.registry === 'mismatch' ? c.nid.mismatch : c.nid.unavailable,
    age: ok.age ? c.age.chip : c.age.under,
    duplicate: ok.duplicate ? c.duplicate.chip : c.duplicate.possible,
  }
  const why = {
    tamper: ok.tamper ? c.tamper.why : c.tamper.flagWhy,
    nid: c.nid.why,
    age: fill(c.age.why, { age: fmt.num(result.age) }),
    duplicate: ok.duplicate ? c.duplicate.why : c.duplicate.flagWhy,
  }
  const review = result.status === 'needs-review' || result.status === 'blocked-review'
  return (
    <div className="grid gap-4">
      <Panel className="grid gap-0 py-1.5">
        {CHECK_KEYS.map((k) => (
          <div key={k} className="border-t border-tin-200 py-3.5 first:border-t-0">
            <ResultRow state="done" flagged={!ok[k]} title={c[k].title} chip={chip[k]} why={why[k]} />
          </div>
        ))}
      </Panel>
      {review ? (
        <section aria-labelledby="review-title" role="status" className="grid gap-2 rounded-2xl border-2 border-marigold-600 bg-marigold/15 p-4">
          <h2 id="review-title" className="text-[17px] leading-snug font-bold [&:lang(bn)]:text-[18px]">
            {result.status === 'blocked-review' ? c.blocked.title : c.review.title}
          </h2>
          <p className={`${smallText} text-ink`}>{result.status === 'blocked-review' ? c.blocked.body : c.review.body}</p>
          {result.flags.length ? (
            <>
              <p className={`${smallText} font-bold text-ink`}>{c.review.flags}</p>
              <ul className="grid gap-1 pl-5">
                {result.flags.map((f) => (
                  <li key={f.en} className={`${smallText} list-disc text-ink`}>
                    {pick(f)}
                  </li>
                ))}
              </ul>
            </>
          ) : null}
        </section>
      ) : null}
      <HumanNote />
    </div>
  )
}

/* ---------- 7. Extras ---------- */

export const REFERENCE_KEYS = ['name', 'phone', 'relation'] as const
export type ReferenceKey = (typeof REFERENCE_KEYS)[number]

type ExtrasProps = {
  values: Record<ReferenceKey, string>
  onChange: (k: ReferenceKey, v: string) => void
  busy: boolean
  /** When the reference was added, or null. */
  added: string | null
  error: string | null
}

export function ExtrasStep({ values, onChange, busy, added, error }: ExtrasProps) {
  const { t } = useLang()
  const e = t.verify.extras
  return (
    <div className="grid gap-4">
      <section aria-labelledby="reference-title" className="grid gap-3 rounded-2xl border-2 border-green-700 bg-tin-50 p-4 shadow-card">
        <div className="flex items-start gap-3.5">
          <span aria-hidden className="inline-flex size-11 shrink-0 items-center justify-center rounded-xl bg-green-700/10 text-green-700">
            <UserCheck className="size-6" />
          </span>
          <div className="grid min-w-0 flex-1 gap-0.5">
            <h2 id="reference-title" className="text-[17px] leading-snug font-bold [&:lang(bn)]:text-[18px]">
              {e.reference.title}
            </h2>
            <p className={`${smallText} text-ink-muted`}>{e.reference.body}</p>
          </div>
          {added ? <CircleCheck aria-hidden className="size-6 shrink-0 text-ok" strokeWidth={2.4} /> : null}
        </div>
        {added ? null : (
          <div className="grid gap-3">
            {REFERENCE_KEYS.map((k) => (
              <div key={k} className="grid gap-1.5">
                <label htmlFor={`reference-${k}`} className="text-[15.5px] leading-snug font-bold [&:lang(bn)]:text-[16.5px]">
                  {e.reference[k]}
                </label>
                <input
                  id={`reference-${k}`}
                  type={k === 'phone' ? 'tel' : 'text'}
                  inputMode={k === 'phone' ? 'tel' : undefined}
                  autoComplete="off"
                  maxLength={k === 'phone' ? 20 : k === 'relation' ? 40 : 80}
                  disabled={busy}
                  value={values[k]}
                  onChange={(ev) => onChange(k, ev.target.value)}
                  className={`${inputClass} min-h-12! text-[17px]! font-semibold ${k === 'phone' ? 'tabular' : ''}`}
                />
              </div>
            ))}
          </div>
        )}
      </section>

      <div className="flex items-start gap-3.5 rounded-2xl border border-tin-300 bg-tin p-4">
        <span aria-hidden className="inline-flex size-11 shrink-0 items-center justify-center rounded-xl bg-tin-200 text-ink-muted">
          <ShieldCheck className="size-6" />
        </span>
        <div className="grid min-w-0 flex-1 gap-0.5">
          <p className="text-[17px] leading-snug font-bold [&:lang(bn)]:text-[18px]">{e.police.title}</p>
          <p className={`${smallText} text-ink-muted`}>{e.police.body}</p>
        </div>
        <Tag>{e.police.later}</Tag>
      </div>

      {error ? (
        <p role="alert" className={`${smallText} font-semibold text-alert-700`}>
          {error}
        </p>
      ) : null}
      {added ? (
        <Panel>
          <ResultRow state="done" title={e.result} chip={e.chip} why={e.why} />
        </Panel>
      ) : null}
    </div>
  )
}

const LEVELS: BadgeLevel[] = ['bronze', 'silver', 'gold']

/** Bronze, Silver, Gold, with what each needs; the worker's level is marked. */
export function Ladder({ current }: { current: BadgeLevel | null }) {
  const { t } = useLang()
  const l = t.verify.extras.ladder
  return (
    <section aria-labelledby="ladder-title" className="grid gap-2.5">
      <h2 id="ladder-title" className="text-[16px] leading-snug font-bold [&:lang(bn)]:text-[17px]">
        {l.title}
      </h2>
      <ol className="grid gap-2">
        {LEVELS.map((level) => {
          const here = level === current
          return (
            <li
              key={level}
              aria-current={here ? 'step' : undefined}
              className={`flex items-center gap-3 rounded-xl border px-3.5 py-2.5 ${here ? 'border-green-700 bg-green-700/8' : 'border-tin-300 bg-tin-50'}`}
            >
              <Medal badge={level} size="sm" />
              <div className="grid min-w-0 flex-1 gap-0.5">
                <span className="text-[15.5px] leading-snug font-bold [&:lang(bn)]:text-[16.5px]">{t.verify.badges[level]}</span>
                <span className={`${smallText} text-ink-muted`}>{l[level]}</span>
              </div>
              {here ? <Badge tone={level}>{l.you}</Badge> : null}
            </li>
          )
        })}
      </ol>
    </section>
  )
}

/* ---------- 8. Badge ---------- */

export function BadgeStep({ me, badge, referenceAdded, headingRef }: { me: WorkerMe; badge: BadgeLevel; referenceAdded: boolean; headingRef: Ref<HTMLHeadingElement> }) {
  const { t, lang, pick } = useLang()
  const b = t.verify.badge
  const firstName = pick(me.name).split(' ')[0]
  const checks = referenceAdded ? b.checks : b.checks.slice(0, -1)
  const [earnedBefore, earnedAfter = ''] = b.earned.split('{badge}')
  return (
    <div className="grid gap-5">
      <div>
        <PanelBorder tone="green">
          <div className="grid justify-items-center gap-2 pb-9 text-center">
            <span data-reveal className="badge-pop" style={{ '--reveal-delay': '60ms' } as React.CSSProperties}>
              <Medal badge={badge} />
            </span>
            <h1 ref={headingRef} tabIndex={-1} className="outline-none">
              <DisplayText className={`${lang === 'bn' ? 'text-[2.05rem]' : 'text-[1.75rem]'} text-tin`}>{fill(b.congrats, { name: firstName })}</DisplayText>
            </h1>
            <p className="text-[17px] leading-snug font-semibold text-tin/90 [&:lang(bn)]:text-[18px]">
              {earnedBefore}
              <Badge tone={badge} className="mx-1 align-middle text-[15px]! [&:lang(bn)]:text-[16px]!">
                {t.verify.badges[badge]}
              </Badge>
              {earnedAfter}
            </p>
          </div>
        </PanelBorder>
        <div className="relative z-10 -mt-10 grid justify-items-center gap-2">
          <div data-reveal className="plate-drop" style={{ '--reveal-delay': '140ms' } as React.CSSProperties}>
            <TrustPlate plateId={pick(me.plateId)} score={me.trustScore} size="lg" />
          </div>
          <p className={`${smallText} text-ink-muted`}>{b.plateNote}</p>
        </div>
      </div>

      <Panel className="grid gap-3">
        <h2 className="text-[16.5px] leading-snug font-bold [&:lang(bn)]:text-[17.5px]">{b.checksTitle}</h2>
        <ul className="grid grid-cols-1 gap-x-4 gap-y-2 min-[380px]:grid-cols-2">
          {checks.map((c) => (
            <li key={c} className={`${smallText} flex items-start gap-2 font-semibold`}>
              <CircleCheck aria-hidden className="mt-0.5 size-[18px] shrink-0 text-ok" strokeWidth={2.4} />
              {c}
            </li>
          ))}
        </ul>
        <p className={`${smallText} flex items-start gap-2 border-t border-tin-200 pt-3 text-ink-muted`}>
          <Award aria-hidden className="mt-0.5 size-[18px] shrink-0 text-marigold-600" />
          {badge === 'bronze' ? b.silverHint : badge === 'silver' ? b.goldHint : b.goldDone}
        </p>
      </Panel>
    </div>
  )
}

/* ---------- 9. Gate pass ---------- */

export function GatePass({ me, badge, pass, failed }: { me: WorkerMe; badge: BadgeLevel; pass: GatePassView | null; failed: boolean }) {
  const { t, pick, lang } = useLang()
  const g = t.verify.gatepass
  const until = pass ? momentLabel(pass.expiresAt, lang) : null
  return (
    <article
      data-testid="gate-pass"
      aria-labelledby="gate-pass-name"
      className="mx-auto w-full max-w-[330px] overflow-hidden rounded-[18px] border-2 border-ink bg-tin-50 shadow-raised"
    >
      <div className="surface-dark relative bg-green-900 px-4 pt-5 pb-3">
        <span aria-hidden className="absolute top-2 left-1/2 h-2 w-14 -translate-x-1/2 rounded-full bg-ink/70 shadow-[inset_0_1px_2px_color-mix(in_srgb,var(--color-ink)_50%,transparent)]" />
        <div className="flex items-center justify-between gap-3">
          <Logo size="sm" tone="green" />
          <span className="text-[14px] leading-tight font-bold text-marigold [&:lang(bn)]:text-[15px]">{g.pass}</span>
        </div>
      </div>
      <div className="grid justify-items-center gap-3.5 px-4 pt-4 pb-4">
        <div className="flex w-full items-center gap-3">
          <span aria-hidden className="inline-flex size-16 shrink-0 overflow-hidden rounded-full border-2 border-ink bg-tin-200">
            <Face className="mt-1.5 size-full" />
          </span>
          <div className="grid min-w-0 gap-1">
            <p id="gate-pass-name" className="text-[19px] leading-snug font-bold [&:lang(bn)]:text-[20px]">
              {pick(me.name)}
            </p>
            <Badge tone={badge} className="justify-self-start">
              {fill(t.verify.badgeName, { badge: t.verify.badges[badge] })}
            </Badge>
          </div>
        </div>
        <div className="grid size-[196px] place-items-center rounded-xl border border-tin-300 bg-tin-50 p-1.5 shadow-card">
          {pass ? (
            <QrCode rows={pass.qr} label={fill(g.qr, { name: pick(me.name) })} className="size-[184px]" />
          ) : (
            <p role={failed ? 'alert' : 'status'} className={`${smallText} px-3 text-center font-semibold ${failed ? 'text-alert-700' : 'text-ink-muted'}`}>
              {failed ? g.failed : g.loading}
            </p>
          )}
        </div>
        <p className="flex items-center gap-2 text-[16.5px] leading-snug font-bold text-green-700 [&:lang(bn)]:text-[17.5px]">
          <ScanLine aria-hidden className="size-5 shrink-0" />
          {g.scan}
        </p>
        <div className="flex w-full flex-wrap items-center justify-between gap-2 border-t border-dashed border-ink/25 pt-3">
          <span className="tabular text-[15px] font-bold tracking-wide">{pick(me.plateId)}</span>
          {until ? <span className={`${smallText} tabular font-semibold text-ink-muted`}>{fill(g.valid, { date: until })}</span> : null}
        </div>
      </div>
    </article>
  )
}

/* ---------- 10. Police form ---------- */

export function PoliceStep({ form, experience, failed }: { form: PoliceFormView | null; experience: number; failed: boolean }) {
  const { t } = useLang()
  if (!form) {
    return (
      <Panel>
        <p role={failed ? 'alert' : 'status'} className={`${smallText} font-semibold ${failed ? 'text-alert-700' : 'text-ink-muted'}`}>
          {failed ? t.verify.police.failed : t.verify.police.loading}
        </p>
      </Panel>
    )
  }
  return <PoliceForm form={form} experience={experience} />
}
