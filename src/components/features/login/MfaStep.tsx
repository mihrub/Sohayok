'use client'

import { Button } from '@/components/ui/Button'
import { OTP_LENGTH, OtpInput } from '@/components/ui/OtpInput'
import { useLang } from '@/i18n/LanguageProvider'

type Props = { code: string; busy: boolean; error?: string; onChange: (code: string) => void; onVerify: () => void }

/** Second factor. Only shown when the API asks for it after the phone code. */
export function MfaStep({ code, busy, error, onChange, onVerify }: Props) {
  const { t } = useLang()
  const c = t.login.mfa
  const ready = code.length === OTP_LENGTH && !busy
  return (
    <form
      noValidate
      className="grid gap-5"
      onSubmit={(e) => {
        e.preventDefault()
        if (ready) onVerify()
      }}
    >
      <p id="mfa-hint" className="text-[15px] text-ink-muted">
        {c.hint}
      </p>
      <OtpInput
        value={code}
        onChange={onChange}
        groupLabel={c.groupLabel}
        digitLabel={t.login.otp.digit}
        invalid={Boolean(error)}
        describedBy={error ? 'mfa-error' : 'mfa-hint'}
      />
      {error ? (
        <p id="mfa-error" role="alert" className="text-sm font-medium text-alert-700">
          {error}
        </p>
      ) : null}
      <Button type="submit" size="lg" className="w-full" disabled={!ready}>
        {c.verify}
      </Button>
    </form>
  )
}
