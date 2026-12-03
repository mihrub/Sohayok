'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/Button'
import { DEMO_OTP, OTP_LENGTH, OtpInput } from '@/components/ui/OtpInput'
import { useLang } from '@/i18n/LanguageProvider'
import { toBanglaDigits } from '@/i18n/format'

export { DEMO_OTP }

type Props = {
  phone: string
  otp: string
  onChange: (otp: string) => void
  onVerify: () => void
  onChangeNumber: () => void
}

/** Six boxes. The demo code lands 800ms after the step opens, as if the SMS had arrived. */
export function OtpStep({ phone, otp, onChange, onVerify, onChangeNumber }: Props) {
  const { t, lang } = useLang()
  const local = (s: string) => (lang === 'bn' ? toBanglaDigits(s) : s)
  const c = t.login.otp
  const [autofilled, setAutofilled] = useState(false)
  const [wrong, setWrong] = useState(false)
  const [pending, setPending] = useState(otp.length === 0)

  const ready = otp.length === OTP_LENGTH

  return (
    <div className="grid gap-5">
      <p className="text-[15px] text-ink-muted">
        {c.sentTo} <span className="tabular font-semibold text-ink">{local(phone)}</span>
      </p>

      <OtpInput
        value={otp}
        onChange={(v) => {
          onChange(v)
          setWrong(false)
        }}
        groupLabel={c.groupLabel}
        digitLabel={c.digit}
        invalid={wrong}
        describedBy={wrong ? 'otp-error' : 'otp-status'}
        onAutofill={(filled) => {
          setAutofilled(filled)
          setPending(false)
        }}
      />

      <p id="otp-status" role="status" className="min-h-5 text-sm font-medium text-ok-700">
        {autofilled ? c.autofilled : pending && otp.length < OTP_LENGTH ? c.waiting : ''}
      </p>
      {wrong ? (
        <p id="otp-error" role="alert" className="-mt-3 text-sm font-medium text-alert-700">
          {c.wrong}
        </p>
      ) : null}

      <Button
        size="lg"
        className="w-full"
        disabled={!ready}
        onClick={() => {
          if (otp === DEMO_OTP) onVerify()
          else setWrong(true)
        }}
      >
        {c.verify}
      </Button>
      <Button variant="ghost" onClick={onChangeNumber} className="w-full">
        {c.change}
      </Button>
    </div>
  )
}
