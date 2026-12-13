'use client'

import { useState, type ReactNode } from 'react'
import { Ban, Check, CircleCheck, Flag, MessageSquareReply, ShieldAlert } from 'lucide-react'
import { fill } from '@/components/features/landing/parts'
import { Button } from '@/components/ui/Button'
import { Field, inputClass } from '@/components/ui/Field'
import { Sheet } from '@/components/ui/Sheet'
import { useLang } from '@/i18n/LanguageProvider'
import type { AdminVerificationCase } from '@/types/api'
import { LOW, StatusBadge, decisionOf, ocrLow, serviceName, whenLabel, type Decision } from './queue'

type Props = {
  c: AdminVerificationCase | null
  side: 'bottom' | 'right'
  busy: boolean
  /** Why the last decision did not go through. */
  error: string | null
  onClose: () => void
  onDecide: (c: AdminVerificationCase, d: Decision, note: string) => void
}

/** The API wants a reason of at least this many letters to send back or decline. */
const NOTE_MIN = 5

type CheckState = 'ok' | 'flag' | 'block'

/**
 * One applicant's AI results and the reviewer's decision. The AI never
 * rejects: a person approves, asks for more, or declines in their own name.
 * Under 18 cannot be approved at all.
 */
export function ReviewDrawer({ c, side, busy, error, onClose, onDecide }: Props) {
  const { t, lang, pick, fmt } = useLang()
  const v = t.admin.verification
  const d = v.drawer
  const [note, setNote] = useState('')
  const [short, setShort] = useState(false)
  // A new case starts with an empty reason.
  const [seen, setSeen] = useState(c?.id)
  if (seen !== c?.id) {
    setSeen(c?.id)
    setNote('')
    setShort(false)
  }
  const send = (x: AdminVerificationCase, dec: Decision) => {
    if (dec !== 'approved' && note.trim().length < NOTE_MIN) return setShort(true)
    onDecide(x, dec, note.trim())
  }

  return (
    <Sheet
      open={c !== null}
      onOpenChange={(o) => (o ? null : onClose())}
      side={side}
      title={c ? pick(c.workerName) : ''}
      description={c ? fill(d.submitted, { time: whenLabel(c.submittedAt, lang), service: pick(serviceName(c)) }) : undefined}
    >
      {c ? body(c) : null}
    </Sheet>
  )

  function body(c: AdminVerificationCase) {
    const decision = decisionOf(c)
    const minor = c.age < 18
    const ocr = ocrLow(c)
    const checks: { label: string; value: string; state: CheckState }[] = [
      { label: v.checks.ocr, value: fmt.pct(ocr), state: ocr < LOW ? 'flag' : 'ok' },
      { label: v.checks.face, value: fmt.pct(c.faceMatch), state: c.faceMatch < LOW ? 'flag' : 'ok' },
      { label: v.checks.tamper, value: v.tamper[c.tamper], state: c.tamper === 'clear' ? 'ok' : 'flag' },
      { label: v.checks.age, value: minor ? `${fmt.num(c.age)} · ${v.under}` : fmt.num(c.age), state: minor ? 'block' : 'ok' },
      { label: v.checks.duplicate, value: v.duplicate[c.duplicate], state: c.duplicate === 'none' ? 'ok' : 'flag' },
    ]

    return (
      <div className="grid gap-5">
        {minor && !decision ? null : <StatusBadge c={c} />}

        {minor ? (
          <p className="flex items-start gap-2.5 rounded-xl border border-alert/35 bg-alert/8 px-3.5 py-3 text-[14.5px] leading-snug text-ink [&:lang(bn)]:text-[15.5px]">
            <ShieldAlert aria-hidden className="mt-0.5 size-5 shrink-0 text-alert-700" />
            <span>
              <strong className="block font-bold text-alert-700">{v.status['blocked-review']}</strong>
              {d.minorNote}
            </span>
          </p>
        ) : null}

        <section aria-labelledby="ai-results" className="grid gap-2">
          <h3 id="ai-results" className="text-[15px] font-bold [&:lang(bn)]:text-[16px]">
            {d.checks}
          </h3>
          <ul className="divide-y divide-tin-300 rounded-xl border border-tin-300 bg-tin">
            {checks.map((x) => (
              <li key={x.label} data-state={x.state} className="flex items-center gap-3 px-3.5 py-2.5">
                <CheckIcon state={x.state} />
                <span className="min-w-0 flex-1 text-[14.5px] leading-snug [&:lang(bn)]:text-[15.5px]">{x.label}</span>
                <span
                  className={`tabular text-[14.5px] font-bold whitespace-nowrap [&:lang(bn)]:text-[15.5px] ${x.state === 'block' ? 'text-alert-700' : 'text-ink'}`}
                >
                  {x.value}
                </span>
              </li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="ocr-read" className="grid gap-2">
          <h3 id="ocr-read" className="text-[15px] font-bold [&:lang(bn)]:text-[16px]">
            {d.ocr}
          </h3>
          <dl className="grid gap-1.5">
            {c.ocr.map((f) => {
              const lowest = f.confidence === ocr && ocr < LOW
              return (
                <div
                  key={f.field.en}
                  className={`grid grid-cols-[minmax(0,7.5rem)_minmax(0,1fr)_auto] items-baseline gap-x-3 rounded-lg px-2 py-1 ${lowest ? 'bg-marigold/18' : ''}`}
                >
                  <dt className="text-[13.5px] text-ink-muted [&:lang(bn)]:text-[14.5px]">{pick(f.field)}</dt>
                  <dd className="min-w-0 text-[14.5px] font-semibold [&:lang(bn)]:text-[15.5px]">{pick(f.value)}</dd>
                  <dd className="tabular text-[13.5px] text-ink-muted [&:lang(bn)]:text-[14.5px]">
                    {lowest ? <span className="mr-1.5 font-semibold text-ink">{d.lowest}</span> : null}
                    {fmt.pct(f.confidence)}
                  </dd>
                </div>
              )
            })}
          </dl>
        </section>

        <section aria-labelledby="ai-flags" className="grid gap-2">
          <h3 id="ai-flags" className="text-[15px] font-bold [&:lang(bn)]:text-[16px]">
            {d.flags}
          </h3>
          {c.flags.length ? (
            <ul className="grid gap-1.5">
              {c.flags.map((f) => (
                <li key={f.en} className="flex items-start gap-2 text-[14.5px] leading-snug [&:lang(bn)]:text-[15.5px]">
                  <Flag aria-hidden className={`mt-0.5 size-4 shrink-0 ${minor ? 'text-alert-700' : 'text-marigold-700'}`} />
                  {pick(f)}
                </li>
              ))}
            </ul>
          ) : (
            <p className="flex items-center gap-2 text-[14.5px] text-ink-muted [&:lang(bn)]:text-[15.5px]">
              <CircleCheck aria-hidden className="size-4 text-ok-700" />
              {d.noFlags}
            </p>
          )}
        </section>

        <section
          aria-labelledby="decision"
          className="sticky -bottom-6 -mx-5 grid gap-3 border-t border-tin-300 bg-tin-50 px-5 pt-4 pb-6 shadow-[0_-8px_16px_-12px_color-mix(in_srgb,var(--color-ink)_30%,transparent)]"
        >
          <h3 id="decision" className="text-[15px] font-bold [&:lang(bn)]:text-[16px]">
            {d.decision}
          </h3>
          {decision ? (
            <div className="grid gap-1">
              <p className="text-[15px] font-semibold [&:lang(bn)]:text-[16px]">{fill(d.decided, { status: v.status[decision] })}</p>
              {c.decisionNote ? <Note>{c.decisionNote.replace(/^resubmit:\s*/, '')}</Note> : null}
            </div>
          ) : c.status === 'auto-approved' ? (
            <Note>{d.clearedNote}</Note>
          ) : (
            <>
              <Field label={d.note} hint={d.noteHint} error={short ? d.noteShort : undefined}>
                <textarea
                  rows={2}
                  value={note}
                  maxLength={500}
                  disabled={busy}
                  onChange={(e) => {
                    setNote(e.target.value)
                    setShort(false)
                  }}
                  className={`${inputClass} resize-y`}
                />
              </Field>
              {error ? (
                <p role="alert" className="text-[14px] leading-snug font-semibold text-alert-700 [&:lang(bn)]:text-[15px]">
                  {error}
                </p>
              ) : null}
              <div className="grid gap-2 sm:grid-cols-2">
                {c.status === 'needs-review' ? (
                  <Button variant="secondary" disabled={busy} onClick={() => send(c, 'approved')}>
                    <Check aria-hidden />
                    {d.approve}
                  </Button>
                ) : null}
                <Button variant="ghost" disabled={busy} className="border-ink/25! bg-tin-50 hover:bg-tin-200" onClick={() => send(c, 'info')}>
                  <MessageSquareReply aria-hidden />
                  {d.info}
                </Button>
              </div>
              <div className="grid gap-1.5 rounded-xl border border-dashed border-tin-300 p-3">
                <Button
                  variant="ghost"
                  disabled={busy}
                  className="justify-self-start border-alert/40! text-alert-700 hover:bg-alert/8"
                  onClick={() => send(c, 'declined')}
                >
                  <Ban aria-hidden />
                  {d.decline}
                </Button>
                <Note>{d.declineNote}</Note>
              </div>
            </>
          )}
        </section>
      </div>
    )
  }
}

function Note({ children }: { children: ReactNode }) {
  return <p className="text-[13.5px] leading-snug text-ink-muted [&:lang(bn)]:text-[14.5px]">{children}</p>
}

function CheckIcon({ state }: { state: CheckState }) {
  const cls = {
    ok: 'bg-ok text-tin-50',
    flag: 'bg-marigold text-ink',
    block: 'bg-alert text-tin-50',
  }[state]
  const Icon = state === 'ok' ? Check : state === 'flag' ? Flag : Ban
  return (
    <span aria-hidden className={`inline-flex size-7 shrink-0 items-center justify-center rounded-full ${cls}`}>
      <Icon className="size-4" strokeWidth={2.5} />
    </span>
  )
}
