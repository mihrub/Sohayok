'use client'

import { KeyRound, LocateFixed, PhoneIncoming, QrCode } from 'lucide-react'
import { Segmented, SectionTitle } from '@/components/features/booking/parts'
import { Tag, digits, fill } from '@/components/features/landing/parts'
import { Panel, ResultChip, WaitBar, bodyText, smallText } from '@/components/features/verify/parts'
import { OtpInput } from '@/components/ui/OtpInput'
import { useLang } from '@/i18n/LanguageProvider'
import { CHECKIN_CODE, METHODS, type Method } from './today'

export type CheckPhase = 'idle' | 'busy' | 'ok'

type Props = {
  method: Method
  onMethod: (m: Method) => void
  phase: CheckPhase
  busyMs: number
  otp: string
  onOtp: (otp: string) => void
  otpWrong: boolean
}

const ICONS = { qr: QrCode, otp: KeyRound, 'missed-call': PhoneIncoming } as const

/** The consent line under every check-in and check-out: location is read once, now. */
export function LocationNote() {
  const { t } = useLang()
  return (
    <p className={`${smallText} flex items-center gap-2 font-semibold text-ink-muted`}>
      <LocateFixed aria-hidden className="size-[18px] shrink-0 text-sky-700" />
      {t.shift.checkIn.location}
    </p>
  )
}

/**
 * Check-in, three ways: scan the household's QR, type the 4-digit code from
 * their phone, or give a free missed call to the hotline. The action itself
 * sits in the screen's dock; this card shows what each way needs.
 */
export function CheckInCard({ method, onMethod, phase, busyMs, otp, onOtp, otpWrong }: Props) {
  const { t, lang } = useLang()
  const c = t.shift.checkIn
  const busy = phase === 'busy'

  const status =
    phase === 'ok' ? (
      <ResultChip>{method === 'qr' ? c.qr.ok : method === 'otp' ? c.otp.ok : c.missed.ok}</ResultChip>
    ) : busy ? (
      <div className="grid gap-2">
        <p className={`${smallText} font-semibold text-sky-700`}>{method === 'qr' ? c.qr.scanning : method === 'otp' ? c.otp.checking : c.missed.waiting}</p>
        <WaitBar ms={busyMs} />
      </div>
    ) : null

  return (
    <section aria-labelledby="checkin-title" className="grid gap-3">
      <SectionTitle id="checkin-title">{c.title}</SectionTitle>
      <Segmented
        name="checkin-method"
        legend={c.legend}
        hideLegend
        size="lg"
        value={method}
        onChange={(m) => (busy || phase === 'ok' ? undefined : onMethod(m))}
        options={METHODS.map((m) => ({ value: m, label: c.methods[m], icon: ICONS[m] }))}
      />

      <Panel className="grid gap-3.5">
        {method === 'qr' ? (
          <div className="flex items-center gap-4">
            {/* Viewfinder: marigold corners on painted green, the code inside */}
            <div className="relative grid size-[120px] shrink-0 place-items-center overflow-hidden rounded-2xl bg-green-900">
              {[
                'top-2.5 left-2.5 border-t-4 border-l-4 rounded-tl-lg',
                'top-2.5 right-2.5 border-t-4 border-r-4 rounded-tr-lg',
                'bottom-2.5 right-2.5 border-b-4 border-r-4 rounded-br-lg',
                'bottom-2.5 left-2.5 border-b-4 border-l-4 rounded-bl-lg',
              ].map((pos) => (
                <span key={pos} aria-hidden className={`absolute size-6 border-marigold ${pos}`} />
              ))}
              <QrCode aria-hidden className={`size-[60px] ${phase === 'ok' ? 'text-marigold' : 'text-tin/85'}`} strokeWidth={1.6} />
              {busy ? <span aria-hidden className="scan-line absolute inset-x-4 h-0.5 rounded-full bg-marigold shadow-[0_2px_8px_var(--color-marigold)]" /> : null}
            </div>
            <div className="grid min-w-0 gap-1.5">
              <p className={`${bodyText} text-ink`}>{c.qr.body}</p>
              <p className={`${smallText} text-ink-muted`}>{c.qr.frame}</p>
            </div>
          </div>
        ) : null}

        {method === 'otp' ? (
          <>
            <p className={`${bodyText} text-ink`}>{c.otp.body}</p>
            <div className="mx-auto w-full max-w-[272px]">
              <OtpInput
                value={otp}
                onChange={onOtp}
                length={CHECKIN_CODE.length}
                autofill={false}
                groupLabel={c.otp.groupLabel}
                digitLabel={c.otp.digit}
                invalid={otpWrong}
                describedBy={otpWrong ? 'checkin-otp-error' : 'checkin-otp-demo'}
              />
            </div>
            <p id="checkin-otp-demo" className="flex justify-center">
              <Tag>{fill(c.otp.demo, { code: digits(CHECKIN_CODE, lang) })}</Tag>
            </p>
            {otpWrong ? (
              <p id="checkin-otp-error" role="alert" className={`${smallText} text-center font-semibold text-alert-700`}>
                {fill(c.otp.wrong, { code: digits(CHECKIN_CODE, lang) })}
              </p>
            ) : null}
          </>
        ) : null}

        {method === 'missed-call' ? (
          <>
            <p className={`${bodyText} text-ink`}>{c.missed.body}</p>
            <div className="flex items-center justify-center gap-3 rounded-2xl border border-green-700/25 bg-green-700/6 px-4 py-3">
              <PhoneIncoming aria-hidden className="size-8 shrink-0 text-green-700" />
              <div className="grid">
                <span className="tabular text-[2.1rem] leading-none font-bold tracking-[0.02em] text-green-700">{digits('16XXX', lang)}</span>
                <span className={`${smallText} mt-1 font-semibold text-ink-muted`}>{c.missed.hotline}</span>
              </div>
            </div>
          </>
        ) : null}

        <div role="status" className="empty:hidden">
          {status}
        </div>
      </Panel>

      <LocationNote />
    </section>
  )
}
