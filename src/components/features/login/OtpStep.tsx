'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/Button'
import { OTP_LENGTH, OtpInput } from '@/components/ui/OtpInput'
import { useLang } from '@/i18n/LanguageProvider'
import { toBanglaDigits } from '@/i18n/format'

type Props = {
  phone: string
  otp: string
  /** Only for demo accounts in demo mode: the API shows their code on screen. */
  demoCode?: string
  busy: boolean
  error?: string
  notice?: string
  onChange: (otp: string) => void
  onVerify: () => void
  onResend: () => void
  onChangeNumber: () => void
}

/** Six boxes. A demo account's code lands 800ms after it arrives, as if the SMS had come. */
export function OtpStep({ phone, otp, demoCode, busy, error, notice, onChange, onVerify, onResend, onChangeNumber }: Props) {
  const { t, lang } = useLang()
  const local = (s: string) => (lang === 'bn' ? toBanglaDigits(s) : s)
  const c = t.login.otp
  const [autofilled, setAutofilled] = useState(false)

  const ready = otp.length === OTP_LENGTH && !busy
  const status = autofilled ? c.autofilled : (notice ?? (demoCode ? (otp.length < OTP_LENGTH ? c.waiting : '') : c.typeIt))

  return (
    <form
      noValidate
      className="grid gap-5"
      onSubmit={(e) => {
        e.preventDefault()
        if (ready) onVerify()
      }}
    >
      <p className="text-[15px] text-ink-muted">
        {c.sentTo} <span className="tabular font-semibold text-ink">{local(phone)}</span>
      </p>

      <OtpInput
        value={otp}
        onChange={onChange}
        groupLabel={c.groupLabel}
        digitLabel={c.digit}
        invalid={Boolean(error)}
        describedBy={error ? 'otp-error' : 'otp-status'}
        autofillCode={demoCode}
        onAutofill={setAutofilled}
      />

      <p id="otp-status" role="status" className="min-h-5 text-sm font-medium text-ok-700">
        {status}
      </p>
      {error ? (
        <p id="otp-error" role="alert" className="-mt-3 text-sm font-medium text-alert-700">
          {error}
        </p>
      ) : null}

      <Button type="submit" size="lg" className="w-full" disabled={!ready}>
        {c.verify}
      </Button>
      <div className="grid grid-cols-2 gap-2.5">
        <Button type="button" variant="ghost" onClick={onChangeNumber} disabled={busy}>
          {c.change}
        </Button>
        <Button type="button" variant="ghost" onClick={onResend} disabled={busy}>
          {c.resend}
        </Button>
      </div>
    </form>
  )
}
