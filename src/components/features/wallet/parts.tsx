'use client'

import { Wordmark } from '@/components/features/contract/PaymentSheet'
import type { PayoutChannel } from '@/types/api'

export type Channel = PayoutChannel

/** Where money lands, as a text wordmark in palette paint: bKash, Nagad, or Dutch-Bangla Bank (DBBL). */
export function ChannelMark({ channel }: { channel: Channel }) {
  if (channel === 'dbbl') {
    return (
      <span lang="en" className="inline-flex h-9 w-[84px] shrink-0 items-center justify-center rounded-lg bg-sky-900 text-[17px] font-bold tracking-[0.06em] text-tin-50">
        DBBL
      </span>
    )
  }
  return <Wordmark method={channel} />
}
