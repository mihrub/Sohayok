'use client'

import { Languages } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { useLang } from '@/i18n/LanguageProvider'
import type { Role } from './RoleStep'

type Props = { role: Role; busy?: boolean; error?: string; onAgree: () => void; onDecline: () => void }

export function ConsentStep({ role, busy = false, error, onAgree, onDecline }: Props) {
  const { t } = useLang()
  const c = t.login.consent
  // The NID line only applies to workers; households never share one.
  const items = c.items.filter((_, i) => i !== 1 || role === 'worker')
  return (
    <div className="grid gap-4 md:gap-5">
      <p className="text-[15px] text-ink-muted">{c.intro}</p>
      <ul className="grid gap-3">
        {items.map((item) => (
          <li key={item.what} className="rounded-xl border border-tin-300 bg-tin px-4 py-2.5">
            <p className="text-base leading-snug font-bold">{item.what}</p>
            <p className="mt-0.5 text-[15px] leading-snug text-ink-muted">{item.why}</p>
          </li>
        ))}
      </ul>
      <p className="flex items-center gap-2 text-sm font-medium text-ink-muted">
        <Languages aria-hidden className="size-[18px] shrink-0" />
        <span>
          {c.languageSaved}
          {c.languageName}
        </span>
      </p>
      {error ? (
        <p role="alert" className="text-sm font-medium text-alert-700">
          {error}
        </p>
      ) : null}
      <div className="grid gap-2.5">
        <Button size="lg" className="w-full" disabled={busy} onClick={onAgree}>
          {c.agree}
        </Button>
        <Button variant="ghost" className="w-full" disabled={busy} onClick={onDecline}>
          {c.notNow}
        </Button>
      </div>
    </div>
  )
}
