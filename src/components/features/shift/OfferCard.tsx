'use client'

import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { toast } from 'sonner'
import { BriefcaseBusiness, CalendarDays, Check, Clock, ClipboardCheck, LoaderCircle, MapPin } from 'lucide-react'
import { dateLabel } from '@/components/features/booking/parts'
import { clock } from '@/components/features/landing/parts'
import { Panel, smallText } from '@/components/features/verify/parts'
import { Button } from '@/components/ui/Button'
import { OtpInput } from '@/components/ui/OtpInput'
import { useLang } from '@/i18n/LanguageProvider'
import { ApiError, api } from '@/lib/api'
import { errorText } from '@/lib/errors'
import type { ContractView } from '@/types/api'

type Sent = { demoCode?: string }

/**
 * A contract a household signed and paid for, waiting for her: the terms, then
 * "accept" sends a code to her phone, the same way the household signed.
 */
export function OfferCard({ offer }: { offer: ContractView }) {
  const { t, lang, pick, fmt } = useLang()
  const o = t.shift.offers
  const router = useRouter()
  const [sent, setSent] = useState<Sent | null>(null)
  const [code, setCode] = useState('')
  const [busy, setBusy] = useState(false)
  const [filled, setFilled] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [done, setDone] = useState(false)
  const id = `offer-${offer.key}`

  async function send() {
    setBusy(true)
    setError(null)
    try {
      const r = await api.post<Sent>(`/contracts/${encodeURIComponent(offer.key)}/otp`)
      setCode('')
      setFilled(false)
      setSent(r)
    } catch (e) {
      setError(errorText(e, t, lang))
    } finally {
      setBusy(false)
    }
  }

  async function accept() {
    if (code.length !== 6) return
    setBusy(true)
    setError(null)
    try {
      await api.post(`/contracts/${encodeURIComponent(offer.key)}/accept`, { code })
      setDone(true)
      // The card leaves with the refresh, so the toast is what tells her it worked.
      toast.success(o.done)
      router.refresh()
    } catch (e) {
      setError(e instanceof ApiError && e.code === 'otp_invalid' ? o.wrong : errorText(e, t, lang))
      setBusy(false)
    }
  }

  const rows = [
    { icon: Clock, label: o.hours, value: `${clock(offer.hours.start, lang)} – ${clock(offer.hours.end, lang)}` },
    ...(offer.startDate ? [{ icon: CalendarDays, label: o.start, value: dateLabel(offer.startDate, lang, { weekday: true }) }] : []),
    { icon: BriefcaseBusiness, label: o.leave, value: pick(offer.leave) },
  ]

  return (
    <section aria-labelledby={`${id}-title`} className="grid gap-3" data-testid="job-offer">
      <Panel className="grid gap-3.5 border-2 border-marigold-600/60">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="grid gap-0.5">
            <h2 id={`${id}-title`} className="text-[1.2rem] leading-snug font-bold [&:lang(bn)]:text-[1.3rem]">
              {o.title}
            </h2>
            <p className={`${smallText} flex items-center gap-1.5 text-ink-muted`}>
              <MapPin aria-hidden className="size-4 shrink-0 text-green-700" />
              {pick(offer.household.name)} · {pick(offer.household.area)}
            </p>
          </div>
          <div className="grid justify-items-end">
            <span className={`${smallText} text-ink-muted`}>{o.wage}</span>
            <span className="tabular text-[1.35rem] leading-tight font-bold text-green-700">{fmt.taka(offer.wage)}</span>
          </div>
        </div>

        <dl className="grid gap-2 border-t border-tin-200 pt-3 sm:grid-cols-2">
          {rows.map(({ icon: Icon, label, value }) => (
            <div key={label} className="flex items-start gap-2.5">
              <Icon aria-hidden className="mt-0.5 size-[18px] shrink-0 text-green-700" />
              <div className="grid min-w-0 gap-0.5">
                <dt className={`${smallText} text-ink-muted`}>{label}</dt>
                <dd className="tabular text-[15.5px] leading-snug font-semibold [&:lang(bn)]:text-[16.5px]">{value}</dd>
              </div>
            </div>
          ))}
        </dl>

        <div className="grid gap-1.5">
          <p className={`${smallText} font-semibold text-ink-muted`}>{o.duties}</p>
          <ul className="grid gap-1.5">
            {offer.duties.map((d) => (
              <li key={d.en} className="flex items-start gap-2 text-[15px] leading-snug font-semibold [&:lang(bn)]:text-[16px]">
                <ClipboardCheck aria-hidden className="mt-0.5 size-4 shrink-0 text-green-700" />
                {pick(d)}
              </li>
            ))}
          </ul>
          {offer.trialDay ? <p className={`${smallText} font-semibold text-ok-700`}>{o.trial}</p> : null}
        </div>

        {done ? (
          <p role="status" className="flex items-center gap-2 rounded-xl bg-ok/12 px-3.5 py-2.5 text-[16px] font-bold text-ok-700 [&:lang(bn)]:text-[17px]">
            <Check aria-hidden className="size-5" />
            {o.done}
          </p>
        ) : sent ? (
          <form
            className="grid gap-3 border-t border-tin-200 pt-3"
            onSubmit={(e) => {
              e.preventDefault()
              void accept()
            }}
          >
            <p id={`${id}-sent`} className={`${smallText} text-ink`}>
              {o.sent}
            </p>
            <OtpInput
              value={code}
              onChange={(v) => {
                setCode(v)
                setError(null)
              }}
              groupLabel={t.contract.otp.groupLabel}
              digitLabel={t.contract.otp.digit}
              invalid={Boolean(error)}
              describedBy={error ? `${id}-error` : `${id}-sent`}
              autofillCode={sent.demoCode}
              onAutofill={() => setFilled(true)}
            />
            {filled && !error ? <p className={`${smallText} font-semibold text-ok-700`}>{o.autofilled}</p> : null}
            <div className="flex flex-wrap gap-2">
              <Button type="submit" disabled={busy || code.length !== 6} className="flex-1">
                {busy ? <LoaderCircle aria-hidden className="animate-spin" /> : <Check aria-hidden />}
                {o.confirm}
              </Button>
              <Button variant="ghost" disabled={busy} onClick={() => void send()}>
                {o.resend}
              </Button>
            </div>
          </form>
        ) : (
          <Button disabled={busy} onClick={() => void send()} className="w-full">
            {busy ? <LoaderCircle aria-hidden className="animate-spin" /> : <Check aria-hidden />}
            {o.accept}
          </Button>
        )}

        {error ? (
          <p id={`${id}-error`} role="alert" className={`${smallText} font-semibold text-alert-700`}>
            {error}
          </p>
        ) : null}
      </Panel>
    </section>
  )
}
