'use client'

import { CircleCheck } from 'lucide-react'
import { SectionTitle, dateLabel, smallText } from '@/components/features/booking/parts'
import { Card } from '@/components/ui/Card'
import type { Wallet } from '@/data'
import { useLang } from '@/i18n/LanguageProvider'
import { ChannelMark } from './parts'

/** Every salary payment: where it landed, when, and how much. */
export function Payouts({ payouts }: { payouts: Wallet['payouts'] }) {
  const { t, lang, fmt } = useLang()
  const p = t.wallet.payouts

  return (
    <Card as="section" pad="none" aria-labelledby="payouts-title" className="grid">
      <SectionTitle id="payouts-title" className="px-4 pt-4 pb-2">
        {p.title}
      </SectionTitle>
      <ul className="grid">
        {payouts.map((x) => (
          <li key={x.date} className="flex items-center gap-3 border-t border-tin-200 px-4 py-3 first:border-t-0">
            <ChannelMark channel={x.channel} />
            <div className="grid min-w-0 flex-1">
              <p className="tabular text-[16px] leading-snug font-semibold [&:lang(bn)]:text-[17px]">{dateLabel(x.date, lang)}</p>
              <p className={`${smallText} text-ink-muted`}>{p.channels[x.channel]}</p>
            </div>
            <div className="grid justify-items-end">
              <p className="tabular text-[16px] leading-snug font-bold [&:lang(bn)]:text-[17px]">{fmt.taka(x.amount)}</p>
              <p className={`${smallText} flex items-center gap-1 font-semibold text-ok-700`}>
                <CircleCheck aria-hidden className="size-4 shrink-0" strokeWidth={2.4} />
                {p.paid}
              </p>
            </div>
          </li>
        ))}
      </ul>
    </Card>
  )
}
