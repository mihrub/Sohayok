'use client'

import { ChevronRight, CircleCheck } from 'lucide-react'
import { SectionTitle, smallText } from '@/components/features/booking/parts'
import { fill } from '@/components/features/landing/parts'
import { Card } from '@/components/ui/Card'
import { useLang } from '@/i18n/LanguageProvider'
import type { HouseholdAttendance } from '@/types/api'
import { monthLabel, type Slip } from './PaySlip'

type Props = {
  salary: NonNullable<HouseholdAttendance['salary']>
  name: string
  slips: Slip[]
  onOpen: (slip: Slip) => void
}

/** Salary: the amount, whether this month is paid, and every pay slip both sides can open. */
export function SalaryCard({ salary, name, slips, onOpen }: Props) {
  const { t, lang, fmt } = useLang()
  const s = t.attendance.salary
  const month = monthLabel(salary.month, lang)

  return (
    <Card as="section" aria-labelledby="salary-title" className="grid gap-3">
      <SectionTitle id="salary-title">{s.title}</SectionTitle>
      <p className="tabular flex flex-wrap items-baseline gap-x-2">
        <span className="text-[2.4rem] leading-none font-bold text-green-700">{fmt.taka(salary.wage)}</span>
        <span className="text-[15px] font-semibold text-ink-muted [&:lang(bn)]:text-[16px]">{t.book.preview.perMonth}</span>
      </p>
      {salary.paid ? (
        <p role="status" className={`${smallText} flex items-center gap-2 rounded-xl border border-ok/30 bg-ok/10 px-3 py-2.5 font-semibold text-ok-700`}>
          <CircleCheck aria-hidden className="size-[18px] shrink-0" />
          {fill(s.paid, { month, name })}
        </p>
      ) : (
        <p className={`${smallText} tabular text-ink`}>{fill(s.due, { month, days: fmt.num(salary.confirmedDays) })}</p>
      )}
      <p className={`${smallText} text-ink-muted`}>{fill(s.direct, { name })}</p>

      {slips.length > 0 ? (
        <div className="grid gap-1 border-t border-tin-200 pt-3">
          <h3 className={`${smallText} font-bold text-ink-muted`}>{s.history}</h3>
          <ul className="grid">
            {slips.map((slip) => {
              const label = monthLabel(slip.month, lang)
              return (
                <li key={slip.month}>
                  <button
                    type="button"
                    onClick={() => onOpen(slip)}
                    aria-label={fill(s.open, { month: label })}
                    className="press -mx-2 flex min-h-12 w-[calc(100%+1rem)] items-center gap-3 rounded-xl px-2 text-left hover:bg-tin-200/70"
                  >
                    <span className="flex-1 text-[16px] font-semibold [&:lang(bn)]:text-[17px]">{label}</span>
                    <span className="tabular text-[15px] text-ink-muted [&:lang(bn)]:text-[16px]">{fmt.taka(slip.net)}</span>
                    <CircleCheck aria-hidden className="size-[18px] shrink-0 text-ok" />
                    <ChevronRight aria-hidden className="size-[18px] shrink-0 text-ink-muted" />
                  </button>
                </li>
              )
            })}
          </ul>
        </div>
      ) : null}
    </Card>
  )
}
