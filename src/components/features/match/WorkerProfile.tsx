'use client'

import Link from 'next/link'
import type { CSSProperties } from 'react'
import { ArrowLeft, ArrowRight, Award, CalendarClock, CircleCheck, CircleDashed, Eye, Languages, MapPin, Star } from 'lucide-react'
import { PanelBorder } from '@/components/brand/PanelBorder'
import { digits, fill } from '@/components/features/landing/parts'
import { Card } from '@/components/ui/Card'
import { getServices } from '@/data'
import type { Worker } from '@/data'
import { useLang } from '@/i18n/LanguageProvider'
import { HireButton } from './HireButton'
import { ActionDock, Col, screenRoot, SectionTitle, TrustChips, WorkerAvatar, WorkerPlate, dateLabel, smallText } from '@/components/features/booking/parts'

const SERVICES = getServices()
const CHECKS = ['nid', 'faceMatch', 'police', 'references'] as const

/** A verified worker's profile as a household sees it. With a booking, it ends in "choose her". */
export function WorkerProfile({ worker: w, bookingId }: { worker: Worker; bookingId: string | null }) {
  const { t, lang, pick, fmt } = useLang()
  const p = t.profile
  const name = pick(w.name)
  const firstName = name.split(' ').filter((s) => !s.endsWith('.'))[0]
  const checkLabel = { nid: p.verified.nid, faceMatch: p.verified.face, police: p.verified.police, references: p.verified.references }
  const shownLabel = (f: (typeof w.visibleFields)[number]) =>
    f === 'age' ? (w.age === null ? '' : fill(p.shown.fields.age, { n: fmt.num(w.age) })) : f === 'address' ? `${p.shown.fields.address}: ${pick(w.area)}` : p.shown.fields[f]

  const stats = [
    {
      label: p.stats.rating,
      value: (
        <span className="inline-flex items-center gap-1">
          <Star aria-hidden className="size-5 fill-marigold text-marigold-600" />
          {digits(w.rating.toFixed(1), lang)}
        </span>
      ),
      note: fill(p.stats.reviews, { n: fmt.num(w.reviewCount) }),
    },
    { label: p.stats.shifts, value: fmt.num(w.confirmedShifts), note: null },
    { label: p.stats.experience, value: fill(p.stats.years, { n: fmt.num(w.yearsExperience) }), note: null },
  ]

  return (
    <div className={`${screenRoot} gap-6`}>
      <Link
        href={bookingId ? `/app/matches?booking=${encodeURIComponent(bookingId)}` : '/app'}
        className="press -ml-2 inline-flex min-h-11 items-center gap-1.5 justify-self-start rounded-lg px-2 text-[15px] font-semibold text-green-700 no-underline hover:bg-green-700/8 [&:lang(bn)]:text-[16px]"
      >
        <ArrowLeft aria-hidden className="size-[18px]" />
        {p.back}
      </Link>

      <Col side sticky>
      {/* Header: the CV's name block on painted green, with the plate hung beneath */}
      <div className="-mt-3">
        <PanelBorder tone="green">
          <div className="grid justify-items-center gap-2.5 pb-10 text-center">
            <WorkerAvatar worker={w} size="lg" />
            <h1 tabIndex={-1} className="text-[1.6rem] leading-snug font-bold text-tin-50 outline-none [&:lang(bn)]:text-[1.7rem]">
              {name}
            </h1>
            <TrustChips worker={w} onDark className="justify-center" />
            <p className={`${smallText} flex flex-wrap justify-center gap-x-3 gap-y-1 text-tin/85`}>
              <span className="inline-flex items-center gap-1">
                <MapPin aria-hidden className="size-4 text-sky" />
                {fill(p.lives, { area: pick(w.area) })}
              </span>
              <span className="inline-flex items-center gap-1">
                <CalendarClock aria-hidden className="size-4 text-sky" />
                {fill(p.available, { when: pick(w.availability) })}
              </span>
            </p>
          </div>
        </PanelBorder>
        <div className="relative z-10 -mt-10 grid justify-items-center gap-2">
          <div data-reveal className="plate-drop" style={{ '--reveal-delay': '80ms' } as CSSProperties}>
            <WorkerPlate worker={w} size="lg" />
          </div>
          <p className={`${smallText} text-ink-muted`}>{p.plateNote}</p>
        </div>
      </div>

      <dl className="grid grid-cols-3 divide-x divide-tin-300 rounded-2xl border border-tin-300 bg-tin-50 py-3 shadow-card">
        {stats.map((s) => (
          <div key={s.label} className="grid content-start justify-items-center gap-0.5 px-2 text-center">
            <dt className="order-2 text-[13px] leading-snug font-semibold text-ink-muted [&:lang(bn)]:text-[14px]">{s.label}</dt>
            <dd className="tabular order-1 text-[1.35rem] leading-tight font-bold text-ink">{s.value}</dd>
            {s.note ? <dd className="tabular order-3 text-[13px] leading-snug text-ink-muted [&:lang(bn)]:text-[14px]">{s.note}</dd> : null}
          </div>
        ))}
      </dl>

      </Col>

      <Col>
      <Card as="section" aria-labelledby="checks-title" className="grid gap-3">
        <SectionTitle id="checks-title">{p.verified.title}</SectionTitle>
        <ul className="grid gap-x-4 gap-y-2.5 min-[380px]:grid-cols-2">
          {CHECKS.map((k) => {
            const on = w.verification[k]
            return (
              <li key={k} className="flex items-start gap-2">
                {on ? (
                  <CircleCheck aria-hidden className="mt-0.5 size-5 shrink-0 text-ok" strokeWidth={2.4} />
                ) : (
                  <CircleDashed aria-hidden className="mt-0.5 size-5 shrink-0 text-ink-muted" />
                )}
                <span className="grid">
                  <span className="text-[15px] leading-snug font-semibold [&:lang(bn)]:text-[16px]">{checkLabel[k]}</span>
                  <span className={`${smallText} tabular text-ink-muted`}>{on ? dateLabel(on, lang) : p.verified.pending}</span>
                </span>
              </li>
            )
          })}
        </ul>
      </Card>

      <Card as="section" aria-labelledby="skills-title" className="grid gap-4">
        <div className="grid gap-2">
          <SectionTitle id="skills-title">{p.skills}</SectionTitle>
          <ul className="flex flex-wrap gap-1.5">
            {w.services.map((s) => (
              <li key={s} className="inline-flex min-h-8 items-center rounded-full border border-green-700/40 bg-green-700/8 px-3 text-[14px] font-semibold text-green-700 [&:lang(bn)]:text-[15px]">
                {pick(SERVICES.find((x) => x.id === s)!.name)}
              </li>
            ))}
          </ul>
        </div>
        <div className="grid gap-1 border-t border-tin-200 pt-3">
          <h3 className="flex items-center gap-1.5 text-[15px] font-bold [&:lang(bn)]:text-[16px]">
            <Languages aria-hidden className="size-[18px] text-green-700" />
            {p.languages}
          </h3>
          <p className={`${smallText} text-ink`}>{w.languages.map(pick).join(' · ')}</p>
        </div>
        <div className="grid gap-2 border-t border-tin-200 pt-3">
          <h3 className="flex items-center gap-1.5 text-[15px] font-bold [&:lang(bn)]:text-[16px]">
            <Award aria-hidden className="size-[18px] text-marigold-600" />
            {p.certificates}
          </h3>
          {w.certificates.length > 0 ? (
            <ul className="grid gap-2">
              {w.certificates.map((c) => (
                <li key={c.en} className="flex items-center gap-2.5 rounded-xl border border-tin-300 bg-tin px-3 py-2">
                  <span aria-hidden className="inline-flex size-8 shrink-0 items-center justify-center rounded-full bg-marigold text-ink">
                    <Award className="size-4" />
                  </span>
                  <span className="text-[15px] leading-snug font-semibold [&:lang(bn)]:text-[16px]">{pick(c)}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className={`${smallText} text-ink-muted`}>{p.noCertificates}</p>
          )}
        </div>
      </Card>

      <Card as="section" aria-labelledby="shown-title" className="grid gap-2.5">
        <SectionTitle id="shown-title">{p.shown.title}</SectionTitle>
        <ul className="flex flex-wrap gap-1.5">
          {w.visibleFields.map((f) => (
            <li key={f} className="inline-flex min-h-8 items-center gap-1.5 rounded-full border border-sky/45 bg-sky/10 px-3 text-[14px] font-semibold text-sky-700 [&:lang(bn)]:text-[15px]">
              <Eye aria-hidden className="size-4" />
              {shownLabel(f)}
            </li>
          ))}
        </ul>
        <p className={`${smallText} text-ink-muted`}>{fill(p.shown.body, { name: firstName })}</p>
      </Card>

      <section aria-labelledby="reviews-title" className="grid gap-3">
        <div className="flex items-baseline justify-between gap-3">
          <SectionTitle id="reviews-title">{p.reviews}</SectionTitle>
          <span className={`${smallText} tabular text-ink-muted`}>{fill(p.stats.reviews, { n: fmt.num(w.reviewCount) })}</span>
        </div>
        <ul className="grid gap-2.5">
          {w.reviews.map((r, i) => (
            <li key={`${r.date}-${i}`} data-testid="review">
              <Card className="grid gap-1.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="inline-flex gap-0.5" role="img" aria-label={`${fmt.num(r.rating)}/${fmt.num(5)}`}>
                    {Array.from({ length: 5 }, (_, i) => (
                      <Star key={i} aria-hidden className={`size-4 ${i < r.rating ? 'fill-marigold text-marigold-600' : 'text-tin-300'}`} />
                    ))}
                  </span>
                  <span className={`${smallText} tabular text-ink-muted`}>{dateLabel(r.date, lang)}</span>
                </div>
                <p className="text-[15.5px] leading-relaxed text-ink [&:lang(bn)]:text-[16.5px]">{pick(r.text)}</p>
                <p className={`${smallText} font-semibold text-ink-muted`}>{pick(r.author)}</p>
              </Card>
            </li>
          ))}
        </ul>
      </section>

      </Col>

      {bookingId ? (
        <ActionDock>
          <HireButton bookingId={bookingId} workerId={w.id} size="lg" className="w-full">
            {fill(p.choose, { name: firstName })}
            <ArrowRight aria-hidden />
          </HireButton>
        </ActionDock>
      ) : null}
    </div>
  )
}
