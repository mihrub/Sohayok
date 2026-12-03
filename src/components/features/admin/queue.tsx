'use client'

import { Badge } from '@/components/ui/Badge'
import { getServices, type VerificationCase } from '@/data'
import { useLang } from '@/i18n/LanguageProvider'

const SERVICES = Object.fromEntries(getServices().map((s) => [s.id, s.name]))

/** What a reviewer decided. The AI itself never declines anyone. */
export type Decision = 'approved' | 'info' | 'declined'

/** Below this the AI asks a person to look. */
export const LOW = 0.8
export const ocrLow = (c: VerificationCase) => Math.min(...c.ocr.map((f) => f.confidence))
export const time = (iso: string) => iso.slice(11, 16)
export const serviceName = (c: VerificationCase) => SERVICES[c.service]

/** What the AI did, or what a person decided since. */
export function StatusBadge({ c, decision }: { c: VerificationCase; decision?: Decision }) {
  const { t } = useLang()
  const s = t.admin.verification.status
  const key = decision ?? c.status
  const tone = { approved: 'ok', info: 'info', declined: 'neutral', 'auto-approved': 'ok', 'needs-review': 'warn', 'blocked-review': 'alert' } as const
  return (
    <span data-testid="row-status">
      <Badge tone={tone[key]} className="whitespace-normal! py-1">
        {s[key]}
      </Badge>
    </span>
  )
}
