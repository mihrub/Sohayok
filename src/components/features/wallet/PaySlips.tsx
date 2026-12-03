'use client'

import { useState } from 'react'
import { ReceiptText } from 'lucide-react'
import { PaySlip, monthLabel, type Slip } from '@/components/features/attendance/PaySlip'
import { SectionTitle, Segmented, smallText } from '@/components/features/booking/parts'
import { fill } from '@/components/features/landing/parts'
import { VoicePrompt } from '@/components/features/shift/VoicePrompt'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import type { Wallet } from '@/data'
import { useLang } from '@/i18n/LanguageProvider'

type Props = {
  wallet: Wallet
  worker: string
  household: string
}

/** A month's slip: the three amounts, the voice receipt she can listen to, and the full slip in a sheet. */
export function PaySlips({ wallet, worker, household }: Props) {
  const { t, lang, pick, fmt } = useLang()
  const s = t.wallet.slips
  const [month, setMonth] = useState(wallet.payslips[0].month)
  const [open, setOpen] = useState(false)
  const slip = wallet.payslips.find((x) => x.month === month) ?? wallet.payslips[0]

  // The slip is paid on the 1st of the next month; the payout of that date says where it went.
  const [y, m] = slip.month.split('-').map(Number)
  const paidOn = `${m === 12 ? y + 1 : y}-${String((m % 12) + 1).padStart(2, '0')}-01`
  const payout = wallet.payouts.find((p) => p.date === paidOn)
  const full: Slip = {
    month: slip.month,
    gross: slip.gross,
    deductions: slip.deductions,
    net: slip.net,
    channel: payout?.channel === 'nagad' ? 'nagad' : 'bkash',
    date: paidOn,
    sandbox: false,
  }

  const rows = [
    { k: s.gross, v: fmt.taka(slip.gross) },
    { k: s.deductions, v: fmt.taka(slip.deductions) },
  ]

  return (
    <Card as="section" aria-labelledby="slips-title" className="grid gap-3.5">
      <SectionTitle id="slips-title">{s.title}</SectionTitle>
      <Segmented
        name="slip-month"
        legend={s.legend}
        hideLegend
        value={month}
        onChange={setMonth}
        options={wallet.payslips.map((x) => ({ value: x.month, label: monthLabel(x.month, lang).split(' ')[0] }))}
      />

      <dl className="grid">
        {rows.map((r) => (
          <div key={r.k} className="flex items-baseline justify-between gap-4 border-b border-tin-200 py-2">
            <dt className={`${smallText} text-ink-muted`}>{r.k}</dt>
            <dd className="tabular text-[16px] font-semibold [&:lang(bn)]:text-[17px]">{r.v}</dd>
          </div>
        ))}
        <div className="flex items-baseline justify-between gap-4 pt-2.5">
          <dt className="text-[16px] font-bold [&:lang(bn)]:text-[17px]">{s.net}</dt>
          <dd className="tabular text-[1.75rem] leading-none font-bold text-green-700">{fmt.taka(slip.net)}</dd>
        </div>
      </dl>

      <div className="grid gap-1.5">
        <h3 className={`${smallText} font-bold text-ink-muted`}>{s.voice}</h3>
        <VoicePrompt text={pick(slip.voiceReceipt)} spoken={slip.voiceReceipt.bn} />
      </div>

      <Button variant="ghost" className="-mx-1 justify-start px-2 text-green-700" onClick={() => setOpen(true)}>
        <ReceiptText aria-hidden />
        {s.open}
      </Button>

      <PaySlip
        slip={full}
        open={open}
        onOpenChange={setOpen}
        worker={worker}
        household={household}
        description={fill(s.same, { household })}
      />
    </Card>
  )
}
