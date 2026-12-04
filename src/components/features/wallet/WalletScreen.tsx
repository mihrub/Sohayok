'use client'

import { useState } from 'react'
import { Check, HandCoins } from 'lucide-react'
import { ActionDock, Col, ScreenHeading, screenRoot } from '@/components/features/booking/parts'
import { CONTRACT } from '@/components/features/shift/today'
import { Button } from '@/components/ui/Button'
import { getDemoWorkerId, getWallet, getWorker } from '@/data'
import { useLang } from '@/i18n/LanguageProvider'
import { AdvanceSheet } from './AdvanceSheet'
import { MoneyHelp } from './MoneyHelp'
import { PaySlips } from './PaySlips'
import { Payouts } from './Payouts'
import { WalletHero } from './WalletHero'

const worker = getWorker(getDemoWorkerId())!
const wallet = getWallet(worker.id)

/** The worker's wallet: balance, where pay arrived, pay slips with a voice receipt, and advances or loans. */
export function WalletScreen() {
  const { t, pick } = useLang()
  const w = t.wallet
  const [open, setOpen] = useState(false)
  const [requested, setRequested] = useState<number | null>(null)

  return (
    <div className={`${screenRoot} gap-5`}>
      <ScreenHeading title={w.title} lede={w.lede} />
      <Col>
      <WalletHero wallet={wallet} />
      <Payouts payouts={wallet.payouts} />
      </Col>

      <Col side>
      <PaySlips wallet={wallet} worker={pick(worker.name)} household={pick(CONTRACT.household.name)} />
      <MoneyHelp wallet={wallet} requested={requested} />

      </Col>

      <AdvanceSheet open={open} onOpenChange={setOpen} limit={wallet.advance.limit} onSent={setRequested} />

      <ActionDock>
        {requested === null ? (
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
    </div>
  )
}
