'use client'

import Link from 'next/link'
import { useMemo } from 'react'
import { ArrowRight, Handshake, Pencil } from 'lucide-react'
import { RangeMeter } from '@/components/features/landing/Calculator'
import { Button } from '@/components/ui/Button'
import { Tag, fill } from '@/components/features/landing/parts'
import { getAreas, getFairWage, getMatches, getServices } from '@/data'
import { useLang } from '@/i18n/LanguageProvider'
import { bookingToParams, useStoredBooking } from '@/components/features/booking/booking'
import { ActionDock, Col, ScreenHeading, SectionTitle, screenRoot } from '@/components/features/booking/parts'
import { MatchCard } from './MatchCard'

const SERVICES = getServices()
const AREAS = getAreas()

export function MatchesScreen() {
  const { t, pick, fmt } = useLang()
  const m = t.matches
  const booking = useStoredBooking()
  const est = useMemo(() => getFairWage(booking), [booking])
  const matches = useMemo(() => getMatches(booking), [booking])
  const editHref = `/app/book?${bookingToParams(booking)}`
  const best = matches.find((x) => x.eligible)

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
          {summary.join(' · ')} <Tag className="ml-1 align-middle">{t.landing.demoData}</Tag>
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
      <ol className="grid gap-4" aria-label={m.title}>
        {matches.map((match, i) => (
          <li key={match.worker.id}>
            <MatchCard match={match} rank={i + 1} booking={booking} est={est} />
          </li>
        ))}
      </ol>

      </Col>

      {best ? (
        <ActionDock>
          <Button href={`/app/contract/${best.worker.id}`} size="lg" className="w-full">
            {fill(m.chooseBest, { name: pick(best.worker.name).split(' ').filter((x) => !x.endsWith('.'))[0] })}
            <ArrowRight aria-hidden />
          </Button>
        </ActionDock>
      ) : null}
    </div>
  )
}
