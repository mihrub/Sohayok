'use client'

import { ArrowRight, Briefcase, CircleCheck, Crown, Info, MapPin, TriangleAlert } from 'lucide-react'
import { digits, fill } from '@/components/features/landing/parts'
import { Button } from '@/components/ui/Button'
import { getServices } from '@/data'
import type { HouseholdEstimate, Match } from '@/data'
import { useLang } from '@/i18n/LanguageProvider'
import type { BookingView, CallStatus } from '@/types/api'
import { Rating, TrustChips, WorkerAvatar, WorkerPlate, smallText } from '@/components/features/booking/parts'
import { CallAnswer } from './AskByPhone'
import { HireButton } from './HireButton'
import { WhyMatch } from './WhyMatch'

const SERVICES = getServices()

type Props = { match: Match; rank: number; booking: BookingView; est: HouseholdEstimate; call: CallStatus | null }

export function MatchCard({ match, rank, booking, est, call }: Props) {
  const { t, lang, pick, fmt } = useLang()
  const m = t.matches
  const w = match.worker
  const serviceName = (id: string) => pick(SERVICES.find((s) => s.id === id)!.name)
  const wage = match.expectedWage
  const fit = wage > est.salary.high ? 'above' : wage < est.salary.low ? 'below' : 'in'
  const missing = booking.services.filter((s) => !w.services.includes(s))
  const partialWhy = missing.length > 0
    ? fill(m.partialService, { service: missing.map(serviceName).join(', ') })
    : fill(m.partialGender, { gender: t.book.genders[booking.genderPreference].toLowerCase() })
  const km = digits(String(match.distanceKm), lang)
  const titleId = `match-${w.id}`

  return (
    <article
      data-testid="match-card"
      aria-labelledby={titleId}
      className={`overflow-hidden rounded-2xl border bg-tin-50 shadow-card ${rank === 1 ? 'border-2 border-green-700' : 'border-tin-300'}`}
    >
      {rank === 1 ? (
        <p className="surface-dark flex items-center gap-1.5 bg-green-700 px-4 py-1.5 text-[14px] font-bold text-tin-50 [&:lang(bn)]:text-[15px]">
          <Crown aria-hidden className="size-4 text-marigold" />
          {m.best}
        </p>
      ) : null}
      <div className="grid gap-3.5 p-4">
        <div className="flex items-start gap-3">
          <WorkerAvatar worker={w} />
          <div className="grid min-w-0 flex-1 gap-1.5">
            <h2 id={titleId} className="text-[18px] leading-snug font-bold [&:lang(bn)]:text-[19px]">
              {pick(w.name)}
            </h2>
            <TrustChips worker={w} />
          </div>
          <p className="tabular grid shrink-0 justify-items-end leading-none" aria-label={`${m.total} ${fmt.num(match.score)}/${fmt.num(100)}`}>
            <span aria-hidden className="text-[1.75rem] font-bold text-green-700">{fmt.num(match.score)}</span>
            <span aria-hidden className="mt-1 text-[13px] font-semibold text-ink-muted [&:lang(bn)]:text-[14px]">{m.score}</span>
          </p>
        </div>

        {call ? <CallAnswer status={call} /> : null}

        {!match.eligible ? (
          <div className="grid gap-1.5 rounded-xl border border-marigold-600/60 bg-marigold/14 px-3 py-2.5">
            <span className="inline-flex items-center gap-1.5 text-[15px] font-bold text-ink [&:lang(bn)]:text-[16px]">
              <TriangleAlert aria-hidden className="size-4 text-marigold-600" />
              {m.partial}
            </span>
            <p className={`${smallText} text-ink`}>{partialWhy}</p>
          </div>
        ) : null}

        <p className={`${smallText} flex flex-wrap items-center gap-x-3 gap-y-1`}>
          <Rating worker={w} />
          <span className="tabular inline-flex items-center gap-1 text-ink-muted">
            <MapPin aria-hidden className="size-4 text-green-700" />
            {fill(m.distance, { n: km })}
          </span>
          <span className="tabular inline-flex items-center gap-1 text-ink-muted">
            <Briefcase aria-hidden className="size-4 text-green-700" />
            {fill(m.experience, { n: fmt.num(w.yearsExperience) })}
          </span>
        </p>

        <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-3 border-y border-tin-200 py-3">
          <WorkerPlate worker={w} />
          <div className="grid min-w-0 justify-items-end gap-1 text-right">
            <span className="text-[13px] leading-snug font-semibold text-ink-muted [&:lang(bn)]:text-[14px]">{m.expected}</span>
            <span className="tabular text-[1.2rem] leading-none font-bold">{fmt.taka(wage)}</span>
            <span
              className={`inline-flex items-center gap-1 text-[13px] leading-snug font-bold [&:lang(bn)]:text-[14px] ${fit === 'in' ? 'text-ok-700' : 'text-sky-700'}`}
            >
              {fit === 'in' ? <CircleCheck aria-hidden className="size-3.5" /> : <Info aria-hidden className="size-3.5" />}
              {fit === 'in' ? m.inRange : fit === 'above' ? m.aboveRange : m.belowRange}
            </span>
          </div>
        </div>

        <ul className="flex flex-wrap gap-1.5" aria-label={t.profile.skills}>
          {w.services.map((s) => (
            <li
              key={s}
              className={`inline-flex min-h-7 items-center rounded-full border px-2.5 text-[13px] leading-tight font-semibold [&:lang(bn)]:text-[14px] ${
                booking.services.includes(s) ? 'border-green-700 bg-green-700/10 text-green-700' : 'border-tin-300 bg-tin text-ink-muted'
              }`}
            >
              {serviceName(s)}
            </li>
          ))}
        </ul>

        <WhyMatch match={match} />
      </div>

      <div className="grid grid-cols-2 gap-2 border-t border-tin-300 bg-tin px-4 py-3">
        <Button href={`/app/workers/${w.id}?booking=${encodeURIComponent(booking.id)}`} variant="ghost" className="border-green-700/45 text-green-700 hover:bg-green-700/8">
          {m.view}
        </Button>
        <HireButton bookingId={booking.id} workerId={w.id} aria-label={fill(m.chooseName, { name: pick(w.name) })}>
          {m.choose}
          <ArrowRight aria-hidden />
        </HireButton>
      </div>
    </article>
  )
}
