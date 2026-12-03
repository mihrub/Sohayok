'use client'

import { ChevronRight, CircleCheck } from 'lucide-react'
import { SectionTitle, dateLabel, smallText } from '@/components/features/booking/parts'
import { Wordmark } from '@/components/features/contract/PaymentSheet'
import { Tag, fill, possessive } from '@/components/features/landing/parts'
import { WaitBar } from '@/components/features/verify/parts'
import { Card } from '@/components/ui/Card'
import { useLang } from '@/i18n/LanguageProvider'
import { monthLabel, type Slip } from './PaySlip'

type Props = {
  wage: number
  name: string
  /** ISO date of the next scheduled salary. */
  next: string
  paying: boolean
  payMs: number
  paid: Slip | null
  history: Slip[]
  onOpen: (slip: Slip) => void
}

/** Salary: the amount, when and where it goes, and every pay slip both sides can open. */
export function SalaryCard({ wage, name, next, paying, payMs, paid, history, onOpen }: Props) {
  const { t, lang, fmt } = useLang()
  const s = t.attendance.salary
  const channel = t.home.salary.channels.bkash
  const slips = paid ? [paid, ...history] : history

  return (
    <Card as="section" aria-labelledby="salary-title" className="grid gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <SectionTitle id="salary-title">{s.title}</SectionTitle>
        <Tag>{t.landing.demoData}</Tag>
      </div>
      <div className="flex items-center justify-between gap-3">
        <p className="tabular flex flex-wrap items-baseline gap-x-2">
          <span className="text-[2.4rem] leading-none font-bold text-green-700">{fmt.taka(wage)}</span>
          <span className="text-[15px] font-semibold text-ink-muted [&:lang(bn)]:text-[16px]">{t.book.preview.perMonth}</span>
        </p>
        <Wordmark method="bkash" />
      </div>
      <p className={`${smallText} tabular text-ink`}>{fill(s.scheduled, { date: dateLabel(next, lang), of: possessive(name, lang), channel })}</p>
      <p className={`${smallText} text-ink-muted`}>{fill(s.direct, { name })}</p>

      {paying ? <WaitBar ms={payMs} tone="green" /> : null}
      {paid ? (
        <p role="status" className={`${smallText} flex items-center gap-2 rounded-xl border border-ok/30 bg-ok/10 px-3 py-2.5 font-semibold text-ok-700`}>
          <CircleCheck aria-hidden className="size-[18px] shrink-0" />
          {fill(s.paid, { of: possessive(name, lang), channel })}
        </p>
      ) : null}

      <div className="grid gap-1 border-t border-tin-200 pt-3">
        <h3 className={`${smallText} font-bold text-ink-muted`}>{s.history}</h3>
        <ul className="grid">
          {slips.map((slip) => {
            const month = monthLabel(slip.month, lang)
            return (
              <li key={slip.month}>
                <button
                  type="button"
                  onClick={() => onOpen(slip)}
                  aria-label={fill(s.open, { month })}
                  className="press -mx-2 flex min-h-12 w-[calc(100%+1rem)] items-center gap-3 rounded-xl px-2 text-left hover:bg-tin-200/70"
                >
                  <span className="flex-1 text-[16px] font-semibold [&:lang(bn)]:text-[17px]">{month}</span>
                  <span className="tabular text-[15px] text-ink-muted [&:lang(bn)]:text-[16px]">{fmt.taka(slip.net)}</span>
                  <CircleCheck aria-hidden className="size-[18px] shrink-0 text-ok" />
                  <ChevronRight aria-hidden className="size-[18px] shrink-0 text-ink-muted" />
                </button>
              </li>
            )
          })}
        </ul>
      </div>
    </Card>
  )
}
