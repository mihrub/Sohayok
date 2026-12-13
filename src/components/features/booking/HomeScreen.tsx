'use client'

import Link from 'next/link'
import { CalendarCheck, ChevronRight, CircleCheck, CircleDashed, FileSignature, LifeBuoy, LogIn, NotebookPen, PhoneCall, ShieldCheck, Smile, type LucideIcon } from 'lucide-react'
import { clock, fill } from '@/components/features/landing/parts'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { useLang } from '@/i18n/LanguageProvider'
import { dhakaDay } from '@/lib/time'
import type { ContractView, HouseholdAttendance, HouseholdMe, ShiftView } from '@/types/api'
import { ActionDock, Col, Rating, ScreenHeading, SectionTitle, TrustChips, WorkerAvatar, WorkerPlate, dateLabel, screenRoot, smallText } from './parts'

const minutes = (hhmm: string) => {
  const [h, m] = hhmm.split(':').map(Number)
  return h * 60 + m
}

type Props = { me: HouseholdMe; attendance: HouseholdAttendance; pending: ContractView | null }

export function HomeScreen({ me, attendance, pending }: Props) {
  const { t, pick } = useLang()
  const h = t.home
  const firstName = pick(me.name).trim().split(' ')[0]
  const contract = attendance.contract

  const quick = [
    { href: '/app/book', icon: NotebookPen, label: h.quick.book },
    { href: '/app/attendance', icon: CalendarCheck, label: h.quick.attendance },
    { href: '/support', icon: LifeBuoy, label: h.quick.help },
  ]

  return (
    <div className={`${screenRoot} gap-6`}>
      <div className="grid gap-2.5">
        <ScreenHeading title={firstName ? fill(h.hello, { name: firstName }) : h.helloAnon} />
        {attendance.today?.confirmation ? <Verified shift={attendance.today} /> : null}
      </div>

      <Col>
        {/* Quick actions first, so booking is one tap from the top of the screen */}
        <nav aria-label={h.quick.title}>
          <ul className="grid grid-cols-3 gap-2.5">
            {quick.map(({ href, icon: Icon, label }) => (
              <li key={href} className="flex">
                <Link
                  href={href}
                  className="press flex min-h-[78px] w-full flex-col items-center justify-start gap-1.5 rounded-2xl border border-tin-300 bg-tin-50 px-1.5 py-2.5 text-center text-[14px] leading-tight font-semibold text-ink no-underline shadow-card hover:border-green-700/50 [&:lang(bn)]:text-[15px]"
                >
                  <span aria-hidden className="inline-flex size-9 shrink-0 items-center justify-center rounded-xl bg-green-700 text-marigold">
                    <Icon className="size-[18px]" />
                  </span>
                  {label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        {contract ? <HelperCard contract={contract} /> : pending ? <PendingCard contract={pending} /> : <NoHelper me={me} />}
      </Col>

      {contract ? (
        <>
          <Col side>
            <TodayCard today={attendance.today} />
            {attendance.salary ? <SalaryCard salary={attendance.salary} /> : null}
          </Col>
          <ActionDock>
            <Button href="/app/attendance" size="lg" className="w-full">
              <Smile aria-hidden />
              {h.rate}
            </Button>
          </ActionDock>
        </>
      ) : null}
    </div>
  )
}

function Verified({ shift }: { shift: ShiftView }) {
  const { t, lang } = useLang()
  const h = t.home
  if (!shift.confirmation) return null
  return (
    <p
      data-testid="shift-verified"
      className="flex items-start gap-2.5 rounded-xl border border-ok/30 bg-ok/10 px-3 py-2.5 text-[16px] leading-snug font-bold text-ok-700 [&:lang(bn)]:text-[17px]"
    >
      <ShieldCheck aria-hidden className="mt-0.5 size-5 shrink-0" />
      {fill(shift.confirmation.channel === 'hotline' ? h.shift.confirmed : h.shift.confirmedApp, { time: clock(shift.confirmation.time, lang) })}
    </p>
  )
}

/** The active helper: the one painted surface on this screen, with her plate. */
function HelperCard({ contract }: { contract: ContractView }) {
  const { t, pick, fmt } = useLang()
  const h = t.home
  const worker = contract.worker
  return (
    <section aria-labelledby="helper-title" className="surface-dark grid gap-4 rounded-2xl bg-green-900 bg-[radial-gradient(120%_80%_at_50%_0%,var(--color-green-800),var(--color-green-900)_70%)] p-4 shadow-card">
      <div className="flex items-center justify-between gap-3">
        <h2 id="helper-title" className="text-[15px] font-semibold text-tin/85 [&:lang(bn)]:text-[16px]">
          {h.helper.title}
        </h2>
        <Link
          href={`/app/workers/${worker.id}`}
          className="press -mr-2 inline-flex min-h-11 items-center gap-1 rounded-lg px-2 text-[15px] font-semibold text-marigold no-underline hover:bg-tin/10 [&:lang(bn)]:text-[16px]"
        >
          {h.helper.profile}
          <ChevronRight aria-hidden className="size-[18px]" />
        </Link>
      </div>
      <div className="flex items-center gap-3.5">
        <WorkerAvatar worker={worker} size="lg" />
        <div className="grid min-w-0 gap-1.5">
          <p className="text-[20px] leading-snug font-bold text-tin-50 [&:lang(bn)]:text-[21px]">{pick(worker.name)}</p>
          <TrustChips worker={worker} onDark />
          <Rating worker={worker} onDark className="text-[15px] [&:lang(bn)]:text-[16px]" />
        </div>
      </div>
      <div className="flex items-center justify-between gap-3 border-t border-tin/15 pt-4">
        <WorkerPlate worker={worker} />
        <p className="tabular grid min-w-0 justify-items-end gap-0.5 text-right">
          <span className="text-[1.6rem] leading-none font-bold text-marigold">{fmt.num(worker.confirmedShifts)}</span>
          <span className="text-[13px] leading-snug font-semibold text-tin/85 [&:lang(bn)]:text-[14px]">{h.shifts}</span>
        </p>
      </div>
    </section>
  )
}

/** A contract the household signed that has not started yet. */
function PendingCard({ contract }: { contract: ContractView }) {
  const { t, pick } = useLang()
  const h = t.home
  const waitingWorker = !contract.acceptance.worker
  return (
    <Card as="section" aria-labelledby="pending-title" className="grid gap-4">
      <div className="flex items-center gap-3.5">
        <WorkerAvatar worker={contract.worker} />
        <div className="grid min-w-0 gap-0.5">
          <SectionTitle id="pending-title">{fill(h.pending.title, { id: contract.id })}</SectionTitle>
          <p className={`${smallText} text-ink-muted`}>
            {waitingWorker ? fill(h.pending.worker, { name: pick(contract.worker.name).split(' ')[0] }) : h.pending.payment}
          </p>
        </div>
      </div>
      <Button href={`/app/contract/${contract.key}`} variant="secondary" className="w-full">
        <FileSignature aria-hidden />
        {h.pending.open}
      </Button>
    </Card>
  )
}

/** No helper yet: an open booking leads to its matches, otherwise to the booking form. */
function NoHelper({ me }: { me: HouseholdMe }) {
  const { t } = useLang()
  const h = t.home
  const open = me.latestBooking?.status === 'open' ? me.latestBooking : null
  return (
    <Card as="section" aria-labelledby="start-title" className="grid gap-3">
      <SectionTitle id="start-title">{open ? h.booking.title : h.empty.title}</SectionTitle>
      <p className={`${smallText} text-ink-muted`}>{open ? h.booking.body : h.empty.body}</p>
      <Button href={open ? `/app/matches?booking=${open.id}` : '/app/book'} size="lg" className="w-full">
        <NotebookPen aria-hidden />
        {open ? h.booking.cta : h.quick.book}
      </Button>
    </Card>
  )
}

/** Today's shift, as the checks came in. */
function TodayCard({ today }: { today: ShiftView | null }) {
  const { t, lang, fmt } = useLang()
  const h = t.home
  if (!today) {
    return (
      <Card as="section" aria-labelledby="shift-title" className="grid gap-2">
        <SectionTitle id="shift-title">{h.shift.title}</SectionTitle>
        <p className={`${smallText} text-ink-muted`}>{h.noShift}</p>
      </Card>
    )
  }
  const lateBy = today.checkIn ? minutes(today.checkIn.time) - minutes(today.start) : 0
  type Row = { done: boolean; icon: LucideIcon; title: string; meta: string; strong?: boolean }
  const rows: Row[] = [
    {
      done: Boolean(today.checkIn),
      icon: LogIn,
      title: h.shift.checkIn,
      meta: today.checkIn
        ? `${clock(today.checkIn.time, lang)} · ${h.shift.methods[today.checkIn.method]} · ${lateBy > 0 ? fill(h.shift.late, { n: fmt.num(lateBy) }) : h.shift.onTime}`
        : '',
    },
    {
      done: Boolean(today.confirmation),
      icon: PhoneCall,
      title: h.shift.status,
      meta: today.confirmation ? `${clock(today.confirmation.time, lang)} · ${h.shift.channels[today.confirmation.channel]}` : '',
      strong: true,
    },
    {
      done: Boolean(today.checkOut),
      icon: CalendarCheck,
      title: h.shift.checkOut,
      meta: today.checkOut ? clock(today.checkOut.time, lang) : fill(h.shift.due, { time: clock(today.end, lang) }),
    },
  ]
  return (
    <Card as="section" aria-labelledby="shift-title" className="grid gap-4">
      <div className="grid gap-0.5">
        <SectionTitle id="shift-title">{h.shift.title}</SectionTitle>
        <p className={`${smallText} tabular text-ink-muted`}>
          {dateLabel(today.date, lang, { weekday: true, year: false })} · {clock(today.start, lang)}–{clock(today.end, lang)}
        </p>
      </div>
      <ol className="grid">
        {rows.map((r, i) => {
          const Icon = r.icon
          return (
            <li key={i} className="relative grid grid-cols-[auto_minmax(0,1fr)] gap-x-3 pb-4 last:pb-0">
              {i < rows.length - 1 ? (
                <span aria-hidden className={`absolute top-10 bottom-0 left-[19px] w-0.5 rounded-full ${rows[i + 1].done ? 'bg-ok/45' : 'bg-tin-300'}`} />
              ) : null}
              <span
                aria-hidden
                className={`relative inline-flex size-10 items-center justify-center rounded-full ${
                  r.done ? (r.strong ? 'bg-ok text-tin-50' : 'bg-ok/12 text-ok-700') : 'border-2 border-dashed border-tin-300 text-ink-muted'
                }`}
              >
                {r.done && r.strong ? <CircleCheck className="size-5" strokeWidth={2.4} /> : r.done ? <Icon className="size-5" /> : <CircleDashed className="size-5" />}
              </span>
              <div className="grid min-h-10 content-center gap-0.5">
                <p className={`text-[16px] leading-snug [&:lang(bn)]:text-[17px] ${r.strong ? 'font-bold text-ok-700' : r.done ? 'font-semibold text-ink' : 'font-semibold text-ink-muted'}`}>
                  {r.title}
                </p>
                {r.meta ? <p className={`${smallText} tabular text-ink-muted`}>{r.meta}</p> : null}
              </div>
            </li>
          )
        })}
      </ol>
    </Card>
  )
}

/** This month's salary: paid straight to the worker. */
function SalaryCard({ salary }: { salary: NonNullable<HouseholdAttendance['salary']> }) {
  const { t, lang, fmt } = useLang()
  const h = t.home
  return (
    <Card as="section" aria-labelledby="salary-title" className="grid gap-2">
      <SectionTitle id="salary-title">{h.salary.title}</SectionTitle>
      <p className="tabular text-[1.6rem] leading-tight font-bold text-green-700">{fmt.taka(salary.wage)}</p>
      <p className={`${smallText} text-ink`}>
        {salary.paid && salary.paidAt
          ? fill(h.salary.paid, { date: dateLabel(dhakaDay(salary.paidAt), lang), amount: fmt.taka(salary.wage) })
          : fill(h.salary.due, { amount: fmt.taka(salary.wage) })}
      </p>
    </Card>
  )
}
