'use client'

import { AlarmClock, CircleCheck, KeyRound, LogIn, LogOut, PhoneIncoming, QrCode, TriangleAlert } from 'lucide-react'
import { SectionTitle, dateLabel } from '@/components/features/booking/parts'
import { clock, fill, possessive } from '@/components/features/landing/parts'
import type { Shift } from '@/data'
import { useLang } from '@/i18n/LanguageProvider'
import type { ShiftView } from '@/types/api'

const cell = 'px-2.5 py-3 align-top first:pl-3.5 last:pr-3.5'
/** The same icons as the worker's check-in tabs, so both sides read them alike. */
const METHOD_ICON = { qr: QrCode, otp: KeyRound, 'missed-call': PhoneIncoming } as const
const line = 'flex items-center gap-1.5 text-[14px] leading-snug [&:lang(bn)]:text-[15px]'

/** The ISO date after `iso`. */
function nextDay(iso: string) {
  const d = new Date(`${iso}T00:00:00Z`)
  d.setUTCDate(d.getUTCDate() + 1)
  return d.toISOString().slice(0, 10)
}

/** "Wednesday, 2 December" -> ["Wednesday", "2 December"]. */
function dayParts(iso: string, lang: 'bn' | 'en') {
  const [weekday, date] = dateLabel(iso, lang, { weekday: true, year: false }).split(', ')
  return { weekday, date }
}

/**
 * This week's shifts as a plain table: the day, when she came and left and
 * how each was checked (QR / OTP / missed call), and how the work was
 * confirmed. Today's row is tinted; tomorrow's is still to come.
 */
export function ShiftTable({ workerName, today: todayIso, shifts }: { workerName: string; today: string; shifts: ShiftView[] }) {
  const { t, lang } = useLang()
  const a = t.attendance.table
  const methods = t.shift.checkIn.methods
  const channels = t.home.shift.channels
  if (shifts.length === 0) return null
  const tomorrow = nextDay(todayIso)
  const first = shifts[0].date
  const last = shifts[shifts.length - 1].date

  const timeLine = (icon: 'in' | 'out', ev: Shift['checkIn']) => {
    if (!ev) return null
    const Method = METHOD_ICON[ev.method]
    return (
      <span className={line}>
        {icon === 'in' ? <LogIn aria-hidden className="size-4 shrink-0 text-green-700" /> : <LogOut aria-hidden className="size-4 shrink-0 text-ink-muted" />}
        <span className="tabular font-semibold whitespace-nowrap text-ink">{clock(ev.time, lang)}</span>
        <span className="inline-flex size-6 shrink-0 items-center justify-center rounded-md bg-tin-200 text-green-700">
          <Method aria-hidden className="size-3.5" strokeWidth={2.4} />
          <span className="sr-only">{methods[ev.method]}</span>
        </span>
      </span>
    )
  }

  return (
    <section aria-labelledby="week-title" className="grid gap-2.5">
      <SectionTitle id="week-title">{a.title}</SectionTitle>
      <div className="overflow-hidden rounded-2xl border border-tin-300 bg-tin-50 shadow-card">
        <table className="w-full table-fixed border-collapse text-left">
          <caption className="sr-only">
            {fill(a.caption, { of: possessive(workerName, lang), from: dateLabel(first, lang, { year: false }), to: dateLabel(last, lang, { year: false }) })}
          </caption>
          <thead>
            <tr className="border-b border-tin-300 bg-tin-200/70">
              {[
                { h: a.cols.day, w: 'w-[27%]' },
                { h: a.cols.times, w: 'w-[43%]' },
                { h: a.cols.confirmed, w: 'w-[30%]' },
              ].map(({ h, w }) => (
                <th key={h} scope="col" className={`${w} px-2.5 py-2 text-[13px] leading-snug font-bold text-ink-muted first:pl-3.5 last:pr-3.5 [&:lang(bn)]:text-[14px]`}>
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {shifts.map((s) => {
              const today = s.date === todayIso
              const future = s.date > todayIso
              const { weekday, date } = dayParts(s.date, lang)
              const conf = s.confirmation
              return (
                <tr
                  key={s.id}
                  aria-current={today ? 'date' : undefined}
                  className={`border-t first:border-t-0 ${today ? 'border-ok/40 bg-ok/10' : 'border-tin-200'}`}
                >
                  <th scope="row" className={`${cell} font-normal`}>
                    <span className={`block text-[15px] leading-snug font-bold [&:lang(bn)]:text-[16px] ${future ? 'text-ink-muted' : 'text-ink'}`}>
                      {today ? a.today : s.date === tomorrow ? a.upcoming : weekday}
                    </span>
                    <span className="tabular block text-[13px] leading-snug text-ink-muted [&:lang(bn)]:text-[14px]">{date}</span>
                  </th>
                  <td className={cell}>
                    {future || !s.checkIn ? (
                      <span className="grid gap-1">
                        <span className={`${line} tabular flex-wrap gap-x-1 text-ink-muted`}>
                          <span className="whitespace-nowrap">{clock(s.start, lang)} –</span>
                          <span className="whitespace-nowrap">{clock(s.end, lang)}</span>
                        </span>
                        {future ? null : <span className={`${line} font-semibold text-ink-muted`}>{today ? a.notYet : a.noShow}</span>}
                      </span>
                    ) : (
                      <span className="grid gap-1">
                        {timeLine('in', s.checkIn)}
                        {s.checkOut ? (
                          timeLine('out', s.checkOut)
                        ) : (
                          <span className={`${line} font-semibold text-ok-700`}>
                            <span aria-hidden className="mx-[5px] size-1.5 shrink-0 rounded-full bg-ok" />
                            {a.working}
                          </span>
                        )}
                        {s.overtimeAlert ? (
                          <span className="mt-0.5 flex items-start gap-1.5 text-[13px] leading-snug font-bold text-alert-700 [&:lang(bn)]:text-[14px]">
                            <AlarmClock aria-hidden className="mt-0.5 size-4 shrink-0" />
                            {a.overtime}
                          </span>
                        ) : null}
                      </span>
                    )}
                  </td>
                  <td className={cell}>
                    {conf ? (
                      <span className="grid gap-1">
                        <span
                          className={`inline-flex min-h-6 items-center gap-1 justify-self-start rounded-full px-2 text-[13px] font-bold [&:lang(bn)]:text-[14px] ${
                            conf.result === 'green' ? 'bg-ok text-tin-50' : 'bg-marigold text-ink'
                          }`}
                        >
                          {conf.result === 'green' ? <CircleCheck aria-hidden className="size-3.5" strokeWidth={2.6} /> : <TriangleAlert aria-hidden className="size-3.5" strokeWidth={2.6} />}
                          {a.results[conf.result]}
                        </span>
                        <span className="tabular text-[13px] leading-snug text-ink-muted [&:lang(bn)]:text-[14px]">
                          {channels[conf.channel]}
                          <span className="block whitespace-nowrap font-semibold text-ink">{clock(conf.time, lang)}</span>
                        </span>
                      </span>
                    ) : (
                      <span aria-hidden className="text-ink-muted">
                        –
                      </span>
                    )}
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
        <p className="flex flex-wrap items-center gap-x-4 gap-y-1.5 border-t border-tin-300 bg-tin-200/50 px-3.5 py-2.5 text-[13px] text-ink-muted [&:lang(bn)]:text-[14px]">
          <span className="font-semibold">{a.legend}:</span>
          {(['qr', 'otp', 'missed-call'] as const).map((m) => {
            const Icon = METHOD_ICON[m]
            return (
              <span key={m} className="inline-flex items-center gap-1.5">
                <span aria-hidden className="inline-flex size-6 items-center justify-center rounded-md bg-tin-50 text-green-700 ring-1 ring-tin-300">
                  <Icon className="size-3.5" strokeWidth={2.4} />
                </span>
                {methods[m]}
              </span>
            )
          })}
        </p>
      </div>
    </section>
  )
}
