'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { ArrowRight, Check, LoaderCircle, PhoneCall } from 'lucide-react'
import { ActionDock, ScreenHeading, dateLabel, screenRoot } from '@/components/features/booking/parts'
import { clock, fill } from '@/components/features/landing/parts'
import { CheckInCard, type CheckPhase } from '@/components/features/shift/CheckInCard'
import { currentShift } from '@/components/features/shift/current'
import { Panel, ResultRow, smallText } from '@/components/features/verify/parts'
import { Button } from '@/components/ui/Button'
import { useLang } from '@/i18n/LanguageProvider'
import { api, ApiError } from '@/lib/api'
import { errorText } from '@/lib/errors'
import type { IvrResult, WorkerToday } from '@/types/api'

/** How long the waiting bar runs: about one hotline round trip. */
const VERIFY_MS = 1500

type Stage = 'none' | 'in' | 'out' | 'done'

/**
 * /partner/hotline: check in and out the way a button phone does, with one
 * missed call each. In demo mode the call is simulated by the API; without it
 * the page tells her to call the number for real.
 */
export function HotlineScreen({ today }: { today: WorkerToday }) {
  const { t, lang } = useLang()
  const h = t.ivr
  const sh = t.shift
  const hot = sh.checkIn.hotline
  const router = useRouter()
  const shift = currentShift(today.shifts)
  const stage: Stage = !shift ? 'none' : !shift.checkIn ? 'in' : !shift.checkOut ? 'out' : 'done'

  const [phase, setPhase] = useState<CheckPhase>('idle')
  const [error, setError] = useState<string | null>(null)
  // Once the refreshed shift moves to the next stage, its button starts fresh.
  const [seen, setSeen] = useState(stage)
  if (seen !== stage) {
    setSeen(stage)
    setPhase('idle')
    setError(null)
  }

  async function call() {
    setPhase('busy')
    setError(null)
    try {
      await api.post<IvrResult>('/ivr/simulate', { scenario: 'checkin', keys: [] })
      setPhase('ok')
      router.refresh()
    } catch (err) {
      setPhase('idle')
      if (err instanceof ApiError && err.code === 'not_found') setError(hot.callForReal)
      else if (err instanceof ApiError && err.code === 'no_shift') setError(sh.none.title)
      else if (err instanceof ApiError && err.code === 'already_checked_out') router.refresh()
      else setError(errorText(err, t, lang))
    }
  }

  const checkedIn = shift?.checkIn ? (
    <ResultRow state="done" title={fill(sh.working.checkedIn, { time: clock(shift.checkIn.time, lang) })} chip={sh.checkIn.verified[shift.checkIn.method]} />
  ) : null

  const dock = (() => {
    if (stage === 'in' || stage === 'out') {
      const ok = stage === 'in' ? hot.inOk : hot.outOk
      const label = phase === 'idle' ? (stage === 'in' ? hot.inAction : hot.outAction) : phase === 'busy' ? (stage === 'in' ? hot.inVerifying : hot.outVerifying) : ok.replace(/\s*✓$/, '')
      const Icon = phase === 'idle' ? PhoneCall : phase === 'busy' ? LoaderCircle : Check
      return (
        <Button
          size="lg"
          className={`w-full ${phase === 'ok' ? 'border-ok-700! bg-ok-700! text-tin-50! opacity-100!' : ''}`}
          disabled={phase !== 'idle'}
          onClick={() => void call()}
        >
          <Icon aria-hidden className={phase === 'busy' ? 'animate-spin' : undefined} />
          {label}
        </Button>
      )
    }
    return (
      <Button href="/partner" size="lg" className="w-full sm:w-auto">
        {h.outcome.checkin.link}
        <ArrowRight aria-hidden />
      </Button>
    )
  })()

  return (
    <div className={`${screenRoot} app-single gap-5`}>
      <ScreenHeading title={h.title} lede={h.lede} />

      {stage === 'none' ? (
        <Panel className="grid gap-1">
          <p className="text-[17px] leading-snug font-bold [&:lang(bn)]:text-[18px]">{sh.none.title}</p>
          {today.next ? (
            <p className={`${smallText} text-ink-muted`}>
              {fill(sh.none.next, { date: dateLabel(today.next.date, lang, { weekday: true, year: false }), time: clock(today.next.start, lang) })}
            </p>
          ) : null}
        </Panel>
      ) : null}

      {stage === 'in' ? <CheckInCard mode="in" phase={phase} busyMs={VERIFY_MS} /> : null}

      {stage === 'out' ? (
        <div className="grid gap-4">
          <Panel>{checkedIn}</Panel>
          <CheckInCard mode="out" phase={phase} busyMs={VERIFY_MS} />
        </div>
      ) : null}

      {stage === 'done' && shift?.checkOut ? (
        <Panel className="grid gap-3.5">
          {checkedIn}
          <ResultRow
            state="done"
            title={fill(sh.confirm.checkedOut, { time: clock(shift.checkOut.time, lang) })}
            chip={sh.checkIn.verified[shift.checkOut.method]}
          />
        </Panel>
      ) : null}

      <ActionDock>
        <div className="grid gap-2">
          {error ? (
            <p role="alert" className={`${smallText} font-semibold text-alert-700`}>
              {error}
            </p>
          ) : null}
          {dock}
        </div>
      </ActionDock>
    </div>
  )
}
