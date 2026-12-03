'use client'

import { useState, type Ref } from 'react'
import { Award, Check, CircleCheck, Eye, HeartHandshake, Link2, Lock, Pencil, Phone, ScanLine, ShieldCheck, UserCheck, UserRound } from 'lucide-react'
import { DisplayText } from '@/components/brand/DisplayText'
import { PanelBorder } from '@/components/brand/PanelBorder'
import { TrustPlate } from '@/components/brand/TrustPlate'
import { Logo } from '@/components/brand/Logo'
import { Choice } from '@/components/features/join/parts'
import { VoiceFieldButton } from '@/components/features/join/VoiceFieldButton'
import { Tag, digits, fill } from '@/components/features/landing/parts'
import { Badge } from '@/components/ui/Badge'
import { inputClass } from '@/components/ui/Field'
import type { Badge as BadgeLevel } from '@/data'
import { useLang } from '@/i18n/LanguageProvider'
import { GatePassQr } from './GatePassQr'
import { Face, IdCardCapture, Medal, Portrait, SelfieCapture, Viewfinder } from './Illustrations'
import { HumanNote, Panel, ResultRow, smallText, type CheckState } from './parts'
import { PoliceForm } from './PoliceForm'
import { BLINKS, DUPLICATE_POOL, FACE_THRESHOLD, SUBJECT } from './subject'

export type StepState = CheckState | 'idle'

/** "0.94" in the current script: "০.৯৪" in Bangla. */
function useDecimal() {
  const { lang } = useLang()
  return (n: number) => digits(n.toFixed(2), lang)
}

/* ---------- 1. Document ---------- */

export const DOC_TYPES = ['smart', 'legacy', 'birth', 'passport'] as const
export type DocType = (typeof DOC_TYPES)[number]

export function DocumentStep({ docType, onDocType, state, ms }: { docType: DocType; onDocType: (d: DocType) => void; state: StepState; ms: number }) {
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
            <Choice key={id} type="radio" size="sm" name="doc-type" checked={docType === id} disabled={state === 'running'} onChange={() => onDocType(id)}>
              {d.types[id]}
            </Choice>
          ))}
        </div>
      </div>
      <Viewfinder>
        <IdCardCapture state={state} />
      </Viewfinder>
      {state !== 'idle' ? (
        <Panel>
          <ResultRow state={state} title={d.result} running={d.working} ms={ms} chip={d.chip} why={d.why} />
        </Panel>
      ) : null}
    </div>
  )
}

/* ---------- 2. Selfie ---------- */

export function SelfieStep({ state, blinks, eyesClosed, ms }: { state: StepState; blinks: number; eyesClosed: boolean; ms: number }) {
  const { t, fmt } = useLang()
  const s = t.verify.selfie
  const counter = fill(s.blinks, { n: fmt.num(blinks), total: fmt.num(BLINKS) })
  return (
    <div className="grid gap-4">
      <SelfieCapture state={state} eyesClosed={eyesClosed} counter={counter} />
      {state !== 'idle' ? (
        <Panel>
          <ResultRow
            state={state}
            title={s.result}
            running={s.working}
            ms={ms}
            chip={fill(t.verify.face.livenessChip, { n: fmt.num(BLINKS) })}
            why={s.why}
          />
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
}

export function ContactStep({ values, listening, onListen, onType }: ContactProps) {
  const { t } = useLang()
  const c = t.verify.contact
  return (
    <Panel className="grid gap-0 py-1">
      {CONTACT_KEYS.map((k) => (
        <div key={k} className="grid gap-2 border-t border-tin-200 py-3.5 first:border-t-0">
          <label htmlFor={`contact-${k}`} className="flex items-center gap-2.5 text-[16.5px] leading-snug font-bold [&:lang(bn)]:text-[17.5px]">
            <ContactIcon k={k} />
            {c[k]}
          </label>
          <div className="flex items-center gap-2.5">
            <input
              id={`contact-${k}`}
              type={k === 'phone' ? 'tel' : 'text'}
              inputMode={k === 'phone' ? 'tel' : undefined}
              value={values[k]}
              placeholder={listening === k || listening === 'all' ? c.working : undefined}
              onChange={(e) => onType(k, e.target.value)}
              className={`${inputClass} min-h-12! min-w-0 flex-1 text-[17px]! font-semibold ${k === 'phone' ? 'tabular' : ''}`}
            />
            <VoiceFieldButton field={c[k]} listening={listening === k} disabled={listening !== null} onClick={() => onListen(k)} />
          </div>
        </div>
      ))}
    </Panel>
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

/* ---------- 4. OCR ---------- */

const CONTACT_ICONS = { name: UserRound, relation: HeartHandshake, phone: Phone }

function ContactIcon({ k }: { k: ContactKey }) {
  const Icon = CONTACT_ICONS[k]
  return (
    <span aria-hidden className="inline-flex size-8 shrink-0 items-center justify-center rounded-lg bg-green-700/10 text-green-700">
      <Icon className="size-5" />
    </span>
  )
}

export function OcrStep({ state, ms }: { state: StepState; ms: number }) {
  const { t, pick, fmt } = useLang()
  const o = t.verify.ocr
  const [edits, setEdits] = useState<Record<number, string>>({})
  const [editing, setEditing] = useState<number | null>(null)
  const done = state === 'done'
  // The least certain read gets an amber "check this", so the eye lands there first.
  const lowest = Math.min(...SUBJECT.ocr.map((f) => f.confidence))
  return (
    <div className="grid gap-4">
      <Panel className="py-1.5">
        <ul aria-busy={!done}>
          {SUBJECT.ocr.map((f, i) => {
            const label = pick(f.field)
            const value = edits[i] ?? pick(f.value)
            return (
              <li key={f.field.en} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-2 border-t border-tin-200 py-3 first:border-t-0">
                <div className="grid min-w-0 gap-0.5">
                  <span className={`${smallText} font-semibold text-ink-muted`}>{label}</span>
                  {!done ? (
                    <span aria-hidden className="my-1.5 block h-3.5 w-3/5 rounded-full bg-tin-200" />
                  ) : editing === i ? (
                    <input
                      autoFocus
                      aria-label={label}
                      value={value}
                      onChange={(e) => setEdits((m) => ({ ...m, [i]: e.target.value }))}
                      className={`${inputClass} min-h-11 text-[17px]! font-bold`}
                    />
                  ) : (
                    <span className="tabular text-[18px] leading-snug font-bold [&:lang(bn)]:text-[19px]">{value}</span>
                  )}
                </div>
                {done ? (
                  <div className="flex items-center gap-1">
                    {f.confidence === lowest ? (
                      <span className="tabular inline-flex min-h-7 items-center gap-1 rounded-full border border-marigold-600 bg-marigold/25 px-2.5 text-[13.5px] leading-tight font-bold whitespace-nowrap text-ink [&:lang(bn)]:text-[14.5px]">
                        <Eye aria-hidden className="size-3.5" strokeWidth={2.6} />
                        {fmt.pct(f.confidence)} · {o.check}
                      </span>
                    ) : (
                      <span className="tabular inline-flex min-h-7 items-center rounded-full bg-ok/10 px-2.5 text-[13.5px] leading-tight font-bold whitespace-nowrap text-ok-700 [&:lang(bn)]:text-[14.5px]">
                        {fmt.pct(f.confidence)} {o.sure}
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={() => setEditing(editing === i ? null : i)}
                      aria-label={`${editing === i ? o.done : o.fix}: ${label}`}
                      className="press inline-flex size-11 items-center justify-center rounded-full text-green-700 hover:bg-green-700/10"
                    >
                      {editing === i ? <Check aria-hidden className="size-5" strokeWidth={2.6} /> : <Pencil aria-hidden className="size-[18px]" />}
                    </button>
                  </div>
                ) : null}
              </li>
            )
          })}
        </ul>
      </Panel>
      <Panel>
        <ResultRow state={state === 'idle' ? 'running' : state} title={o.result} running={o.working} ms={ms} chip={o.chip} why={o.why} />
      </Panel>
    </div>
  )
}

/* ---------- 5. Face match ---------- */

export function FaceStep({ state, ms }: { state: StepState; ms: number }) {
  const { t, fmt } = useLang()
  const f = t.verify.face
  const dec = useDecimal()
  const done = state === 'done'
  const score = SUBJECT.faceMatch
  return (
    <div className="grid gap-4">
      <Panel className="grid gap-5">
        <div className="flex items-center justify-center gap-3">
          <Portrait kind="card" label={f.nidPhoto} />
          <span aria-hidden className={`mb-6 inline-flex size-10 items-center justify-center rounded-full ${done ? 'bg-ok text-tin-50' : 'bg-tin-200 text-ink-muted'}`}>
            <Link2 className="size-5" />
          </span>
          <Portrait kind="selfie" label={f.selfie} />
        </div>

        <div className="grid gap-1.5">
          <div className="flex items-baseline justify-between gap-3">
            <span className="text-[16px] font-bold [&:lang(bn)]:text-[17px]">{f.match}</span>
            <span className="tabular text-[1.9rem] leading-none font-bold text-ok-700">{done ? dec(score) : '–'}</span>
          </div>
          <div
            role="meter"
            aria-label={f.match}
            aria-valuemin={0}
            aria-valuemax={1}
            aria-valuenow={done ? score : 0}
            aria-valuetext={done ? `${dec(score)}, ${fill(f.line, { n: dec(FACE_THRESHOLD) })}` : f.working}
            className="relative mt-1 h-3.5 rounded-full bg-tin-200 shadow-[inset_0_1px_1px_color-mix(in_srgb,var(--color-ink)_10%,transparent)]"
          >
            <div
              data-reveal
              className={`absolute inset-y-0 left-0 rounded-full bg-ok ${state === 'running' ? 'wait-fill' : ''}`}
              style={{ width: `${score * 100}%`, '--wait': `${ms}ms` } as React.CSSProperties}
            />
            <span aria-hidden className="absolute -top-1.5 -bottom-1.5 w-[3px] -translate-x-1/2 rounded-full bg-ink" style={{ left: `${FACE_THRESHOLD * 100}%` }} />
          </div>
          <div aria-hidden className="relative h-6">
            <span
              className="tabular absolute -translate-x-1/2 text-[13.5px] font-bold whitespace-nowrap text-ink [&:lang(bn)]:text-[14.5px]"
              style={{ left: `${FACE_THRESHOLD * 100}%` }}
            >
              {fill(f.line, { n: dec(FACE_THRESHOLD) })}
            </span>
          </div>
        </div>
      </Panel>

      <Panel className="grid gap-4">
        <ResultRow
          state={state === 'idle' ? 'running' : state}
          title={f.result}
          running={f.working}
          ms={ms}
          chip={f.chip}
          why={fill(f.why, { score: dec(score), line: dec(FACE_THRESHOLD) })}
        />
        {done ? (
          <div className="border-t border-tin-200 pt-4">
            <ResultRow state="done" title={f.liveness} chip={fill(f.livenessChip, { n: fmt.num(BLINKS) })} why={f.livenessWhy} />
          </div>
        ) : null}
      </Panel>
    </div>
  )
}

/* ---------- 6. Safety checks ---------- */

export const CHECK_KEYS = ['tamper', 'nid', 'age', 'duplicate'] as const

export function ChecksStep({ completed, running, waits }: { completed: number; running: boolean; waits: readonly number[] }) {
  const { t, fmt } = useLang()
  const c = t.verify.checks
  const why = {
    tamper: c.tamper.why,
    nid: c.nid.why,
    age: fill(c.age.why, { age: fmt.num(SUBJECT.age) }),
    duplicate: fill(c.duplicate.why, { n: fmt.num(DUPLICATE_POOL) }),
  }
  return (
    <div className="grid gap-4">
      <Panel className="grid gap-0 py-1.5">
        {CHECK_KEYS.map((k, i) => {
          const state: CheckState = i < completed ? 'done' : i === completed && running ? 'running' : 'waiting'
          return (
            <div key={k} className="border-t border-tin-200 py-3.5 first:border-t-0">
              <ResultRow state={state} title={c[k].title} running={`${c[k].title}: ${c.running}`} ms={waits[i]} chip={c[k].chip} why={why[k]} />
            </div>
          )
        })}
      </Panel>
      <HumanNote />
    </div>
  )
}

/* ---------- 7. Extras ---------- */

export function ExtrasStep({ state, ms }: { state: StepState; ms: number }) {
  const { t } = useLang()
  const e = t.verify.extras
  const added = state === 'done'
  return (
    <div className="grid gap-4">
      <div className="flex items-start gap-3.5 rounded-2xl border-2 border-green-700 bg-tin-50 p-4 shadow-card">
        <span aria-hidden className="inline-flex size-11 shrink-0 items-center justify-center rounded-xl bg-green-700/10 text-green-700">
          <UserCheck className="size-6" />
        </span>
        <div className="grid min-w-0 flex-1 gap-0.5">
          <p className="text-[17px] leading-snug font-bold [&:lang(bn)]:text-[18px]">{e.reference.title}</p>
          <p className="text-[15.5px] leading-snug font-semibold text-green-700 [&:lang(bn)]:text-[16.5px]">{e.reference.who}</p>
          <p className={`${smallText} text-ink-muted`}>{e.reference.body}</p>
        </div>
        {added ? <CircleCheck aria-hidden className="size-6 shrink-0 text-ok" strokeWidth={2.4} /> : null}
      </div>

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

      {state !== 'idle' ? (
        <Panel>
          <ResultRow state={state} title={e.result} running={e.working} ms={ms} chip={e.chip} why={e.why} />
        </Panel>
      ) : null}
    </div>
  )
}

const LEVELS: BadgeLevel[] = ['bronze', 'silver', 'gold']

/** Bronze, Silver, Gold, with what each needs; the worker's level is marked. */
export function Ladder({ current }: { current: BadgeLevel }) {
  const { t } = useLang()
  const l = t.verify.extras.ladder
  return (
    <section aria-labelledby="ladder-title" className="grid gap-2.5">
      <h2 id="ladder-title" className="text-[16px] leading-snug font-bold [&:lang(bn)]:text-[17px]">
        {l.title}
      </h2>
      <ol className="grid grid-cols-3 gap-2">
        {LEVELS.map((b) => {
          const here = b === current
          return (
            <li
              key={b}
              aria-current={here ? 'step' : undefined}
              className={`relative grid content-start justify-items-center gap-1 rounded-xl px-2 pt-3 pb-2.5 text-center transition-colors duration-200 ${
                here ? 'border-2 border-green-700 bg-green-700/8' : 'border border-tin-300 bg-tin-50'
              }`}
            >
              {here ? (
                <span className="absolute -top-2.5 rounded-full bg-green-700 px-2 text-[12px] leading-[1.6] font-bold text-tin [&:lang(bn)]:text-[13px]">
                  {l.you}
                </span>
              ) : null}
              <Medal badge={b} size="sm" />
              <span className="text-[15px] leading-tight font-bold [&:lang(bn)]:text-[16px]">{t.verify.badges[b]}</span>
              <span className="text-[13px] leading-snug text-ink-muted [&:lang(bn)]:text-[14px]">{l[b]}</span>
            </li>
          )
        })}
      </ol>
    </section>
  )
}

/* ---------- 8. Badge ---------- */

export function BadgeStep({ badge, headingRef }: { badge: BadgeLevel; headingRef: Ref<HTMLHeadingElement> }) {
  const { t, lang, pick } = useLang()
  const b = t.verify.badge
  const w = SUBJECT.worker
  const plate = pick(w.plateId)
  const cut = plate.lastIndexOf(' ')
  const firstName = pick(w.name).split(' ')[0]
  const checks = badge === 'bronze' ? b.checks.slice(0, -1) : b.checks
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
              <DisplayText className={`${lang === 'bn' ? 'text-[2.05rem]' : 'text-[1.75rem]'} text-tin`}>
                {fill(b.congrats, { name: firstName })}
              </DisplayText>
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
            <TrustPlate district={plate.slice(0, cut)} plateId={plate.slice(cut + 1)} score={w.trustScore} size="lg" />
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
          {badge === 'bronze' ? b.silverHint : b.goldHint}
        </p>
      </Panel>
    </div>
  )
}

/* ---------- 9. Gate pass ---------- */

export function GatePass({ badge }: { badge: BadgeLevel }) {
  const { t, pick } = useLang()
  const g = t.verify.gatepass
  const w = SUBJECT.worker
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
              {pick(w.name)}
            </p>
            <Badge tone={badge} className="justify-self-start">
              {fill(t.verify.badgeName, { badge: t.verify.badges[badge] })}
            </Badge>
          </div>
        </div>
        <div className="rounded-xl border border-tin-300 bg-tin-50 p-1.5 shadow-card">
          <GatePassQr seed={w.id} label={fill(g.qr, { name: pick(w.name) })} className="size-[184px]" />
        </div>
        <p className="flex items-center gap-2 text-[16.5px] leading-snug font-bold text-green-700 [&:lang(bn)]:text-[17.5px]">
          <ScanLine aria-hidden className="size-5 shrink-0" />
          {g.scan}
        </p>
        <div className="flex w-full flex-wrap items-center justify-between gap-2 border-t border-dashed border-ink/25 pt-3">
          <span className="tabular text-[15px] font-bold tracking-wide">{pick(w.plateId)}</span>
          <Tag>{g.demo}</Tag>
        </div>
      </div>
    </article>
  )
}

/* ---------- 10. Police form ---------- */

export function PoliceStep({ badge, contact }: { badge: BadgeLevel; contact: string }) {
  return <PoliceForm badge={badge} contact={contact} />
}

