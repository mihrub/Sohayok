'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { CircleCheck, CircleMinus, LoaderCircle, MapPin, PhoneCall, Siren, UserRound } from 'lucide-react'
import { Tag, digits, fill } from '@/components/features/landing/parts'
import { smallText } from '@/components/features/verify/parts'
import { Button } from '@/components/ui/Button'
import { Sheet } from '@/components/ui/Sheet'
import { useLang } from '@/i18n/LanguageProvider'
import { api } from '@/lib/api'
import type { WorkerMe } from '@/types/api'

/** How long the SOS must be held before it fires. */
export const HOLD_MS = 1500
/** Letting go early drains the ring back, fast. */
const DRAIN_MS = 220
const RING_R = 88
const RING_C = 2 * Math.PI * RING_R

const easeOut = (x: number) => 1 - Math.pow(1 - x, 3)

type HoldProps = { onDone: () => void; describedBy: string }

/**
 * Hold-to-confirm: the ring fills linearly over 1.5s while the button is held
 * (pointer, or Space/Enter); letting go early drains it back in 220ms. Slow
 * where the person decides, fast where the system answers.
 */
function HoldButton({ onDone, describedBy }: HoldProps) {
  const { t } = useLang()
  const s = t.shift.sos
  const [progress, setProgress] = useState(0)
  const [holding, setHolding] = useState(false)
  const p = useRef(0)
  const raf = useRef<number | undefined>(undefined)
  const done = useRef(false)

  const stop = () => {
    if (raf.current !== undefined) cancelAnimationFrame(raf.current)
    raf.current = undefined
  }
  useEffect(() => stop, [])

  const set = (v: number) => {
    p.current = v
    setProgress(v)
  }

  const begin = useCallback(() => {
    if (done.current) return
    stop()
    setHolding(true)
    // Resume from wherever the ring is, so a quick re-press does not restart it.
    const t0 = performance.now() - p.current * HOLD_MS
    const tick = (now: number) => {
      const v = Math.min(1, (now - t0) / HOLD_MS)
      set(v)
      if (v >= 1) {
        done.current = true
        raf.current = undefined
        setHolding(false)
        try {
          navigator.vibrate?.(120)
        } catch {
          // no vibration motor
        }
        onDone()
        return
      }
      raf.current = requestAnimationFrame(tick)
    }
    raf.current = requestAnimationFrame(tick)
  }, [onDone])

  const release = useCallback(() => {
    if (done.current) return
    stop()
    setHolding(false)
    const from = p.current
    if (from <= 0) return
    const t0 = performance.now()
    const tick = (now: number) => {
      const x = Math.min(1, (now - t0) / DRAIN_MS)
      set(from * (1 - easeOut(x)))
      if (x < 1) raf.current = requestAnimationFrame(tick)
      else raf.current = undefined
    }
    raf.current = requestAnimationFrame(tick)
  }, [])

  const isKey = (k: string) => k === ' ' || k === 'Enter'

  return (
    <div className="relative grid size-[200px] place-items-center">
      <svg aria-hidden viewBox="0 0 200 200" className="absolute inset-0 size-full -rotate-90">
        <circle cx="100" cy="100" r={RING_R} fill="none" stroke="var(--color-tin-200)" strokeWidth="10" />
        <circle
          cx="100"
          cy="100"
          r={RING_R}
          fill="none"
          stroke="var(--color-alert-700)"
          strokeWidth="10"
          strokeLinecap="round"
          strokeDasharray={RING_C}
          strokeDashoffset={RING_C * (1 - progress)}
          opacity={progress > 0 ? 1 : 0}
        />
      </svg>
      <button
        type="button"
        data-testid="sos-hold"
        data-vaul-no-drag
        aria-describedby={describedBy}
        data-holding={holding || undefined}
        onPointerDown={(e) => {
          if (e.button !== 0) return
          e.currentTarget.setPointerCapture?.(e.pointerId)
          begin()
        }}
        onPointerUp={release}
        onPointerCancel={release}
        onKeyDown={(e) => {
          if (!isKey(e.key)) return
          e.preventDefault()
          if (!e.repeat) begin()
        }}
        onKeyUp={(e) => {
          if (!isKey(e.key)) return
          e.preventDefault()
          release()
        }}
        onBlur={release}
        onContextMenu={(e) => e.preventDefault()}
        className="relative grid size-[156px] touch-none place-items-center rounded-full border-4 border-tin-50 bg-alert text-tin-50 shadow-[0_3px_0_var(--color-alert-700),0_10px_24px_-8px_color-mix(in_srgb,var(--color-alert-700)_55%,transparent)] transition-[transform,background-color,box-shadow] duration-[160ms] ease-out select-none [-webkit-touch-callout:none] data-holding:scale-[0.97] data-holding:bg-alert-700 data-holding:shadow-[0_1px_0_var(--color-alert-700),0_4px_12px_-6px_color-mix(in_srgb,var(--color-alert-700)_50%,transparent)] motion-reduce:data-holding:scale-100"
      >
        <span className="grid justify-items-center gap-1">
          <Siren aria-hidden className="size-10" strokeWidth={2.1} />
          <span className="text-[19px] leading-tight font-bold [&:lang(bn)]:text-[20px]">{holding ? s.holding : s.hold}</span>
        </span>
      </button>
    </div>
  )
}

type SosProps = {
  /** Today's shift, so the safety desk knows where she is. */
  shiftId: string | null
  /** Where she last checked in today, as words; null before a check-in. */
  place: string | null
  contact: WorkerMe['private']['emergencyContact']
}

type Raised = { id: string; contactNotified: boolean }
type Phase = { kind: 'idle' } | { kind: 'sending' } | { kind: 'sent'; alert: Raised } | { kind: 'failed' }

/** The national hotline number the worker can always call. */
const HOTLINE = '16XXX'

/**
 * The red SOS button on the worker home. A tap opens an urgent sheet; holding
 * the big button there for 1.5s raises an alert to the safety desk, which also
 * texts her emergency contact. Nothing fires on a tap alone.
 */
export function SosButton({ shiftId, place, contact }: SosProps) {
  const { t, lang } = useLang()
  const s = t.shift.sos
  const [open, setOpen] = useState(false)
  const [phase, setPhase] = useState<Phase>({ kind: 'idle' })
  // Each try gets a fresh hold button, so a failed alert can be held again.
  const [attempt, setAttempt] = useState(0)
  const sentRef = useRef<HTMLHeadingElement>(null)

  useEffect(() => {
    if (phase.kind === 'sent') sentRef.current?.focus()
  }, [phase.kind])

  const onOpenChange = (o: boolean) => {
    if (!o && phase.kind === 'sending') return
    setOpen(o)
    // A closed alert starts fresh next time; the team was already told.
    if (!o)
      window.setTimeout(() => {
        setPhase({ kind: 'idle' })
        setAttempt((n) => n + 1)
      }, 300)
  }

  const raise = async () => {
    setPhase({ kind: 'sending' })
    try {
      const alert = await api.post<Raised>('/sos', shiftId ? { shiftId } : {})
      setPhase({ kind: 'sent', alert })
    } catch {
      setPhase({ kind: 'failed' })
      setAttempt((n) => n + 1)
    }
  }

  const sent = phase.kind === 'sent' ? phase.alert : null

  return (
    <>
      <button
        type="button"
        aria-haspopup="dialog"
        aria-label={s.label}
        onClick={() => setOpen(true)}
        className="press inline-flex min-h-13 shrink-0 items-center gap-2 rounded-2xl border-2 border-alert-700 bg-alert py-1 pr-3.5 pl-2.5 text-tin-50 shadow-[0_2px_0_var(--color-alert-700),0_6px_14px_-6px_color-mix(in_srgb,var(--color-alert-700)_60%,transparent)] hover:bg-alert-700"
      >
        <Siren aria-hidden className="size-6" strokeWidth={2.2} />
        <span aria-hidden className="grid justify-items-start leading-none">
          <span lang="en" className="text-[19px] font-bold tracking-[0.04em]">
            {s.button}
          </span>
          <span className="mt-1 text-[13px] font-semibold text-tin-50/95 [&:lang(bn)]:text-[14px]">{s.word}</span>
        </span>
      </button>

      <Sheet open={open} onOpenChange={onOpenChange} title={s.title} role="alertdialog">
        {sent ? (
          <div className="grid gap-4 pb-2">
            <div role="alert" className="grid justify-items-center gap-2 rounded-2xl border-2 border-alert/50 bg-alert/8 px-4 py-5 text-center">
              <span aria-hidden className="badge-pop inline-flex size-14 items-center justify-center rounded-full bg-alert text-tin-50" data-reveal>
                <Siren className="size-7" strokeWidth={2.2} />
              </span>
              <h3 ref={sentRef} tabIndex={-1} className="text-[1.35rem] leading-snug font-bold text-alert-700 outline-none [&:lang(bn)]:text-[1.45rem]">
                {s.sentTitle}
              </h3>
              <p className="text-[16px] leading-relaxed font-semibold text-ink [&:lang(bn)]:text-[17px]">{s.sentBody}</p>
              <p className={`${smallText} tabular text-ink-muted`}>{fill(s.alertId, { id: sent.id })}</p>
            </div>
            <dl className="grid rounded-2xl border border-tin-300 bg-tin-50 px-4 py-1">
              <div className="flex items-start gap-3 py-3">
                <MapPin aria-hidden className="mt-0.5 size-5 shrink-0 text-green-700" />
                <div className="grid min-w-0 gap-0.5">
                  <dt className={`${smallText} text-ink-muted`}>{s.place}</dt>
                  <dd className="text-[16px] leading-snug font-semibold [&:lang(bn)]:text-[17px]">{place ?? s.noPlace}</dd>
                </div>
                {place ? <CircleCheck aria-hidden className="ml-auto size-5 shrink-0 text-ok" /> : null}
              </div>
              <div className="flex items-start gap-3 border-t border-tin-200 py-3">
                <UserRound aria-hidden className="mt-0.5 size-5 shrink-0 text-green-700" />
                <div className="grid min-w-0 gap-0.5">
                  <dt className={`${smallText} text-ink-muted`}>{s.contact}</dt>
                  <dd className="tabular text-[16px] leading-snug font-semibold [&:lang(bn)]:text-[17px]">
                    {contact ? (
                      <>
                        {fill(s.contactValue, { name: contact.name, relation: contact.relation })}
                        <span className="block font-normal whitespace-nowrap text-ink-muted">{digits(contact.phoneMasked, lang)}</span>
                        {sent.contactNotified ? <span className="block font-normal text-ink">{s.contactTold}</span> : null}
                      </>
                    ) : (
                      s.noContact
                    )}
                  </dd>
                </div>
                {contact && sent.contactNotified ? <CircleCheck aria-hidden className="ml-auto size-5 shrink-0 text-ok" /> : <CircleMinus aria-hidden className="ml-auto size-5 shrink-0 text-ink-muted" />}
              </div>
            </dl>
            <p className={`${smallText} flex items-center gap-2 font-semibold text-ink`}>
              <PhoneCall aria-hidden className="size-[18px] shrink-0 text-green-700" />
              {fill(s.call, { n: digits(HOTLINE, lang) })}
            </p>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <Tag>{s.demo}</Tag>
              <Button variant="secondary" onClick={() => onOpenChange(false)}>
                {s.close}
              </Button>
            </div>
          </div>
        ) : (
          <div className="grid justify-items-center gap-4 pb-4 text-center">
            <p id="sos-instructions" className="max-w-[34ch] text-[16px] leading-relaxed text-ink [&:lang(bn)]:text-[17px]">
              {s.body}
            </p>
            {phase.kind === 'sending' ? (
              <p role="status" className="flex min-h-[200px] items-center gap-2 text-[17px] font-bold text-alert-700 [&:lang(bn)]:text-[18px]">
                <LoaderCircle aria-hidden className="size-6 animate-spin" />
                {s.sending}
              </p>
            ) : (
              <HoldButton key={attempt} onDone={() => void raise()} describedBy="sos-instructions" />
            )}
            {phase.kind === 'failed' ? (
              <p role="alert" className="max-w-[34ch] text-[16px] leading-relaxed font-semibold text-alert-700 [&:lang(bn)]:text-[17px]">
                {s.failed} {digits(HOTLINE, lang)}
              </p>
            ) : null}
            <Tag>{s.demo}</Tag>
          </div>
        )}
      </Sheet>
    </>
  )
}
