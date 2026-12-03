'use client'

import { useId, useMemo, useState } from 'react'
import { ArrowRight, Check, ChevronDown, CircleCheck, HeartHandshake, Minus, Plus, Repeat, ShieldCheck, UserCheck } from 'lucide-react'
import { DisplayText } from '@/components/brand/DisplayText'
import { PanelBorder } from '@/components/brand/PanelBorder'
import { Button } from '@/components/ui/Button'
import { inputClass } from '@/components/ui/Field'
import { AREA_RATES, DAYS_PER_MONTH, DEMO_BOOKING, FLAT_FACTORS, TASK_LABELS, TASK_PREMIUMS, calculateHousehold, getAreas } from '@/data'
import type { AreaId, FlatSize, TaskId } from '@/data'
import { useLang } from '@/i18n/LanguageProvider'
import { RollingNumber, Tag, fill, wrap } from './parts'

const AREAS = getAreas()
const FLATS = Object.keys(FLAT_FACTORS) as FlatSize[]
const TASKS = Object.keys(TASK_LABELS) as TaskId[]
const PAYS_FOR_ICONS = [UserCheck, Repeat, ShieldCheck, HeartHandshake]

const legend = 'mb-2 text-[15px] leading-snug font-semibold text-ink'

/** The fair range drawn on a track, with the mid marked and the wage floor as a pink tick. */
export function RangeMeter({ low, mid, high, floor }: { low: number; mid: number; high: number; floor: number }) {
  const min = floor * 0.85
  const max = high * 1.08
  const at = (v: number) => `${((v - min) / (max - min)) * 100}%`
  const move = 'transition-[left,width] duration-[250ms] ease-out'
  return (
    <div aria-hidden className="relative h-7">
      <span className="absolute inset-x-0 top-2.5 h-2 rounded-full bg-tin-200" />
      <span
        className={`absolute top-2.5 h-2 rounded-full bg-green-700/35 ${move}`}
        style={{ left: at(low), width: `calc(${at(high)} - ${at(low)})` }}
      />
      <span className={`absolute top-1 h-5 w-[3px] -translate-x-1/2 rounded-full bg-pink ${move}`} style={{ left: at(floor) }} />
      <span
        className={`absolute top-0.5 size-6 -translate-x-1/2 rounded-full border-[3px] border-tin-50 bg-green-700 shadow-[0_1px_3px_color-mix(in_srgb,var(--color-ink)_35%,transparent)] ${move}`}
        style={{ left: at(mid) }}
      />
    </div>
  )
}

export function Calculator() {
  const { t, lang, pick, fmt } = useLang()
  const c = t.landing.calculator
  const ids = useId()
  // Defaults are the demo household: Dhanmondi, 2 bedrooms, sweeping and dishes, 4 hours.
  const [area, setArea] = useState<AreaId>(DEMO_BOOKING.area)
  const [flat, setFlat] = useState<FlatSize>(DEMO_BOOKING.flat)
  const [tasks, setTasks] = useState<TaskId[]>([...DEMO_BOOKING.tasks])
  const [hours, setHours] = useState(DEMO_BOOKING.hoursPerDay)

  const est = useMemo(() => calculateHousehold({ area, flat, tasks, hoursPerDay: hours }), [area, flat, tasks, hours])
  const toggleTask = (id: TaskId) =>
    setTasks((cur) => (cur.includes(id) ? cur.filter((x) => x !== id) : TASKS.filter((x) => x === id || cur.includes(x))))

  const areaName = pick(AREAS.find((a) => a.id === area)!.name)
  const flatIndex = FLATS.indexOf(flat)
  const href = `/app/book?area=${area}&flat=${flat}&tasks=${tasks.join(',')}&hours=${hours}&service=part-time`
  const titleSize = lang === 'bn' ? 'text-[2.3rem] md:text-[2.9rem]' : 'text-[2rem] md:text-[2.6rem]'

  return (
    <section
      id="calculator"
      aria-labelledby="calc-title"
      className="scroll-mt-16 bg-tin-200 py-16 md:scroll-mt-[72px] md:py-24"
    >
      <div className={wrap}>
        <PanelBorder tone="tin">
          <div className="grid gap-x-12 gap-y-10 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
            <div className="grid gap-3 lg:col-span-2">
              <DisplayText as="h2" id="calc-title" className={`${titleSize} text-green-700`}>
                {c.title}
              </DisplayText>
              <p className="max-w-[52ch] text-[1.05rem] leading-relaxed text-ink-muted md:text-lg">{c.lede}</p>
            </div>

            {/* Inputs */}
            <form className="grid content-start gap-6" onSubmit={(e) => e.preventDefault()}>
              <div>
                <label htmlFor={`${ids}-area`} className={`block ${legend}`}>
                  {c.area}
                </label>
                <div className="relative">
                  <select
                    id={`${ids}-area`}
                    value={area}
                    onChange={(e) => setArea(e.target.value as AreaId)}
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

              <fieldset>
                <legend className={legend}>{c.flat}</legend>
                <div className="relative grid grid-cols-4 rounded-xl border border-tin-300 bg-tin-200 p-1">
                  <span
                    aria-hidden
                    className="absolute inset-y-1 left-1 w-[calc((100%-0.5rem)/4)] rounded-[9px] bg-green-700 shadow-[0_1px_2px_color-mix(in_srgb,var(--color-ink)_25%,transparent)] transition-transform duration-200 ease-out"
                    style={{ transform: `translateX(${flatIndex * 100}%)` }}
                  />
                  {FLATS.map((f) => (
                    <label key={f} className="relative flex min-h-11 items-center justify-center px-1 text-center">
                      <input
                        type="radio"
                        name={`${ids}-flat`}
                        value={f}
                        checked={flat === f}
                        onChange={() => setFlat(f)}
                        className="peer absolute inset-0 z-10 m-0 cursor-pointer appearance-none rounded-[9px] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ink"
                      />
                      <span className="relative text-[14px] [&:lang(bn)]:text-[15px] leading-tight font-semibold whitespace-nowrap text-ink-muted transition-colors duration-200 ease-out peer-checked:text-tin-50 sm:text-[15px]">
                        {c.flats[f]}
                      </span>
                    </label>
                  ))}
                </div>
              </fieldset>

              <fieldset>
                <legend className={legend}>{c.tasks}</legend>
                <div className="flex flex-wrap gap-2">
                  {TASKS.map((id) => {
                    const on = tasks.includes(id)
                    const premium = TASK_PREMIUMS[id]
                    return (
                      <label key={id} className="press relative inline-flex">
                        <input
                          type="checkbox"
                          checked={on}
                          onChange={() => toggleTask(id)}
                          className="peer absolute inset-0 z-10 m-0 cursor-pointer appearance-none rounded-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-700"
                        />
                        <span
                          className={`inline-flex min-h-11 items-center gap-1.5 rounded-full border px-3.5 text-[15px] leading-tight font-semibold transition-colors duration-200 ease-out ${
                            on
                              ? 'border-green-700 bg-green-700 text-tin-50'
                              : 'border-tin-300 bg-tin-50 text-ink peer-hover:border-ink-muted/60'
                          }`}
                        >
                          {on ? <Check aria-hidden className="size-4" /> : <Plus aria-hidden className="size-4 text-ink-muted" />}
                          {pick(TASK_LABELS[id])}
                          {premium > 0 ? (
                            <span className={`tabular text-[13px] [&:lang(bn)]:text-[14px] font-bold ${on ? 'text-marigold' : 'text-pink-700'}`}>
                              +{fmt.pct(premium)}
                            </span>
                          ) : null}
                        </span>
                      </label>
                    )
                  })}
                </div>
                <p className="mt-2 text-[14px] [&:lang(bn)]:text-[15px] leading-snug text-ink-muted">
                  {fill(c.tasksHint, { cook: fmt.pct(TASK_PREMIUMS.cooking), care: fmt.pct(TASK_PREMIUMS['baby-care']) })}
                </p>
              </fieldset>

              <div role="group" aria-labelledby={`${ids}-hours`}>
                <p id={`${ids}-hours`} className={legend}>
                  {c.hours}
                </p>
                <div className="inline-flex items-center rounded-xl border border-tin-300 bg-tin-50 p-1 shadow-[inset_0_1px_2px_color-mix(in_srgb,var(--color-ink)_6%,transparent)]">
                  <button
                    type="button"
                    aria-label={c.fewer}
                    disabled={hours <= 1}
                    onClick={() => setHours((h) => Math.max(1, h - 1))}
                    className="press inline-flex size-11 items-center justify-center rounded-[9px] text-green-700 hover:bg-tin-200 disabled:cursor-not-allowed disabled:opacity-35"
                  >
                    <Minus aria-hidden className="size-5" />
                  </button>
                  <output aria-live="polite" className="tabular min-w-[7.5ch] text-center text-[17px] font-bold">
                    {fill(hours === 1 ? c.hourOne : c.hourMany, { n: fmt.num(hours) })}
                  </output>
                  <button
                    type="button"
                    aria-label={c.more}
                    disabled={hours >= 12}
                    onClick={() => setHours((h) => Math.min(12, h + 1))}
                    className="press inline-flex size-11 items-center justify-center rounded-[9px] text-green-700 hover:bg-tin-200 disabled:cursor-not-allowed disabled:opacity-35"
                  >
                    <Plus aria-hidden className="size-5" />
                  </button>
                </div>
              </div>
            </form>

            {/* Outputs */}
            <div className="grid content-start gap-5">
              <div className="grid gap-4 sm:grid-cols-2">
                <div
                  data-testid="calc-salary"
                  className="flex flex-col gap-3 rounded-2xl border-2 border-green-700 bg-tin-50 p-5 shadow-card sm:p-6"
                >
                  <p className="text-[15px] leading-snug font-semibold text-ink-muted">{c.salary.title}</p>
                  <p className="flex flex-wrap items-baseline gap-x-2 text-green-700">
                    <span data-testid="calc-mid" className="text-[2.75rem] leading-none font-bold lg:text-[3.1rem]">
                      <RollingNumber text={fmt.taka(est.salary.mid)} lang={lang} />
                    </span>
                    <span className="text-[15px] font-semibold text-ink-muted">{c.salary.perMonth}</span>
                  </p>
                  <p className="flex flex-wrap items-baseline gap-x-2 text-[15px] leading-snug">
                    <span className="text-ink-muted">{c.salary.range}</span>
                    <span className="inline-flex items-baseline font-bold">
                      <RollingNumber text={fmt.taka(est.salary.low)} lang={lang} />
                      <span aria-hidden className="px-1">–</span>
                      <RollingNumber text={fmt.taka(est.salary.high)} lang={lang} />
                    </span>
                  </p>
                  <RangeMeter low={est.salary.low} mid={est.salary.mid} high={est.salary.high} floor={est.floor} />
                  <p className="flex items-center gap-2 text-[14px] [&:lang(bn)]:text-[15px] leading-snug text-ink-muted">
                    <span aria-hidden className="h-3.5 w-[3px] shrink-0 rounded-full bg-pink" />
                    {fill(c.salary.floor, { floor: fmt.taka(est.floor) })}
                  </p>
                  <p className="mt-auto flex items-center gap-2 rounded-xl bg-ok/10 px-3 py-2 text-[15px] leading-snug font-bold text-ok-700">
                    <CircleCheck aria-hidden className="size-[18px] shrink-0" />
                    {c.salary.toWorker}
                  </p>
                </div>

                <div
                  data-testid="calc-subscription"
                  className="surface-dark flex flex-col gap-3 rounded-2xl border-2 border-green-900 bg-green-900 p-5 shadow-card sm:p-6"
                >
                  <p className="text-[15px] leading-snug font-semibold text-tin/80">{c.sub.title}</p>
                  <p className="tabular flex flex-wrap items-baseline gap-x-2">
                    <span className="text-[2.75rem] leading-none font-bold text-marigold lg:text-[3.1rem]">
                      {fmt.taka(est.subscriptionPerQuarter)}
                    </span>
                    <span className="text-[15px] font-semibold text-tin/80">{c.sub.perQuarter}</span>
                  </p>
                  <p className="text-[14px] [&:lang(bn)]:text-[15px] leading-snug text-tin/85">
                    {fill(c.sub.perMonth, { n: fmt.taka(est.subscriptionPerMonthEquivalent) })}
                  </p>
                  <div className="grid gap-1.5">
                    <p className="text-[14px] [&:lang(bn)]:text-[15px] text-tin/85">{c.sub.paysFor}</p>
                    <ul className="grid grid-cols-2 gap-x-3 gap-y-1.5">
                      {c.sub.items.map((item, i) => {
                        const Icon = PAYS_FOR_ICONS[i]
                        return (
                          <li key={item} className="flex items-center gap-1.5 text-[14px] [&:lang(bn)]:text-[15px] leading-snug font-semibold">
                            <Icon aria-hidden className="size-4 shrink-0 text-sky" />
                            {item}
                          </li>
                        )
                      })}
                    </ul>
                  </div>
                  <p className="mt-auto rounded-xl bg-tin/10 px-3 py-2 text-[14px] [&:lang(bn)]:text-[15px] leading-snug text-tin/90">
                    {fill(c.sub.welfare, {
                      n: fmt.taka(est.welfareFundPerQuarter),
                      total: fmt.taka(est.subscriptionPerQuarter),
                    })}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
                <p className="text-[14px] [&:lang(bn)]:text-[15px] leading-snug text-ink-muted">
                  {fill(c.basis, { rate: fmt.taka(AREA_RATES[area]), area: areaName, days: fmt.num(DAYS_PER_MONTH) })}
                </p>
                <Tag>{t.landing.assumption}</Tag>
              </div>

              <Button href={href} size="lg" className="w-full sm:w-auto sm:justify-self-start">
                {c.book}
                <ArrowRight aria-hidden />
              </Button>
            </div>
          </div>
        </PanelBorder>
      </div>
    </section>
  )
}
