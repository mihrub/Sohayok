'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { ReceiptText, ShieldCheck, Wallet } from 'lucide-react'
import { ActionDock, Col, ScreenHeading, SectionTitle, screenRoot, smallText } from '@/components/features/booking/parts'
import { PaymentSheet, type PayMethod } from '@/components/features/contract/PaymentSheet'
import { clock, digits, fill, possessive } from '@/components/features/landing/parts'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { QrCode } from '@/components/ui/QrCode'
import { useLang } from '@/i18n/LanguageProvider'
import { api, idempotencyKey } from '@/lib/api'
import { errorText } from '@/lib/errors'
import { dhakaDay } from '@/lib/time'
import type { ContractView, DoorPass, HouseholdAttendance, PaymentView, ShiftView } from '@/types/api'
import { EmojiRating } from './EmojiRating'
import { MonthlyReview } from './MonthlyReview'
import { PaySlip, monthLabel, slipCode, type Slip } from './PaySlip'
import { SalaryCard } from './SalaryCard'
import { ShiftTable } from './ShiftTable'

type Props = {
  /** Demo payments settle themselves; without it a person confirms the money. */
  sandbox: boolean
  contract: ContractView
  week: NonNullable<HouseholdAttendance['week']>
  today: ShiftView | null
  door: DoorPass | null
  salary: NonNullable<HouseholdAttendance['salary']>
  review: NonNullable<HouseholdAttendance['review']>
}

/** Household attendance: today's shift and rating, the door pass, the week, salary with pay slips, and the monthly review. */
export function AttendanceScreen({ sandbox, contract, week, today, door, salary, review }: Props) {
  const { t, lang, pick } = useLang()
  const a = t.attendance
  const router = useRouter()
  const worker = pick(contract.worker.name)
  const first = worker.split(' ')[0]
  const household = pick(contract.household.name)

  const slips: Slip[] = salary.slips.map((p) => ({
    month: p.month,
    gross: p.gross,
    deductions: p.deductions,
    net: p.net,
    date: dhakaDay(p.paidAt),
    code: slipCode(contract.id, p.month),
    sandbox: !p.synthetic,
  }))
  const [slip, setSlip] = useState<Slip | null>(null)
  const [open, setOpen] = useState(false)
  const openSlip = (s: Slip) => {
    setSlip(s)
    setOpen(true)
  }

  // Paying the salary: the same sandbox sheet as the subscription, one key per attempt.
  const [sheet, setSheet] = useState(false)
  const [method, setMethod] = useState<PayMethod | null>(null)
  const [payKey, setPayKey] = useState<string | null>(null)
  const [paying, setPaying] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const thisMonth = slips.find((s) => s.month === salary.month) ?? null

  const pay = async () => {
    if (!method || !payKey) return
    setPaying(true)
    setError(null)
    try {
      const started = await api.post<PaymentView>(`/contracts/${encodeURIComponent(contract.key)}/salary`, { method }, { 'Idempotency-Key': payKey })
      if (started.status === 'initiated' && !started.sandbox) {
        setSheet(false)
        setPayKey(null)
        toast.info(t.contract.pay.salaryWaiting, { duration: 10_000 })
        return
      }
      const p = started.status === 'initiated' ? await api.post<PaymentView>(`/payments/${encodeURIComponent(started.id)}/sandbox`, { outcome: 'succeeded' }) : started
      if (p.status !== 'succeeded') {
        setError(t.contract.payFailed)
        setPayKey(idempotencyKey())
        return
      }
      setSheet(false)
      setPayKey(null)
      openSlip({ month: salary.month, gross: p.amount, deductions: 0, net: p.amount, date: dhakaDay(p.completedAt ?? p.createdAt), code: slipCode(contract.id, salary.month), sandbox: true })
      router.refresh()
    } catch (err) {
      setError(errorText(err, t, lang))
    } finally {
      setPaying(false)
    }
  }

  const conf = today?.confirmation

  return (
    <div className={`${screenRoot} gap-6`}>
      <ScreenHeading title={a.title} lede={fill(a.lede, { of: possessive(first, lang) })} />

      <Col side sticky>
        <Card as="section" aria-labelledby="today-title" className="grid gap-3.5">
          <SectionTitle id="today-title">{a.today.title}</SectionTitle>
          {!today ? <p className={`${smallText} text-ink-muted`}>{t.home.noShift}</p> : null}
          {conf ? (
            <p
              data-testid="shift-verified"
              className="flex items-start gap-2.5 rounded-xl border border-ok/30 bg-ok/10 px-3 py-2.5 text-[16px] leading-snug font-bold text-ok-700 [&:lang(bn)]:text-[17px]"
            >
              <ShieldCheck aria-hidden className="mt-0.5 size-5 shrink-0" />
              {fill(conf.channel === 'hotline' ? a.table.verified : a.table.verifiedApp, { time: clock(conf.time, lang) })}
            </p>
          ) : null}
          {today ? (
            <div className="grid gap-2.5 border-t border-tin-200 pt-3.5">
              <h3 id="rate-title" className="text-[16px] leading-snug font-bold [&:lang(bn)]:text-[17px]">
                {a.today.rate}
              </h3>
              {today.checkIn ? <EmojiRating labelledBy="rate-title" shiftId={today.id} initial={today.rating} /> : <p className={`${smallText} text-ink-muted`}>{a.rating.later}</p>}
            </div>
          ) : null}
        </Card>

        {door ? <DoorCard door={door} name={first} /> : null}
      </Col>

      <Col>
        <ShiftTable workerName={first} today={week.today} shifts={week.shifts} />

        <SalaryCard salary={salary} name={first} slips={slips} onOpen={openSlip} />

        <MonthlyReview name={first} month={monthLabel(review.month, lang)} contractKey={contract.key} given={review.given} />
      </Col>

      <ActionDock>
        {salary.paid && thisMonth ? (
          <Button size="lg" className="w-full" onClick={() => openSlip(thisMonth)}>
            <ReceiptText aria-hidden />
            {a.salary.view}
          </Button>
        ) : salary.paid ? null : (
          <Button
            size="lg"
            className="w-full"
            onClick={() => {
              setError(null)
              setPayKey((k) => k ?? idempotencyKey())
              setSheet(true)
            }}
          >
            <Wallet aria-hidden />
            {a.salary.pay}
          </Button>
        )}
      </ActionDock>

      <PaymentSheet
        open={sheet}
        onOpenChange={(o) => (paying ? undefined : setSheet(o))}
        amount={salary.wage}
        workerName={first}
        description={fill(a.salary.sheetBody, { month: monthLabel(salary.month, lang), name: first })}
        method={method}
        onMethod={(m) => {
          if (m !== method) setPayKey(idempotencyKey())
          setMethod(m)
        }}
        paying={paying}
        error={error}
        onPay={pay}
        sandbox={sandbox}
        manualNote={t.contract.pay.salaryNote}
        manualAction={t.contract.pay.salaryPaid}
      />

      <PaySlip slip={slip} open={open} onOpenChange={setOpen} worker={worker} household={household} />
    </div>
  )
}

/** The door pass: the worker scans the QR, or types the four digits, to check in and out. */
function DoorCard({ door, name }: { door: DoorPass; name: string }) {
  const { t, lang } = useLang()
  const d = t.attendance.door
  return (
    <Card as="section" aria-labelledby="door-title" className="grid gap-3">
      <SectionTitle id="door-title">{d.title}</SectionTitle>
      <p className={`${smallText} text-ink`}>{fill(d.body, { name })}</p>
      <div className="flex flex-wrap items-center gap-4">
        <QrCode rows={door.qr} label={d.qr} className="size-40 shrink-0 rounded-lg border border-tin-300" />
        <p className="grid gap-1">
          <span className={`${smallText} font-semibold text-ink-muted`}>{d.code}</span>
          <span data-testid="door-code" className="tabular text-[2.4rem] leading-none font-bold tracking-[0.18em] text-green-700">
            {digits(door.code, lang)}
          </span>
        </p>
      </div>
    </Card>
  )
}
