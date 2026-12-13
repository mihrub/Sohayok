'use client'

import { useId, useMemo, useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import {
  ArrowRight, Baby, Check, ChevronDown, CircleCheck, CookingPot, HeartPulse, House, Info, Minus, Plus, Zap, type LucideIcon,
} from 'lucide-react'
import { Tag, clock, fill } from '@/components/features/landing/parts'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { inputClass } from '@/components/ui/Field'
import { AREA_RATES, DAYS_PER_MONTH, TASK_LABELS, TASK_PREMIUMS, getAreas, getFairWage, getServices } from '@/data'
import type { BookingRequest, TaskId } from '@/data'
import { useLang } from '@/i18n/LanguageProvider'
import { api } from '@/lib/api'
import { errorText } from '@/lib/errors'
import type { BookingView } from '@/types/api'
import { FLATS, GENDERS, LANGUAGES, SCHEDULES, TASK_IDS, bookingFromParams, demoBooking, hasBookingParams, toggleService } from './booking'
import { ActionDock, Col, FairWage, ScreenHeading, Segmented, legendClass, screenRoot, smallText } from './parts'

const SERVICES = getServices()
const AREAS = getAreas()
const ICONS: Record<string, LucideIcon> = { Home: House, CookingPot, Baby, HeartPulse, Zap }
// The landing's service roundel paint, one colour per service.
const PAINT = ['bg-marigold text-ink', 'bg-pink text-tin-50', 'bg-sky text-ink', 'bg-green-700 text-tin-50', 'bg-ink text-marigold']

/** Static HTML and the moment before the params are read: the demo booking. */
export function BookingFormFallback() {
  return <Form initial={demoBooking()} prefilled={false} />
}

/** Reads the link's params, then hands a fresh form its starting booking. */
export function BookingForm() {
  const params = useSearchParams()
  const key = params.toString()
  return <Form key={key} initial={bookingFromParams(params)} prefilled={hasBookingParams(params)} />
}

function Form({ initial, prefilled }: { initial: BookingRequest; prefilled: boolean }) {
  const { t, lang, pick, fmt } = useLang()
  const b = t.book
  const router = useRouter()
  const ids = useId()
  const [booking, setBooking] = useState<BookingRequest>(initial)
  const [customNeeds, setCustomNeeds] = useState<string | null>(null)
  const needs = customNeeds ?? (initial.specialNeeds ? pick(initial.specialNeeds) : '')
  const set = <K extends keyof BookingRequest>(k: K, v: BookingRequest[K]) => setBooking((cur) => ({ ...cur, [k]: v }))

  const est = useMemo(() => getFairWage(booking), [booking])
  const noTasks = booking.tasks.length === 0
  const noServices = booking.services.length === 0
  const areaName = pick(AREAS.find((a) => a.id === booking.area)!.name)

  const toggleTask = (id: TaskId) =>
    set('tasks', booking.tasks.includes(id) ? booking.tasks.filter((x) => x !== id) : TASK_IDS.filter((x) => x === id || booking.tasks.includes(x)))

  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  /** The API saves the booking and fixes its fair-wage band; the matches page reads it back by id. */
  const find = async () => {
    if (noTasks || noServices || busy) return
    const text = needs.trim()
    setBusy(true)
    setError(null)
    try {
      const created = await api.post<BookingView>('/bookings', { ...booking, specialNeeds: text || null })
      router.push(`/app/matches?booking=${encodeURIComponent(created.id)}`)
    } catch (err) {
      setError(errorText(err, t, lang))
      setBusy(false)
    }
  }

  return (
    <form
      className={`${screenRoot} gap-7`}
      onSubmit={(e) => {
        e.preventDefault()
        find()
      }}
    >
      <div className="grid gap-3">
        <ScreenHeading title={b.title} lede={b.lede} />
        {prefilled ? (
          <p className={`${smallText} flex items-start gap-2 rounded-xl border border-sky/45 bg-sky/10 px-3 py-2 text-ink`}>
            <Info aria-hidden className="mt-0.5 size-[18px] shrink-0 text-sky-700" />
            {b.prefilled}
          </p>
        ) : null}
      </div>

      <Col>
      {/* What you need */}
      <section aria-label={b.groups.need} className="grid gap-5">
        <fieldset aria-describedby={noServices ? `${ids}-services-error` : `${ids}-services-hint`}>
          <legend className={legendClass}>{b.service}</legend>
          <p id={`${ids}-services-hint`} className={`${smallText} -mt-1 mb-2 text-ink-muted`}>
            {b.serviceHint}
          </p>
          <div className="grid gap-2">
            {SERVICES.map((s, i) => {
              const Icon = ICONS[s.icon] ?? House
              const on = booking.services.includes(s.id)
              return (
                <label
                  key={s.id}
                  className={`press relative flex min-h-15 cursor-pointer items-center gap-3 rounded-2xl border-2 px-3 py-2 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-ink ${
                    on ? 'border-green-700 bg-tin-50 shadow-card' : 'border-tin-300 bg-tin-50 hover:border-green-700/50'
                  }`}
                >
                  <input type="checkbox" name={`${ids}-service`} value={s.id} checked={on} onChange={() => setBooking((cur) => toggleService(cur, s.id))} className="sr-only" />
                  <span aria-hidden className={`inline-flex size-10 shrink-0 items-center justify-center rounded-full ${PAINT[i % PAINT.length]}`}>
                    <Icon className="size-5" />
                  </span>
                  <span className="grid min-w-0 flex-1 gap-0.5">
                    <span className="text-[16px] leading-snug font-bold [&:lang(bn)]:text-[17px]">{pick(s.name)}</span>
                    <span className={`${smallText} text-ink-muted`}>{pick(s.tasks)}</span>
                  </span>
                  <span
                    aria-hidden
                    className={`inline-flex size-6 shrink-0 items-center justify-center rounded-[7px] border-2 transition-colors duration-150 ease-out ${
                      on ? 'border-green-700 bg-green-700 text-tin-50' : 'border-ink-muted/50 bg-tin-50'
                    }`}
                  >
                    {on ? <Check className="size-4" strokeWidth={3} /> : null}
                  </span>
                </label>
              )
            })}
          </div>
          {noServices ? (
            <p id={`${ids}-services-error`} role="alert" className={`${smallText} mt-2 font-semibold text-alert-700`}>
              {b.servicesError}
            </p>
          ) : null}
        </fieldset>

        <fieldset>
          <legend className={legendClass}>{b.schedule}</legend>
          <div className="grid grid-cols-2 gap-2">
            {SCHEDULES.map((s) => {
              const on = booking.schedule === s
              return (
                <label
                  key={s}
                  className={`press flex min-h-12 cursor-pointer items-center gap-2.5 rounded-xl border-2 px-3 text-[15.5px] leading-snug font-semibold has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-ink [&:lang(bn)]:text-[16.5px] ${
                    on ? 'border-green-700 bg-green-700 text-tin-50' : 'border-tin-300 bg-tin-50 text-ink hover:border-green-700/50'
                  }`}
                >
                  <input type="radio" name={`${ids}-schedule`} checked={on} onChange={() => set('schedule', s)} className="sr-only" />
                  <span
                    aria-hidden
                    className={`inline-flex size-5 shrink-0 items-center justify-center rounded-full border-2 ${on ? 'border-marigold bg-marigold text-ink' : 'border-ink-muted/60 bg-tin-50'}`}
                  >
                    {on ? <Check className="size-3.5" strokeWidth={3.5} /> : null}
                  </span>
                  {b.schedules[s]}
                </label>
              )
            })}
          </div>
          <p className={`${smallText} mt-2 tabular text-ink-muted`}>{fill(b.startsAt, { time: clock(booking.startTime, lang) })}</p>
        </fieldset>
      </section>

      </Col>

      <Col side>
      {/* Home and the work: everything the fair wage depends on */}
      <section aria-label={b.groups.home} className="grid gap-5 border-t border-tin-300 pt-6 lg:border-t-0 lg:pt-0">
        <div>
          <label htmlFor={`${ids}-area`} className={`block ${legendClass}`}>
            {b.area}
          </label>
          <div className="relative">
            <select
              id={`${ids}-area`}
              value={booking.area}
              onChange={(e) => set('area', e.target.value as BookingRequest['area'])}
              className={`${inputClass} min-h-12 cursor-pointer appearance-none pr-11 font-semibold`}
            >
              {AREAS.map((a) => (
                <option key={a.id} value={a.id}>
                  {pick(a.name)}
                </option>
              ))}
            </select>
            <ChevronDown aria-hidden className="pointer-events-none absolute top-1/2 right-3.5 size-5 -translate-y-1/2 text-ink-muted" />
          </div>
        </div>

        <Segmented
          name={`${ids}-flat`}
          legend={b.flat}
          value={booking.flat}
          onChange={(v) => set('flat', v)}
          options={FLATS.map((f) => ({ value: f, label: t.landing.calculator.flats[f] }))}
        />

        <fieldset>
          <legend className={legendClass}>{b.tasks}</legend>
          <div className="flex flex-wrap gap-2">
            {TASK_IDS.map((id) => {
              const on = booking.tasks.includes(id)
              const premium = TASK_PREMIUMS[id]
              return (
                <label key={id} className="press relative inline-flex">
                  <input
                    type="checkbox"
                    checked={on}
                    onChange={() => toggleTask(id)}
                    aria-describedby={noTasks ? `${ids}-tasks-error` : undefined}
                    className="peer absolute inset-0 z-10 m-0 cursor-pointer appearance-none rounded-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-700"
                  />
                  <span
                    className={`inline-flex min-h-11 items-center gap-1.5 rounded-full border px-3.5 text-[15px] leading-tight font-semibold transition-colors duration-200 ease-out [&:lang(bn)]:text-[16px] ${
                      on ? 'border-green-700 bg-green-700 text-tin-50' : 'border-tin-300 bg-tin-50 text-ink peer-hover:border-ink-muted/60'
                    }`}
                  >
                    {on ? <Check aria-hidden className="size-4" /> : <Plus aria-hidden className="size-4 text-ink-muted" />}
                    {pick(TASK_LABELS[id])}
                    {premium > 0 ? (
                      <span className={`tabular text-[13px] font-bold [&:lang(bn)]:text-[14px] ${on ? 'text-marigold' : 'text-pink-700'}`}>+{fmt.pct(premium)}</span>
                    ) : null}
                  </span>
                </label>
              )
            })}
          </div>
          {noTasks ? (
            <p id={`${ids}-tasks-error`} role="alert" className={`${smallText} mt-2 font-semibold text-alert-700`}>
              {b.tasksError}
            </p>
          ) : null}
        </fieldset>

        <div role="group" aria-labelledby={`${ids}-hours`}>
          <p id={`${ids}-hours`} className={legendClass}>
            {b.hours}
          </p>
          <div className="inline-flex items-center rounded-xl border border-tin-300 bg-tin-50 p-1 shadow-[inset_0_1px_2px_color-mix(in_srgb,var(--color-ink)_6%,transparent)]">
            <button
              type="button"
              aria-label={t.landing.calculator.fewer}
              disabled={booking.hoursPerDay <= 1}
              onClick={() => set('hoursPerDay', Math.max(1, booking.hoursPerDay - 1))}
              className="press inline-flex size-11 items-center justify-center rounded-[9px] text-green-700 hover:bg-tin-200 disabled:cursor-not-allowed disabled:opacity-35"
            >
              <Minus aria-hidden className="size-5" />
            </button>
            <output aria-live="polite" className="tabular min-w-[7.5ch] text-center text-[17px] font-bold">
              {fill(booking.hoursPerDay === 1 ? t.landing.calculator.hourOne : t.landing.calculator.hourMany, { n: fmt.num(booking.hoursPerDay) })}
            </output>
            <button
              type="button"
              aria-label={t.landing.calculator.more}
              disabled={booking.hoursPerDay >= 12}
              onClick={() => set('hoursPerDay', Math.min(12, booking.hoursPerDay + 1))}
              className="press inline-flex size-11 items-center justify-center rounded-[9px] text-green-700 hover:bg-tin-200 disabled:cursor-not-allowed disabled:opacity-35"
            >
              <Plus aria-hidden className="size-5" />
            </button>
          </div>
        </div>

        {/* Live fair-wage preview */}
        <Card data-testid="wage-preview" className="grid gap-3 border-2 border-green-700">
          <p className="sr-only" aria-live="polite">
            {`${b.preview.title}: ${fmt.taka(est.salary.mid)}, ${b.preview.range} ${fmt.taka(est.salary.low)}–${fmt.taka(est.salary.high)}`}
          </p>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-[15px] leading-snug font-semibold text-ink-muted [&:lang(bn)]:text-[16px]">{b.preview.title}</p>
            <Tag>{t.landing.assumption}</Tag>
          </div>
          <FairWage
            est={est}
            perMonth={b.preview.perMonth}
            rangeLabel={b.preview.range}
            floorText={fill(b.preview.floor, { floor: fmt.taka(est.floor) })}
          />
          <p className="flex items-center gap-2 rounded-xl bg-ok/10 px-3 py-2 text-[15px] leading-snug font-bold text-ok-700 [&:lang(bn)]:text-[16px]">
            <CircleCheck aria-hidden className="size-[18px] shrink-0" />
            {b.preview.toWorker}
          </p>
          <p className={`${smallText} tabular text-ink-muted`}>
            {fill(b.preview.basis, {
              hours: fmt.num(booking.hoursPerDay),
              days: fmt.num(DAYS_PER_MONTH),
              rate: fmt.taka(AREA_RATES[booking.area]),
              area: areaName,
            })}{' '}
            {fill(b.preview.sub, { n: fmt.taka(est.subscriptionPerQuarter) })}
          </p>
        </Card>
      </section>

      {/* Preferences */}
      <section aria-label={b.groups.prefs} className="grid gap-5 border-t border-tin-300 pt-6">
        <Segmented
          name={`${ids}-gender`}
          legend={b.gender}
          value={booking.genderPreference}
          onChange={(v) => set('genderPreference', v)}
          options={GENDERS.map((g) => ({ value: g, label: b.genders[g] }))}
        />
        <Segmented
          name={`${ids}-language`}
          legend={b.language}
          value={booking.language}
          onChange={(v) => set('language', v)}
          options={LANGUAGES.map((l) => ({ value: l, label: b.languages[l] }))}
        />
        <div>
          <label htmlFor={`${ids}-needs`} className={`block ${legendClass}`}>
            {b.needs} <span className="font-normal text-ink-muted">{b.optional}</span>
          </label>
          <textarea
            id={`${ids}-needs`}
            rows={3}
            value={needs}
            onChange={(e) => setCustomNeeds(e.target.value)}
            placeholder={b.needsPlaceholder}
            className={`${inputClass} resize-y`}
          />
        </div>
      </section>

      </Col>

      <ActionDock>
        {error ? (
          <p role="alert" className={`${smallText} mb-2 font-semibold text-alert-700`}>
            {error}
          </p>
        ) : null}
        <Button type="submit" size="lg" className="w-full" disabled={noTasks || noServices || busy}>
          {b.find}
          <ArrowRight aria-hidden />
        </Button>
      </ActionDock>
    </form>
  )
}
