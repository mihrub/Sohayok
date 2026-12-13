'use client'

import { CircleCheck, Hourglass } from 'lucide-react'
import { SectionTitle, dateLabel, smallText } from '@/components/features/booking/parts'
import { Card } from '@/components/ui/Card'
import { useLang } from '@/i18n/LanguageProvider'
import type { WorkerWallet } from '@/types/api'
import { ChannelMark } from './parts'

/** Every salary payment: where it landed, when, and how much. */
export function Payouts({ payouts }: { payouts: WorkerWallet['payouts'] }) {
  const { t, lang, fmt } = useLang()
  const p = t.wallet.payouts

  return (
    <Card as="section" pad="none" aria-labelledby="payouts-title" className="grid">
      <SectionTitle id="payouts-title" className="px-4 pt-4 pb-2">
        {p.title}
      </SectionTitle>
      {payouts.length === 0 ? <p className={`${smallText} px-4 pb-4 text-ink-muted`}>{p.empty}</p> : null}
      <ul className="grid empty:hidden">
        {payouts.map((x) => (
          <li key={x.id} className="flex items-center gap-3 border-t border-tin-200 px-4 py-3 first:border-t-0">
            <ChannelMark channel={x.channel} />
            <div className="grid min-w-0 flex-1">
              <p className="tabular text-[16px] leading-snug font-semibold [&:lang(bn)]:text-[17px]">{dateLabel(x.date, lang)}</p>
              <p className={`${smallText} text-ink-muted`}>{p.channels[x.channel]}</p>
            </div>
            <div className="grid justify-items-end">
              <p className="tabular text-[16px] leading-snug font-bold [&:lang(bn)]:text-[17px]">{fmt.taka(x.amount)}</p>
              {x.status === 'paid' ? (
                <p className={`${smallText} flex items-center gap-1 font-semibold text-ok-700`}>
                  <CircleCheck aria-hidden className="size-4 shrink-0" strokeWidth={2.4} />
                  {p.paid}
                </p>
              ) : (
                <p className={`${smallText} flex items-center gap-1 font-semibold text-sky-700`}>
                  <Hourglass aria-hidden className="size-4 shrink-0" />
                  {p.pending}
                </p>
              )}
            </div>
          </li>
        ))}
      </ul>
    </Card>
  )
}
