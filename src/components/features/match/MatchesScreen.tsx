'use client'

import Link from 'next/link'
import { ArrowRight, Handshake, Pencil } from 'lucide-react'
import { RangeMeter } from '@/components/features/landing/Calculator'
import { Tag, fill } from '@/components/features/landing/parts'
import { getAreas, getServices } from '@/data'
import type { Match } from '@/data'
import { useLang } from '@/i18n/LanguageProvider'
import type { BookingView, CallsView } from '@/types/api'
import { bookingToParams } from '@/components/features/booking/booking'
import { ActionDock, Col, ScreenHeading, SectionTitle, screenRoot } from '@/components/features/booking/parts'
import { AskByPhone } from './AskByPhone'
import { HireButton } from './HireButton'
import { MatchCard } from './MatchCard'
import { useCalls } from './useCalls'

const SERVICES = getServices()
const AREAS = getAreas()

/** The AI shortlist the API ranked for this booking, with the fair-wage band it stored. */
export function MatchesScreen({ booking, matches, calls }: { booking: BookingView; matches: Match[]; calls: CallsView }) {
  const { t, pick, fmt } = useLang()
  const m = t.matches
  const est = booking.fairWage
  const editHref = `/app/book?${bookingToParams(booking)}`
  const { view, waiting, ask, statusOf } = useCalls(booking.id, calls)
  const eligible = matches.filter((x) => x.eligible)
  // Someone who said she is free comes first; someone who said she is not is no longer suggested.
  const free = eligible.find((x) => statusOf(x.worker.id) === 'available')
  const best = free ?? eligible.find((x) => statusOf(x.worker.id) !== 'unavailable')

  const summary = [
    ...booking.services.map((id) => pick(SERVICES.find((s) => s.id === id)!.name)),
    pick(AREAS.find((a) => a.id === booking.area)!.name),
    t.landing.calculator.flats[booking.flat],
    fill(m.hours, { n: fmt.num(booking.hoursPerDay) }),
    t.book.genders[booking.genderPreference],
  ]

  return (
    <div className={`${screenRoot} gap-6`}>
      <div className="grid gap-2">
        <ScreenHeading
          title={m.title}
          lede={m.lede}
          aside={
            <Link
              href={editHref}
              className="press -mr-2 inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-lg px-2 text-[15px] font-semibold text-green-700 no-underline hover:bg-green-700/8 [&:lang(bn)]:text-[16px]"
            >
              <Pencil aria-hidden className="size-4" />
              {m.edit}
            </Link>
          }
        />
        <p className="text-[14px] leading-snug font-semibold text-ink [&:lang(bn)]:text-[15px]">
          {summary.join(' · ')}
        </p>
      </div>

      <Col side sticky>
      {/* Fair-wage guide: the range both sides agree within */}
      <section
        data-testid="fair-wage-guide"
        aria-labelledby="guide-title"
        className="grid gap-3 rounded-2xl border-2 border-green-700 bg-tin-50 p-4 shadow-card"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <SectionTitle id="guide-title">{m.guide.title}</SectionTitle>
          <Tag>{t.landing.assumption}</Tag>
        </div>
        <div className="grid gap-2">
          <p className="tabular flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
            <span className="text-[1.6rem] leading-none font-bold text-green-700">
              {fmt.taka(est.salary.low)}–{fmt.taka(est.salary.high)}
            </span>
            <span className="text-[14px] font-semibold text-ink-muted [&:lang(bn)]:text-[15px]">
              {m.guide.suggested} <span className="font-bold text-ink">{fmt.taka(est.salary.mid)}</span>
            </span>
          </p>
          <RangeMeter low={est.salary.low} mid={est.salary.mid} high={est.salary.high} floor={est.floor} />
          <p className="flex items-center gap-2 text-[14px] leading-snug text-ink-muted [&:lang(bn)]:text-[15px]">
            <span aria-hidden className="h-3.5 w-[3px] shrink-0 rounded-full bg-pink" />
            {fill(m.guide.floor, { floor: fmt.taka(est.floor) })}
          </p>
        </div>
        <p className="flex items-start gap-2 border-t border-tin-200 pt-3 text-[15px] leading-snug font-semibold text-green-700 [&:lang(bn)]:text-[16px]">
          <Handshake aria-hidden className="mt-0.5 size-5 shrink-0 text-marigold-600" />
          {m.guide.body}
        </p>
      </section>

      </Col>

      <Col>
      {view.enabled && booking.status === 'open' && eligible.length > 0 ? <AskByPhone view={view} waiting={waiting} onAsk={ask} /> : null}
      <ol className="grid gap-4" aria-label={m.title}>
        {matches.map((match, i) => (
          <li key={match.worker.id}>
            <MatchCard match={match} rank={i + 1} booking={booking} est={est} call={statusOf(match.worker.id)} />
          </li>
        ))}
      </ol>

      </Col>

      {best ? (
        <ActionDock>
          <HireButton bookingId={booking.id} workerId={best.worker.id} size="lg" className="w-full">
            {fill(free ? m.chooseFree : m.chooseBest, { name: pick(best.worker.name).split(' ').filter((x) => !x.endsWith('.'))[0] })}
            <ArrowRight aria-hidden />
          </HireButton>
        </ActionDock>
      ) : null}
    </div>
  )
}
