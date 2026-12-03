'use client'

import { CircleCheck, Clock, Sparkles } from 'lucide-react'
import type { Benefit } from '@/data'
import { useLang } from '@/i18n/LanguageProvider'

export type Status = Benefit['status']

const CHIP: Record<Status, { light: string; dark: string }> = {
  active: {
    light: 'border-ok-900 bg-ok-700 text-tin-50',
    dark: 'border-tin/35 bg-ok-700 text-tin-50',
  },
  eligible: {
    light: 'border-sky/45 bg-sky/12 text-sky-900',
    dark: 'border-sky/55 bg-sky/20 text-tin-50',
  },
  'coming-next': {
    light: 'border-tin-300 bg-tin-200 text-ink-muted',
    dark: 'border-tin/25 bg-tin/10 text-tin/85',
  },
}

const ICON = { active: CircleCheck, eligible: Sparkles, 'coming-next': Clock } as const

/** Active (solid green), Eligible (sky), Coming next (quiet tin): the same three everywhere. */
export function StatusChip({ status, onDark = false }: { status: Status; onDark?: boolean }) {
  const { t } = useLang()
  const Icon = ICON[status]
  return (
    <span
      className={`inline-flex min-h-7 shrink-0 items-center gap-1 rounded-full border px-2.5 text-[13px] leading-tight font-bold whitespace-nowrap [&:lang(bn)]:text-[14px] ${CHIP[status][onDark ? 'dark' : 'light']}`}
    >
      <Icon aria-hidden className="size-3.5" strokeWidth={2.6} />
      {t.benefits.status[status]}
    </span>
  )
}
