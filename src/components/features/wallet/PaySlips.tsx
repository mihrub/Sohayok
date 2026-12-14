'use client'

import { useState } from 'react'
import { ReceiptText } from 'lucide-react'
import { PaySlip, monthLabel, slipCode, type Slip } from '@/components/features/attendance/PaySlip'
import { SectionTitle, Segmented, smallText } from '@/components/features/booking/parts'
import { fill } from '@/components/features/landing/parts'
import { VoicePrompt } from '@/components/features/shift/VoicePrompt'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { useLang } from '@/i18n/LanguageProvider'
import { dhakaDay } from '@/lib/time'
import type { WorkerWallet } from '@/types/api'

type Props = {
  slips: WorkerWallet['payslips']
  /** Her name, as printed on the slip. */
  worker: string
}

/** One slip per household and month. */
const keyOf = (s: WorkerWallet['payslips'][number]) => `${s.month}:${s.contract.id}`

/** A month's slip: the three amounts, the voice receipt she can listen to, and the full slip in a sheet. */
export function PaySlips({ slips, worker }: Props) {
  const { t, lang, pick, fmt } = useLang()
  const s = t.wallet.slips
  const [chosen, setChosen] = useState(() => (slips[0] ? keyOf(slips[0]) : ''))
  const [open, setOpen] = useState(false)
  const slip = slips.find((x) => keyOf(x) === chosen) ?? slips[0]

  if (!slip) {
    return (
      <Card as="section" aria-labelledby="slips-title" className="grid gap-2">
        <SectionTitle id="slips-title">{s.title}</SectionTitle>
        <p className={`${smallText} text-ink-muted`}>{s.empty}</p>
      </Card>
    )
  }

  // With more than one household, each month's tab also says whose slip it is.
  const several = new Set(slips.map((x) => x.contract.id)).size > 1
  const household = pick(slip.contract.household)
  const full: Slip = {
    month: slip.month,
    gross: slip.gross,
    deductions: slip.deductions,
    net: slip.net,
    channel: slip.channel ?? undefined,
    date: dhakaDay(slip.paidAt),
    code: slipCode(slip.contract.id, slip.month),
    sandbox: !slip.synthetic,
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
        value={chosen}
        onChange={setChosen}
        options={slips.map((x) => {
          const month = monthLabel(x.month, lang).split(' ')[0]
          return { value: keyOf(x), label: several ? `${month} · ${pick(x.contract.household).split(' ')[0]}` : month }
        })}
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
