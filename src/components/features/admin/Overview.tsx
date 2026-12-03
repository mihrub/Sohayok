'use client'

import { useState, type ReactNode } from 'react'
import Link from 'next/link'
import { BadgeCheck, CalendarCheck, Flag, Landmark, MessageSquareWarning, PhoneCall, Siren, UserCheck, Users } from 'lucide-react'
import { DEMO_TODAY, dateLabel } from '@/components/features/booking/parts'
import { clock, digits, fill } from '@/components/features/landing/parts'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Stat } from '@/components/ui/Stat'
import { getAdminOverview, getHotlineLogs } from '@/data'
import { useLang } from '@/i18n/LanguageProvider'
import { AdminHeader, Count, HumanBanner, KeyChip, MoreLink, OPS_NOW, Panel, PillDock } from './parts'
import { MoneyPanel } from './MoneyPanel'

const DATA = getAdminOverview()
/** The three most recent calls, newest first. */
const LATEST = getHotlineLogs()
  .sort((a, b) => b.time.localeCompare(a.time))
  .slice(0, 3)

/** Ops overview: the queue and live numbers on top, then what needs a person now (SOS, complaints, calls) beside flags and money. */
export function Overview() {
  const { t, lang, pick, fmt } = useLang()
  const o = t.admin.overview
  const [assigned, setAssigned] = useState<string[]>([])

  /** "12:20" today, or "30 November, 5:45 PM" for an older alert. */
  const when = (s: string) => {
    const [d, hm] = s.includes(' ') ? s.split(' ') : [null, s]
    return d ? `${dateLabel(d, lang, { year: false })}, ${clock(hm, lang)}` : clock(hm, lang)
  }

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-6">
      <AdminHeader
        title={o.title}
        lede={fill(o.lede, { date: dateLabel(DEMO_TODAY, lang, { weekday: true }), time: clock(OPS_NOW, lang) })}
      />
      <HumanBanner />

      <div className="grid grid-cols-2 gap-3 md:gap-4 xl:grid-cols-12">
        <section aria-labelledby="queue-title" className="col-span-2 rounded-2xl border border-tin-300 bg-tin-50 p-4 shadow-card md:p-5 xl:col-span-6">
          <div className="flex flex-wrap items-center justify-between gap-x-3">
            <h2 id="queue-title" className="flex items-center gap-2 text-[16px] font-bold [&:lang(bn)]:text-[17px]">
              <BadgeCheck aria-hidden className="size-[18px] text-green-700" />
              {o.queue.title}
            </h2>
            <MoreLink href="/admin/verification">{o.queue.open}</MoreLink>
          </div>
          <div className="mt-2 grid grid-cols-3 gap-3 divide-x divide-tin-300">
            <Stat label={o.queue.pending} value={fmt.num(DATA.queue.pending)} />
            <Stat className="pl-3" label={o.queue.autoCleared} value={fmt.num(DATA.queue.autoCleared)} />
            <Stat
              className="pl-3"
              label={
                <span className="inline-flex items-center gap-1.5">
                  <span aria-hidden className="size-2 shrink-0 rounded-full bg-marigold" />
                  {o.queue.needsReview}
                </span>
              }
              value={fmt.num(DATA.queue.needsReview)}
            />
          </div>
        </section>
        <LiveTile icon={<CalendarCheck />} label={o.live} value={fmt.num(DATA.liveBookings)} />
        <LiveTile icon={<Users />} label={o.shifts} value={fmt.num(DATA.activeShifts)} />
      </div>

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)]">
        <div className="grid gap-6">
          <Panel
            id="sos-title"
            title={o.sos.title}
            icon={<Siren className="text-alert" />}
            aside={<Count n={DATA.sos.filter((s) => s.status === 'open').length} tone="alert" />}
          >
            <ul className="divide-y divide-tin-300">
              {DATA.sos.map((s) => {
                const mine = assigned.includes(s.id)
                const open = s.status === 'open'
                return (
                  <li key={s.id} data-testid="sos-item" className="flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3.5 md:px-5">
                    <span
                      aria-hidden
                      className={`inline-flex size-10 shrink-0 items-center justify-center rounded-full ${open ? 'bg-alert text-tin-50' : 'bg-ok/12 text-ok-700'}`}
                    >
                      {open ? <Siren className="size-5" /> : <BadgeCheck className="size-5" />}
                    </span>
                    <div className="grid min-w-0 flex-1 gap-0.5">
                      <p className="text-[15.5px] leading-snug font-bold [&:lang(bn)]:text-[16.5px]">{pick(s.worker)}</p>
                      <p className="tabular text-[14px] leading-snug text-ink-muted [&:lang(bn)]:text-[15px]">
                        {fill(o.sos.meta, { area: pick(s.area), time: when(s.time) })}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 max-sm:w-full max-sm:pl-14">
                      {mine ? (
                        <Badge tone="info" icon={<UserCheck />}>
                          {o.sos.assigned}
                        </Badge>
                      ) : (
                        <Badge tone={open ? 'alert' : 'ok'}>{open ? o.sos.open : o.sos.handled}</Badge>
                      )}
                      {open && !mine ? (
                        <Button variant="secondary" onClick={() => setAssigned((a) => [...a, s.id])}>
                          {o.sos.assign}
                        </Button>
                      ) : null}
                    </div>
                  </li>
                )
              })}
            </ul>
          </Panel>

          <Panel
            id="complaints-title"
            title={o.complaints.title}
            icon={<MessageSquareWarning className="text-ink-muted" />}
            aside={<Count n={DATA.complaints.length} />}
          >
            <ul className="divide-y divide-tin-300">
              {DATA.complaints.map((c) => (
                <li key={c.id} className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1 px-4 py-3 md:px-5">
                  <span className="tabular text-[14px] font-bold text-ink-muted [&:lang(bn)]:text-[15px]">{digits(c.id, lang)}</span>
                  <span className="min-w-0">
                    <span className="block text-[15px] leading-snug font-semibold [&:lang(bn)]:text-[16px]">{pick(c.type)}</span>
                    <span className="tabular block text-[13.5px] leading-snug text-ink-muted [&:lang(bn)]:text-[14.5px]">
                      {fill(o.complaints.age, { n: fmt.num(c.ageHours) })}
                    </span>
                  </span>
                  <span className="flex flex-col items-end gap-1">
                    <Badge tone={c.status === 'open' ? 'alert' : 'info'}>{t.support.cases.status[c.status]}</Badge>
                    {c.id === 'C-1042' ? (
                      <Link
                        href={`/support?case=${c.id}`}
                        className="text-[13.5px] font-semibold text-green-700 underline underline-offset-4 [&:lang(bn)]:text-[14.5px]"
                      >
                        {fill(o.complaints.view, { id: digits(c.id, lang) })}
                      </Link>
                    ) : null}
                  </span>
                </li>
              ))}
            </ul>
          </Panel>

          <Panel
            id="calls-title"
            title={o.calls.title}
            icon={<PhoneCall className="text-ink-muted" />}
            more={{ href: '/admin/hotline', label: o.calls.all }}
          >
            <ul className="divide-y divide-tin-300">
              {LATEST.map((c) => (
                <li
                  key={c.time}
                  data-testid="call-preview"
                  className="grid grid-cols-[4.75rem_minmax(0,1fr)] items-start gap-x-3 gap-y-1 px-4 py-3 sm:grid-cols-[5.5rem_minmax(0,11rem)_6.5rem_minmax(0,1fr)] sm:items-center md:px-5"
                >
                  <span className="tabular pt-0.5 text-[14px] font-semibold text-ink-muted [&:lang(bn)]:text-[15px]">{clock(c.time, lang)}</span>
                  <span className="text-[15px] leading-snug font-semibold [&:lang(bn)]:text-[16px]">{pick(c.worker)}</span>
                  <span className="max-sm:col-start-2">
                    <KeyChip k={c.key} />
                  </span>
                  <span className="text-[14px] leading-snug text-ink-muted max-sm:col-start-2 [&:lang(bn)]:text-[15px]">{pick(c.outcome)}</span>
                </li>
              ))}
            </ul>
          </Panel>
        </div>

        <div className="grid gap-6">
          <Panel
            id="flags-title"
            title={o.flags.title}
            icon={<Flag className="text-marigold-700" />}
            aside={<Count n={DATA.fraudFlags.length} />}
            more={{ href: '/admin/verification', label: o.flags.review }}
          >
            <ul className="divide-y divide-tin-300">
              {DATA.fraudFlags.map((f) => (
                <li key={f.id} className="grid gap-1 px-4 py-3.5 md:px-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-[15px] leading-snug font-bold [&:lang(bn)]:text-[16px]">{pick(f.kind)}</p>
                    <Badge tone={f.severity === 'high' ? 'alert' : 'warn'}>{o.flags[f.severity]}</Badge>
                  </div>
                  <p className="text-[14px] leading-snug text-ink-muted [&:lang(bn)]:text-[15px]">{pick(f.detail)}</p>
                </li>
              ))}
            </ul>
          </Panel>

          <MoneyPanel revenue={DATA.revenue} icon={<Landmark className="text-green-700" />} />
        </div>
      </div>

      <PillDock>
        <Button href="/admin/verification" className="w-full">
          {t.admin.dock.queue}
          <span className="tabular rounded-full bg-ink px-2 text-[13px] leading-6 text-tin-50">{fmt.num(DATA.queue.needsReview)}</span>
        </Button>
      </PillDock>
    </div>
  )
}

function LiveTile({ icon, label, value }: { icon: ReactNode; label: string; value: string }) {
  return (
    <div className="flex flex-col justify-end rounded-2xl border border-tin-300 bg-tin-50 p-4 shadow-card md:p-5 xl:col-span-3">
      <Stat
        label={
          <span className="flex items-center gap-2">
            <span aria-hidden className="inline-flex text-green-700 [&_svg]:size-[18px]">
              {icon}
            </span>
            {label}
          </span>
        }
        value={value}
      />
    </div>
  )
}
