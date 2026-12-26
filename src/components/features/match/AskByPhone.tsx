'use client'

import { useState } from 'react'
import { CircleCheck, CircleSlash, LoaderCircle, PhoneCall, PhoneMissed, PhoneOff } from 'lucide-react'
import { SectionTitle, smallText } from '@/components/features/booking/parts'
import { Tag, fill } from '@/components/features/landing/parts'
import { Button } from '@/components/ui/Button'
import { useLang } from '@/i18n/LanguageProvider'
import { ApiError } from '@/lib/api'
import { errorText } from '@/lib/errors'
import type { CallStatus, CallsView } from '@/types/api'
import { isOpen } from './useCalls'

/** Asks every matched helper at once, by phone, who is free. The answers land on their cards. */
export function AskByPhone({ view, waiting, onAsk }: { view: CallsView; waiting: boolean; onAsk: () => Promise<void> }) {
  const { t, lang, fmt } = useLang()
  const c = t.matches.calls
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const called = view.calls.filter((x) => x.status !== 'skipped')
  const done = called.filter((x) => !isOpen(x.status)).length
  const free = called.filter((x) => x.status === 'available').length
  const canAsk = view.calls.length === 0 || view.calls.some((x) => x.status === 'failed')
  const working = busy || waiting

  const ask = async () => {
    setBusy(true)
    setError(null)
    try {
      await onAsk()
    } catch (err) {
      setError(err instanceof ApiError && err.code === 'call_hours' ? c.hours : errorText(err, t, lang))
    } finally {
      setBusy(false)
    }
  }

  const summary = called.length
    ? waiting
      ? fill(c.progress, { n: fmt.num(done), total: fmt.num(called.length) })
      : free
        ? fill(c.free, { n: fmt.num(free) })
        : c.noneFree
    : view.calls.length
      ? c.noneCalled
      : null

  return (
    <section data-testid="ask-by-phone" aria-labelledby="ask-title" className="grid gap-3 rounded-2xl border border-tin-300 bg-tin-50 p-4 shadow-card">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <SectionTitle id="ask-title">{c.title}</SectionTitle>
        {view.simulated ? <Tag>{c.simulated}</Tag> : null}
      </div>
      <p className="max-w-[60ch] text-[15px] leading-relaxed text-ink-muted [&:lang(bn)]:text-[16px]">{c.body}</p>
      <p role="status" aria-atomic="true" className={`text-[15px] leading-snug font-bold text-green-700 empty:hidden [&:lang(bn)]:text-[16px]`}>
        {summary}
      </p>
      {error ? (
        <p role="alert" className={`${smallText} font-semibold text-alert-700`}>
          {error}
        </p>
      ) : null}
      {canAsk || working ? (
        <Button variant="secondary" className="w-full sm:w-auto sm:justify-self-start" disabled={working} onClick={() => void ask()}>
          {working ? <LoaderCircle aria-hidden className="animate-spin" /> : <PhoneCall aria-hidden />}
          {working ? c.calling : view.calls.length ? c.again : c.ask}
        </Button>
      ) : null}
    </section>
  )
}

const LOOK: Record<CallStatus, { icon: typeof PhoneCall; className: string }> = {
  queued: { icon: PhoneCall, className: 'border-sky-700/40 bg-sky/20 text-sky-800' },
  calling: { icon: PhoneCall, className: 'border-sky-700/40 bg-sky/20 text-sky-800' },
  available: { icon: CircleCheck, className: 'border-ok-700 bg-ok-700 text-tin-50' },
  unavailable: { icon: CircleSlash, className: 'border-tin-300 bg-tin text-ink' },
  no_answer: { icon: PhoneMissed, className: 'border-tin-300 bg-tin text-ink' },
  failed: { icon: PhoneOff, className: 'border-alert-700/40 bg-tin-50 text-alert-700' },
  skipped: { icon: PhoneOff, className: 'border-tin-300 bg-tin text-ink-muted' },
}

/** What one helper answered, on her card: always an icon and words, never colour alone. */
export function CallAnswer({ status }: { status: CallStatus }) {
  const { t } = useLang()
  const { icon: Icon, className } = LOOK[status]
  return (
    <p data-testid="call-answer" data-status={status} className={`inline-flex min-h-8 items-center gap-1.5 justify-self-start rounded-full border px-3 py-1 text-[14px] leading-snug font-bold [&:lang(bn)]:text-[15px] ${className}`}>
      <Icon aria-hidden className="size-4 shrink-0" />
      {t.matches.calls.status[status]}
    </p>
  )
}
