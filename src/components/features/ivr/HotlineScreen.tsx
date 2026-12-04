'use client'

import { useEffect, useState } from 'react'
import { ArrowRight, Check, LoaderCircle, PhoneCall, RotateCcw } from 'lucide-react'
import { ActionDock, ScreenHeading, screenRoot } from '@/components/features/booking/parts'
import { clock, fill } from '@/components/features/landing/parts'
import { CheckInCard, type CheckPhase } from '@/components/features/shift/CheckInCard'
import { CHECKIN_TIME, CHECKOUT_TIME } from '@/components/features/shift/today'
import { Panel, ResultRow } from '@/components/features/verify/parts'
import { Button } from '@/components/ui/Button'
import { useLang } from '@/i18n/LanguageProvider'

const VERIFY_MS = 1000
const OK_MS = 700

type Stage = 'in' | 'out' | 'done'

/**
 * /partner/hotline: minimal hotline check-in and check-out verification page.
 */
export function HotlineScreen() {
  const { t, lang } = useLang()
  const h = t.ivr
  const sh = t.shift
  const hot = sh.checkIn.hotline

  const [stage, setStage] = useState<Stage>('in')
  const [phase, setPhase] = useState<CheckPhase>('idle')

  useEffect(() => {
    if (phase === 'busy') {
      const id = window.setTimeout(() => setPhase('ok'), VERIFY_MS)
      return () => window.clearTimeout(id)
    }
    if (phase === 'ok') {
      const id = window.setTimeout(() => {
        setStage((prev) => (prev === 'in' ? 'out' : 'done'))
        setPhase('idle')
      }, OK_MS)
      return () => window.clearTimeout(id)
    }
  }, [phase])

  const reset = () => {
    setStage('in')
    setPhase('idle')
  }

  const dock = (() => {
    if (stage === 'in') {
      const label = phase === 'idle' ? hot.inAction : phase === 'busy' ? hot.inVerifying : hot.inOk.replace(/\s*✓$/, '')
      const Icon = phase === 'idle' ? PhoneCall : phase === 'busy' ? LoaderCircle : Check
      return (
        <Button
          size="lg"
          className={`w-full ${phase === 'ok' ? 'border-ok-700! bg-ok-700! text-tin-50! opacity-100!' : ''}`}
          disabled={phase !== 'idle'}
          onClick={() => setPhase('busy')}
        >
          <Icon aria-hidden className={phase === 'busy' ? 'animate-spin' : undefined} />
          {label}
        </Button>
      )
    }
    if (stage === 'out') {
      const label = phase === 'idle' ? hot.outAction : phase === 'busy' ? hot.outVerifying : hot.outOk.replace(/\s*✓$/, '')
      const Icon = phase === 'idle' ? PhoneCall : phase === 'busy' ? LoaderCircle : Check
      return (
        <Button
          size="lg"
          className={`w-full ${phase === 'ok' ? 'border-ok-700! bg-ok-700! text-tin-50! opacity-100!' : ''}`}
          disabled={phase !== 'idle'}
          onClick={() => setPhase('busy')}
        >
          <Icon aria-hidden className={phase === 'busy' ? 'animate-spin' : undefined} />
          {label}
        </Button>
      )
    }
    return (
      <div className="flex flex-col gap-2.5 sm:flex-row sm:justify-end">
        <Button size="lg" variant="secondary" className="w-full sm:w-auto" onClick={reset}>
          <RotateCcw aria-hidden />
          {h.again}
        </Button>
        <Button href="/partner" size="lg" className="w-full sm:w-auto">
          {h.outcome.checkin.link}
          <ArrowRight aria-hidden />
        </Button>
      </div>
    )
  })()

  return (
    <div className={`${screenRoot} app-single gap-5`}>
      <ScreenHeading title={h.title} lede={h.lede} />

      {stage === 'in' ? <CheckInCard mode="in" phase={phase} busyMs={VERIFY_MS} /> : null}

      {stage === 'out' ? (
        <div className="grid gap-4">
          <Panel>
            <ResultRow
              state="done"
              title={fill(sh.working.checkedIn, { time: clock(CHECKIN_TIME, lang) })}
              chip={hot.inOk}
            />
          </Panel>
          <CheckInCard mode="out" phase={phase} busyMs={VERIFY_MS} />
        </div>
      ) : null}

      {stage === 'done' ? (
        <Panel className="grid gap-3.5">
          <ResultRow
            state="done"
            title={fill(sh.working.checkedIn, { time: clock(CHECKIN_TIME, lang) })}
            chip={hot.inOk}
          />
          <ResultRow
            state="done"
            title={fill(sh.confirm.checkedOut, { time: clock(CHECKOUT_TIME, lang) })}
            chip={hot.outOk}
          />
        </Panel>
      ) : null}

      <ActionDock>{dock}</ActionDock>
    </div>
  )
}
