'use client'

import { CircleCheck, ReceiptText, ShieldCheck } from 'lucide-react'
import { dateLabel, smallText } from '@/components/features/booking/parts'
import { ChannelMark, type Channel } from '@/components/features/wallet/parts'
import { fill } from '@/components/features/landing/parts'
import { Sheet } from '@/components/ui/Sheet'
import { useLang } from '@/i18n/LanguageProvider'

export type Slip = {
  /** "2026-12" */
  month: string
  gross: number
  deductions: number
  net: number
  /** Where the pay landed: shown to the worker, never to the household. */
  channel?: Channel
  /** ISO date paid */
  date: string
  /** The printed slip number. */
  code: string
  /** Paid through the sandbox checkout: no real money moved. */
  sandbox: boolean
}

/** "SH-2026-0412" and "2026-12" -> "PS-202612-0412". */
export const slipCode = (contractCode: string, month: string) => `PS-${month.replace('-', '')}-${contractCode.slice(-4)}`

/** "2026-12" -> "December 2026" / "ডিসেম্বর ২০২৬". */
export function monthLabel(month: string, lang: 'bn' | 'en') {
  return dateLabel(`${month}-01`, lang).replace(/^\S+\s/, '')
}

type Props = {
  slip: Slip | null
  open: boolean
  onOpenChange: (open: boolean) => void
  worker: string
  household: string
  /** Replaces the household-side line under the title (the worker's wallet says who else sees it). */
  description?: string
}

/** The digital pay slip: the same slip the worker sees in her wallet. */
export function PaySlip({ slip, open, onOpenChange, worker, household, description }: Props) {
  const { t, lang, fmt } = useLang()
  const p = t.attendance.slip
  const month = slip ? monthLabel(slip.month, lang) : ''
  const rows = slip
    ? [
        { k: p.rows.worker, v: worker },
        { k: p.rows.household, v: household },
        { k: p.rows.month, v: month },
        { k: p.rows.gross, v: fmt.taka(slip.gross) },
        { k: p.rows.deductions, v: fmt.taka(slip.deductions) },
        { k: p.rows.date, v: dateLabel(slip.date, lang) },
      ]
    : []

  return (
    <Sheet open={open} onOpenChange={onOpenChange} title={fill(p.title, { month })} description={description ?? fill(p.body, { worker })}>
      {slip ? (
        <article data-testid="pay-slip" className="mb-2 overflow-hidden rounded-2xl border border-tin-300 bg-tin-50 shadow-card">
          <div className="flex items-center justify-between gap-3 border-b-2 border-dashed border-tin-300 px-4 py-3.5">
            <div className="grid gap-0.5">
              <p className={`${smallText} font-semibold text-ink-muted`}>{p.no}</p>
              <p lang="en" className="tabular text-[1.25rem] leading-tight font-bold tracking-[0.02em] text-green-700">
                {slip.code}
              </p>
            </div>
            <ReceiptText aria-hidden className="size-8 text-green-700/70" />
          </div>
          <dl className="grid px-4 py-1.5">
            {rows.map((r) => (
              <div key={r.k} className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-0.5 border-t border-tin-200 py-2.5 first:border-t-0">
                <dt className={`${smallText} text-ink-muted`}>{r.k}</dt>
                <dd className="tabular text-[16px] font-semibold [&:lang(bn)]:text-[17px]">{r.v}</dd>
              </div>
            ))}
            {slip.channel ? (
              <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1.5 border-t border-tin-200 py-2.5">
                <dt className={`${smallText} text-ink-muted`}>{p.rows.channel}</dt>
                <dd>
                  <ChannelMark channel={slip.channel} />
                </dd>
              </div>
            ) : null}
            <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-0.5 border-t-2 border-ink/15 py-3">
              <dt className="text-[16px] font-bold [&:lang(bn)]:text-[17px]">{p.rows.net}</dt>
              <dd className="tabular text-[1.6rem] leading-none font-bold text-green-700">{fmt.taka(slip.net)}</dd>
            </div>
          </dl>
          <div className="grid gap-1.5 border-t border-tin-300 bg-ok/8 px-4 py-3">
            <p className={`${smallText} flex items-center gap-2 font-semibold text-ok-700`}>
              <ShieldCheck aria-hidden className="size-[18px] shrink-0" />
              {p.full}
            </p>
            {slip.sandbox ? (
              <p className={`${smallText} flex items-center gap-2 text-ink`}>
                <CircleCheck aria-hidden className="size-[18px] shrink-0 text-ok" />
                {p.sandbox}
              </p>
            ) : null}
          </div>
        </article>
      ) : null}
    </Sheet>
  )
}
