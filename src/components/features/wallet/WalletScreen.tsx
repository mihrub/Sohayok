'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Check, HandCoins } from 'lucide-react'
import { ActionDock, Col, ScreenHeading, screenRoot } from '@/components/features/booking/parts'
import { Button } from '@/components/ui/Button'
import { useLang } from '@/i18n/LanguageProvider'
import type { WorkerMe, WorkerWallet } from '@/types/api'
import { AdvanceSheet, STEP } from './AdvanceSheet'
import { MoneyHelp } from './MoneyHelp'
import { PaySlips } from './PaySlips'
import { Payouts } from './Payouts'
import { WalletHero } from './WalletHero'

/** The worker's wallet: what arrived, where pay landed, pay slips with a voice receipt, and advances or loans. */
export function WalletScreen({ me, wallet }: { me: WorkerMe; wallet: WorkerWallet }) {
  const { t, pick } = useLang()
  const w = t.wallet
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const requested = wallet.requests.find((r) => r.kind === 'advance') ?? null
  const canAsk = requested === null && wallet.advance.eligible && wallet.advance.limit >= STEP

  return (
    <div className={`${screenRoot} gap-5`}>
      <ScreenHeading title={w.title} lede={w.lede} />
      <Col>
        <WalletHero wallet={wallet} />
        <Payouts payouts={wallet.payouts} />
      </Col>

      <Col side>
        <PaySlips slips={wallet.payslips} worker={pick(me.name)} />
        <MoneyHelp wallet={wallet} requested={requested} />
      </Col>

      {canAsk ? <AdvanceSheet open={open} onOpenChange={setOpen} limit={wallet.advance.limit} onSent={() => router.refresh()} /> : null}

      {canAsk || requested ? (
        <ActionDock>
          {canAsk ? (
            <Button size="lg" className="w-full" onClick={() => setOpen(true)}>
              <HandCoins aria-hidden />
              {w.dock}
            </Button>
          ) : (
            <Button size="lg" className="w-full border-ok-700! bg-ok-700! text-tin-50! opacity-100!" disabled>
              <Check aria-hidden />
              {w.dockSent}
            </Button>
          )}
        </ActionDock>
      ) : null}
    </div>
  )
}
