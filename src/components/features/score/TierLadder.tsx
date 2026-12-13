'use client'

import { ArrowDown, CircleCheck, CircleDashed } from 'lucide-react'
import { SectionTitle, smallText } from '@/components/features/booking/parts'
import { Tag, digits, fill } from '@/components/features/landing/parts'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import type { Localized, TierInfo, Worker } from '@/data'
import { useLang } from '@/i18n/LanguageProvider'
import { TierMedal, type RungState } from './parts'

type Props = {
  worker: Worker
  tiers: TierInfo[]
  nextStep: Localized
  confirmedShifts: number
  /** The course the API suggests next, or null when every course is done. */
  course: Localized | null
  onGoToCourse: () => void
}

/**
 * The career ladder, Tier 1 to Tier 3: done, where she is, and what the next
 * rung needs. Each rung shows its pay as a target, never a promise.
 */
export function TierLadder({ worker, tiers, nextStep, confirmedShifts, course, onGoToCourse }: Props) {
  const { t, pick, fmt, lang } = useLang()
  const l = t.score.ladder
  const courseDone = course === null
  // The API's rule (backend/src/domain/reputation.ts): Tier 2 is 4.5+ over 60 confirmed shifts; Tier 3 adds 4.8+ and training.
  const nextRung = worker.tier + 1
  const minRating = nextRung === 3 ? 4.8 : 4.5
  const yourRating = fill(l.ratingYours, { rating: digits(worker.rating.toFixed(1), lang) })
  const stateOf = (tier: number): RungState => (tier < worker.tier ? 'done' : tier === worker.tier ? 'reached' : 'locked')

  return (
    <Card as="section" aria-labelledby="ladder-title" className="grid gap-4">
      <div className="grid gap-0.5">
        <SectionTitle id="ladder-title">{l.title}</SectionTitle>
        <p className={`${smallText} text-ink-muted`}>{l.lede}</p>
      </div>

      <ol className="grid">
        {tiers.map((tier, i) => {
          const state = stateOf(tier.tier)
          const last = i === tiers.length - 1
          return (
            <li key={tier.tier} className="relative grid grid-cols-[auto_minmax(0,1fr)] gap-x-3">
              {/* The rail between discs: painted up to her tier, dashed after it */}
              {!last ? (
                <span
                  aria-hidden
                  className={`absolute top-12 bottom-1 left-[21px] ${state === 'done' ? 'w-0.5 rounded-full bg-ok-700' : 'w-0 border-l-2 border-dashed border-ink-muted/35'}`}
                />
              ) : null}
              <TierMedal tier={tier.tier} state={state} />
              <div
                className={`grid min-w-0 gap-1.5 rounded-xl ${last ? '' : 'mb-3'} ${
                  state === 'reached' ? 'border-2 border-marigold-600 bg-marigold/14 px-3 py-2.5' : 'px-1 pt-1 pb-2'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
                  <p className="leading-snug">
                    <span className={`${smallText} block font-semibold text-ink-muted`}>{fill(l.tier, { n: fmt.num(tier.tier) })}</span>
                    <span className={`block text-[18px] font-bold [&:lang(bn)]:text-[19px] ${state === 'locked' ? 'text-ink-muted' : 'text-ink'}`}>
                      {pick(tier.name)}
                    </span>
                  </p>
                  <RungChip state={state} />
                </div>
                <p className={`${smallText} text-ink`}>{pick(tier.rule)}</p>
                <div className="grid gap-1">
                  <p className="tabular flex flex-wrap items-baseline gap-x-2 text-[15px] leading-snug [&:lang(bn)]:text-[16px]">
                    <span className="text-ink-muted">{l.pay}</span>
                    <span className="whitespace-nowrap">
                      <span className="font-bold text-green-700">
                        {fmt.taka(tier.projectedPay.low)}–{fmt.taka(tier.projectedPay.high)}
                      </span>{' '}
                      <span className="text-ink-muted">{l.perMonth}</span>
                    </span>
                  </p>
                  <p className="flex">
                    <Tag>{l.target}</Tag>
                  </p>
                </div>

                {tier.tier === nextRung ? (
                  <div className="mt-1 grid gap-3 rounded-xl border-2 border-dashed border-marigold-700/55 bg-marigold/10 p-3">
                    <p className="text-[16px] leading-snug font-bold text-ink [&:lang(bn)]:text-[17px]">{pick(nextStep)}</p>
                    <ul aria-label={fill(l.needs, { n: fmt.num(nextRung) })} className="grid gap-2">
                      <Need ok={worker.rating >= minRating} label={fill(l.rating, { rating: digits(minRating.toFixed(1), lang) })} meta={yourRating} />
                      {nextRung === 3 ? (
                        <Need ok={courseDone} label={l.course} meta={course ? fill(l.courseNext, { course: pick(course) }) : l.courseDone} />
                      ) : (
                        <Need ok={confirmedShifts >= 60} label={fill(l.shifts, { n: fmt.num(60) })} meta={fill(l.shiftsYours, { n: fmt.num(confirmedShifts) })} />
                      )}
                    </ul>
                    {nextRung !== 3 || courseDone ? null : (
                      <Button variant="secondary" className="w-full" onClick={onGoToCourse}>
                        <ArrowDown aria-hidden />
                        {l.cta}
                      </Button>
                    )}
                  </div>
                ) : null}
              </div>
            </li>
          )
        })}
      </ol>
    </Card>
  )
}

function RungChip({ state }: { state: RungState }) {
  const { t } = useLang()
  const label = t.score.ladder.status[state]
  const tone = {
    done: 'border-ok/30 bg-ok/10 text-ok-700',
    reached: 'border-ink bg-ink text-marigold',
    locked: 'border-tin-300 bg-tin-200 text-ink-muted',
  }[state]
  return <span className={`inline-flex min-h-7 items-center rounded-full border px-2.5 text-[13px] leading-tight font-bold whitespace-nowrap [&:lang(bn)]:text-[14px] ${tone}`}>{label}</span>
}

function Need({ ok, label, meta }: { ok: boolean; label: string; meta: string }) {
  return (
    <li className="flex items-start gap-2.5">
      {ok ? (
        <CircleCheck aria-hidden className="mt-0.5 size-5 shrink-0 text-ok" strokeWidth={2.4} />
      ) : (
        <CircleDashed aria-hidden className="mt-0.5 size-5 shrink-0 text-ink-muted" />
      )}
      <span className="grid min-w-0">
        <span className={`${smallText} font-semibold text-ink`}>
          {label}
          <span className="sr-only">: </span>
        </span>
        <span className={`${smallText} tabular ${ok ? 'font-semibold text-ok-700' : 'text-ink-muted'}`}>{meta}</span>
      </span>
    </li>
  )
}
