'use client'

import Link from 'next/link'
import type { ReactNode } from 'react'
import { CircleCheck, Hourglass, HandCoins, Landmark, MessageCircle, TrendingUp, type LucideIcon } from 'lucide-react'
import { SectionTitle, bodyText, smallText } from '@/components/features/booking/parts'
import { fill } from '@/components/features/landing/parts'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { useLang } from '@/i18n/LanguageProvider'
import type { WorkerWallet } from '@/types/api'

type Props = {
  wallet: WorkerWallet
  /** Her open advance request, if any: waiting for a person, or approved. */
  requested: WorkerWallet['requests'][number] | null
}

/** Earned-wage advance and the interest-free loan: what she qualifies for and how it is paid back. */
export function MoneyHelp({ wallet, requested }: Props) {
  const { t, fmt } = useLang()
  const h = t.wallet.help

  return (
    <section aria-labelledby="help-title" className="grid gap-3">
      <SectionTitle id="help-title">{h.title}</SectionTitle>

      <Offer
        icon={HandCoins}
        title={h.advance.title}
        eligible={wallet.advance.eligible}
        limit={fill(h.upTo, { n: fmt.taka(wallet.advance.limit) })}
        body={h.advance.body}
        repay={h.advance.repay}
      >
        <div data-testid="advance-status" role="status" className="empty:hidden">
          {requested !== null ? (
            <p className={`${smallText} tabular flex items-start gap-2 rounded-xl border border-sky/45 bg-sky/10 px-3 py-2.5 font-semibold text-sky-900`}>
              <Hourglass aria-hidden className="mt-0.5 size-[18px] shrink-0 text-sky-700" />
              {fill(requested.status === 'approved' ? t.wallet.approved : t.wallet.status, { amount: fmt.taka(requested.amount) })}
            </p>
          ) : null}
        </div>
      </Offer>

      <Offer
        icon={Landmark}
        title={h.loan.title}
        eligible={wallet.loan.eligible}
        limit={fill(h.upTo, { n: fmt.taka(wallet.loan.limit) })}
        rate={h.loan.rate}
        body={h.loan.body}
        repay={h.loan.repay}
      >
        <Button href="/support" variant="secondary" className="w-full whitespace-normal">
          <MessageCircle aria-hidden />
          {h.loan.talk}
        </Button>
      </Offer>

      <p className={`${smallText} flex flex-wrap items-center gap-x-2 gap-y-1 rounded-xl border border-green-700/20 bg-green-700/6 px-3 py-2.5`}>
        <TrendingUp aria-hidden className="size-[18px] shrink-0 text-green-700" />
        <span className="font-semibold text-ink">{h.grows}</span>
        <Link href="/partner/score" className="inline-flex min-h-11 items-center font-semibold text-green-700 underline">
          {h.score}
        </Link>
      </p>
    </section>
  )
}

type OfferProps = {
  icon: LucideIcon
  title: string
  eligible: boolean
  limit: string
  rate?: string
  body: string
  repay: string
  children?: ReactNode
}

function Offer({ icon: Icon, title, eligible, limit, rate, body, repay, children }: OfferProps) {
  const { t } = useLang()
  return (
    <Card className="grid gap-2.5">
      <div className="flex items-start gap-3">
        <span aria-hidden className="inline-flex size-12 shrink-0 items-center justify-center rounded-2xl bg-marigold text-ink shadow-[0_2px_0_var(--color-marigold-700)]">
          <Icon className="size-6" strokeWidth={2.1} />
        </span>
        <div className="grid min-w-0 flex-1 gap-1">
          <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
            <h3 className="text-[17px] leading-snug font-bold [&:lang(bn)]:text-[18px]">{title}</h3>
            {eligible ? (
              <span className="inline-flex min-h-7 items-center gap-1 rounded-full border border-ok/30 bg-ok/10 px-2.5 text-[13px] font-bold text-ok-700 [&:lang(bn)]:text-[14px]">
                <CircleCheck aria-hidden className="size-3.5" strokeWidth={2.6} />
                {t.wallet.help.eligible}
              </span>
            ) : null}
          </div>
          <p className="tabular flex flex-wrap items-baseline gap-x-2.5">
            <span className="text-[1.5rem] leading-tight font-bold text-green-700">{limit}</span>
            {rate ? <span className="text-[16px] font-bold text-ok-700 [&:lang(bn)]:text-[17px]">{rate}</span> : null}
          </p>
        </div>
      </div>
      <p className={`${bodyText} text-ink`}>{body}</p>
      <p className={`${smallText} text-ink-muted`}>{repay}</p>
      {children}
    </Card>
  )
}
