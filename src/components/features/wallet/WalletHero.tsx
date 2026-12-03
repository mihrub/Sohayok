'use client'

import { PiggyBank, ShieldCheck } from 'lucide-react'
import { dateLabel, smallText } from '@/components/features/booking/parts'
import { Tag, fill } from '@/components/features/landing/parts'
import type { Wallet } from '@/data'
import { useLang } from '@/i18n/LanguageProvider'
import { ChannelMark } from './parts'

/** Balance on painted green: what arrived and where, her savings, 0% commission, and who pays it out. */
export function WalletHero({ wallet }: { wallet: Wallet }) {
  const { t, lang, fmt } = useLang()
  const w = t.wallet
  const last = wallet.payouts[0]

  return (
    <section
      aria-labelledby="balance-title"
      className="surface-dark grid gap-4 rounded-2xl bg-green-900 bg-[radial-gradient(120%_80%_at_50%_0%,var(--color-green-800),var(--color-green-900)_70%)] p-4 shadow-card"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="balance-title" className="text-[15px] font-semibold text-tin/85 [&:lang(bn)]:text-[16px]">
          {w.balance}
        </h2>
        <Tag tone="dark">{t.landing.demoData}</Tag>
      </div>
      <div className="flex items-end justify-between gap-3">
        <div className="grid min-w-0 gap-1.5">
          <p className="tabular text-[2.6rem] leading-none font-bold text-tin-50">{fmt.taka(wallet.balance)}</p>
          <p className="tabular text-[15px] leading-snug text-tin/90 [&:lang(bn)]:text-[16px]">{fill(w.received, { date: dateLabel(last.date, lang) })}</p>
        </div>
        <ChannelMark channel={last.channel} />
      </div>
      <dl className="grid grid-cols-2 gap-3 border-t border-tin/15 pt-3.5">
        <div className="grid gap-0.5">
          <dt className={`${smallText} flex items-center gap-1.5 text-tin/85`}>
            <PiggyBank aria-hidden className="size-[18px] shrink-0 text-marigold" />
            {w.savings}
          </dt>
          <dd className="tabular text-[1.35rem] leading-tight font-bold text-tin-50">{fmt.taka(wallet.savings)}</dd>
        </div>
        <div className="grid gap-0.5">
          <dt className={`${smallText} text-tin/85`}>{w.commission}</dt>
          <dd className="tabular text-[1.35rem] leading-tight font-bold text-marigold">{fmt.pct(0)}</dd>
        </div>
      </dl>
      <p className={`${smallText} flex items-start gap-2 rounded-xl bg-tin/8 px-3 py-2.5 font-semibold text-tin/95`}>
        <ShieldCheck aria-hidden className="mt-0.5 size-[18px] shrink-0 text-marigold" />
        {w.licensed}
      </p>
    </section>
  )
}
