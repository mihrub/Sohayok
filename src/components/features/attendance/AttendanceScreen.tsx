'use client'

import { useEffect, useMemo, useState } from 'react'
import { LoaderCircle, ReceiptText, ShieldCheck, Wallet } from 'lucide-react'
import { useStoredBooking } from '@/components/features/booking/booking'
import { ActionDock, Col, DEMO_TODAY, ScreenHeading, SectionTitle, screenRoot } from '@/components/features/booking/parts'
import { clock, fill, possessive } from '@/components/features/landing/parts'
import { Card } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { getContract, getDemoWorkerId, getShifts, getWallet } from '@/data'
import { useLang } from '@/i18n/LanguageProvider'
import { EmojiRating } from './EmojiRating'
import { MonthlyReview } from './MonthlyReview'
import { PaySlip, monthLabel, type Slip } from './PaySlip'
import { SalaryCard } from './SalaryCard'
import { ShiftTable } from './ShiftTable'

const WORKER_ID = getDemoWorkerId()
const today = getShifts().find((s) => s.date === DEMO_TODAY)!
const wallet = getWallet(WORKER_ID)
const PAY_MS = 1200

/** Salary is paid on the 1st: each month's slip is settled on the 1st of the next. */
const paidOn = (month: string) => {
  const [y, m] = month.split('-').map(Number)
  return new Date(Date.UTC(y, m, 1)).toISOString().slice(0, 10)
}
const HISTORY: Slip[] = wallet.payslips.map((p) => {
  const date = paidOn(p.month)
  const payout = wallet.payouts.find((x) => x.date === date)
  return { month: p.month, gross: p.gross, deductions: p.deductions, net: p.net, channel: payout?.channel === 'nagad' ? 'nagad' : 'bkash', date, sandbox: false }
})
/** The next scheduled salary: a month after the last payout. */
const NEXT = (() => {
  const [y, m, d] = wallet.payouts[0].date.split('-').map(Number)
  return new Date(Date.UTC(y, m, d)).toISOString().slice(0, 10)
})()

/** Household attendance: today's verified shift and rating, the week, salary with pay slips, and the monthly review. */
export function AttendanceScreen() {
  const { t, lang, pick } = useLang()
  const a = t.attendance
  const booking = useStoredBooking()
  const contract = useMemo(() => getContract(WORKER_ID, booking), [booking])
  const worker = pick(contract.worker.name)
  const first = worker.split(' ')[0]
  const household = pick(contract.household.name)

  const [paying, setPaying] = useState(false)
  const [paid, setPaid] = useState<Slip | null>(null)
  const [slip, setSlip] = useState<Slip | null>(null)
  const [open, setOpen] = useState(false)

  useEffect(() => {
    if (!paying) return
    const id = window.setTimeout(() => {
      const s: Slip = { month: DEMO_TODAY.slice(0, 7), gross: contract.wage, deductions: 0, net: contract.wage, channel: 'bkash', date: DEMO_TODAY, sandbox: true }
      setPaying(false)
      setPaid(s)
      setSlip(s)
      setOpen(true)
    }, PAY_MS)
    return () => window.clearTimeout(id)
  }, [paying, contract.wage])

  const openSlip = (s: Slip) => {
    setSlip(s)
    setOpen(true)
  }

  const conf = today.confirmation
  const lastMonth = monthLabel(HISTORY[0].month, lang)

  return (
    <div className={`${screenRoot} gap-6`}>
      <ScreenHeading title={a.title} lede={fill(a.lede, { of: possessive(first, lang) })} />

      <Col side sticky>
      <Card as="section" aria-labelledby="today-title" className="grid gap-3.5">
        <SectionTitle id="today-title">{a.today.title}</SectionTitle>
        {conf ? (
          <p
            data-testid="shift-verified"
            className="flex items-start gap-2.5 rounded-xl border border-ok/30 bg-ok/10 px-3 py-2.5 text-[16px] leading-snug font-bold text-ok-700 [&:lang(bn)]:text-[17px]"
          >
            <ShieldCheck aria-hidden className="mt-0.5 size-5 shrink-0" />
            {fill(conf.channel === 'hotline' ? a.table.verified : a.table.verifiedApp, { time: clock(conf.time, lang) })}
          </p>
        ) : null}
        <div className="grid gap-2.5 border-t border-tin-200 pt-3.5">
          <h3 id="rate-title" className="text-[16px] leading-snug font-bold [&:lang(bn)]:text-[17px]">
            {a.today.rate}
          </h3>
          <EmojiRating labelledBy="rate-title" />
        </div>
      </Card>

      </Col>

      <Col>
      <ShiftTable workerName={first} />

      <SalaryCard
        wage={contract.wage}
        name={first}
        next={NEXT}
        paying={paying}
        payMs={PAY_MS}
        paid={paid}
        history={HISTORY}
        onOpen={openSlip}
      />

      <MonthlyReview name={first} month={lastMonth} />

      </Col>

      <ActionDock>
        {paid ? (
          <Button size="lg" className="w-full" onClick={() => openSlip(paid)}>
            <ReceiptText aria-hidden />
            {a.salary.view}
          </Button>
        ) : (
          <Button size="lg" className="w-full" disabled={paying} onClick={() => setPaying(true)}>
            {paying ? <LoaderCircle aria-hidden className="animate-spin" /> : <Wallet aria-hidden />}
            {paying ? a.salary.paying : a.salary.pay}
          </Button>
        )}
      </ActionDock>

      <PaySlip slip={slip} open={open} onOpenChange={setOpen} worker={worker} household={household} />
    </div>
  )
}
