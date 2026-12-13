'use client'

import { dateLabel } from '@/components/features/booking/parts'
import { clock } from '@/components/features/landing/parts'
import { Badge } from '@/components/ui/Badge'
import { getServices } from '@/data'
import type { Lang } from '@/i18n/types'
import { useLang } from '@/i18n/LanguageProvider'
import { dhakaDay } from '@/lib/time'
import type { AdminVerificationCase } from '@/types/api'

const SERVICES = Object.fromEntries(getServices().map((s) => [s.id, s.name]))

/** What a reviewer decided. The AI itself never declines anyone. */
export type Decision = 'approved' | 'info' | 'declined'
/** What the AI did with the case. */
export type AiStatus = 'auto-approved' | 'needs-review' | 'blocked-review'

/** Below this the AI asks a person to look. */
export const LOW = 0.8
export const ocrLow = (c: AdminVerificationCase) => Math.min(...c.ocr.map((f) => f.confidence))
export const serviceName = (c: AdminVerificationCase) => SERVICES[c.service]

/** What the AI did. Only a case it sent to a person can be decided, and an under-18 case is always the blocked kind. */
export const aiStatus = (c: AdminVerificationCase): AiStatus =>
  c.status === 'approved' || c.status === 'rejected' ? (c.age < 18 ? 'blocked-review' : 'needs-review') : c.status

/** What a person decided, if anyone has. */
export const decisionOf = (c: AdminVerificationCase): Decision | undefined =>
  c.status === 'approved' ? 'approved' : c.status === 'rejected' ? (c.decisionNote?.startsWith('resubmit:') ? 'info' : 'declined') : undefined

/** Still waiting for a person. */
export const waiting = (c: AdminVerificationCase) => c.status === 'needs-review' || c.status === 'blocked-review'

/** Dhaka wall time of an instant: "14:05" today, else "3 December, 14:05". */
export function whenLabel(iso: string, lang: Lang): string {
  const local = new Date(Date.parse(iso) + 6 * 3_600_000).toISOString()
  const time = clock(local.slice(11, 16), lang)
  const day = local.slice(0, 10)
  return day === dhakaDay(new Date().toISOString()) ? time : `${dateLabel(day, lang, { year: false })}, ${time}`
}

/** What the AI did, or what a person decided since. */
export function StatusBadge({ c }: { c: AdminVerificationCase }) {
  const { t } = useLang()
  const s = t.admin.verification.status
  const key = decisionOf(c) ?? aiStatus(c)
  const tone = { approved: 'ok', info: 'info', declined: 'neutral', 'auto-approved': 'ok', 'needs-review': 'warn', 'blocked-review': 'alert' } as const
  return (
    <span data-testid="row-status">
      <Badge tone={tone[key]} className="whitespace-normal! py-1">
        {s[key]}
      </Badge>
    </span>
  )
}
