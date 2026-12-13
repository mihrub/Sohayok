'use client'

import { useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { CircleAlert, CircleCheck, IdCard, RefreshCw, WifiOff } from 'lucide-react'
import { dateLabel, momentLabel } from '@/components/features/booking/parts'
import { fill } from '@/components/features/landing/parts'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { getServices } from '@/data'
import { useLang } from '@/i18n/LanguageProvider'
import type { GatePassCheck } from '@/types/api'
import { smallText } from './parts'

const SERVICES = getServices()

type Props = {
  /** The API's answer, or null when it could not answer. */
  result: GatePassCheck | null
  /** False when the link carries no pass at all. */
  hasToken: boolean
}

/**
 * What a guard sees after scanning a worker's gate pass. "Not valid" and "could
 * not check" look different on purpose: a dropped connection must never read as
 * a fake pass and turn a worker away at the gate.
 */
export function PassCheck({ result, hasToken }: Props) {
  const { t, pick, lang } = useLang()
  const p = t.pass
  const router = useRouter()
  const [pending, start] = useTransition()
  const again = (
    <Button variant="secondary" className="w-full" disabled={pending} onClick={() => start(() => router.refresh())}>
      <RefreshCw aria-hidden />
      {p.again}
    </Button>
  )

  if (result?.valid) {
    const w = result.worker
    const work = w.services.map((id) => SERVICES.find((s) => s.id === id)).filter((s) => s !== undefined).map((s) => pick(s.name))
    return (
      <div className="app-screen app-single grid gap-4">
        <section aria-labelledby="pass-result" className="overflow-hidden rounded-2xl border-2 border-ok bg-tin-50 shadow-card">
          <div className="flex items-center gap-3 bg-ok px-4 py-3.5 text-tin-50">
            <CircleCheck aria-hidden className="size-7 shrink-0" strokeWidth={2.4} />
            <h1 id="pass-result" className="text-[20px] leading-snug font-bold [&:lang(bn)]:text-[21px]">
              {p.valid}
            </h1>
          </div>
          <div className="grid gap-4 p-4">
            <div className="flex items-center gap-3">
              <span aria-hidden className="inline-flex size-14 shrink-0 items-center justify-center rounded-full bg-green-700 text-[20px] font-bold text-tin-50">
                {w.initials}
              </span>
              <div className="grid min-w-0 gap-1">
                <p className="text-[21px] leading-snug font-bold [&:lang(bn)]:text-[22px]">{pick(w.name)}</p>
                <Badge tone={w.badge} className="justify-self-start">
                  {fill(t.verify.badgeName, { badge: t.verify.badges[w.badge] })}
                </Badge>
              </div>
            </div>
            <p className={`${smallText} text-ink`}>{p.validBody}</p>
            <dl className="grid gap-2 border-t border-tin-200 pt-3">
              <Row label={p.plate} value={pick(w.plateId)} />
              {work.length ? <Row label={p.services} value={work.join(', ')} /> : null}
              {w.verifiedOn ? <Row label={p.verifiedOn} value={dateLabel(w.verifiedOn, lang)} /> : null}
            </dl>
            <p className={`${smallText} tabular text-ink-muted`}>{fill(p.until, { time: momentLabel(result.expiresAt, lang) })}</p>
          </div>
        </section>
        <p className={`${smallText} flex items-start gap-2 rounded-xl border border-sky/45 bg-sky/10 px-3.5 py-3 font-semibold text-ink`}>
          <IdCard aria-hidden className="mt-0.5 size-[18px] shrink-0 text-sky-700" />
          {p.compare}
        </p>
      </div>
    )
  }

  const known = result !== null || !hasToken
  return (
    <div className="app-screen app-single grid gap-4">
      <section
        aria-labelledby="pass-result"
        className={`grid gap-2 rounded-2xl border-2 p-4 ${known ? 'border-alert-700 bg-alert/8' : 'border-tin-300 bg-tin-50'}`}
      >
        <div className="flex items-center gap-3">
          {known ? (
            <CircleAlert aria-hidden className="size-7 shrink-0 text-alert-700" strokeWidth={2.4} />
          ) : (
            <WifiOff aria-hidden className="size-7 shrink-0 text-ink-muted" strokeWidth={2.2} />
          )}
          <h1 id="pass-result" className="text-[20px] leading-snug font-bold [&:lang(bn)]:text-[21px]">
            {known ? p.invalid : p.unknown}
          </h1>
        </div>
        <p className={`${smallText} text-ink`}>
          {!hasToken ? p.noToken : result && !result.valid ? `${pick(result.reason)}${lang === 'bn' ? '।' : '.'} ${p.invalidBody}` : p.unknownBody}
        </p>
      </section>
      {hasToken ? again : null}
    </div>
  )
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="grid grid-cols-[7rem_minmax(0,1fr)] gap-3">
      <dt className={`${smallText} font-semibold text-ink-muted`}>{label}</dt>
      <dd className="tabular text-[16px] leading-snug font-bold [&:lang(bn)]:text-[17px]">{value}</dd>
    </div>
  )
}
