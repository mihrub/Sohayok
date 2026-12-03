'use client'

import type { ReactNode, Ref } from 'react'
import { Star, type LucideIcon } from 'lucide-react'
import { TrustPlate } from '@/components/brand/TrustPlate'
import { RangeMeter } from '@/components/features/landing/Calculator'
import { RollingNumber, digits, fill } from '@/components/features/landing/parts'
import { Badge } from '@/components/ui/Badge'
import { getDemoWorkerId, getScore } from '@/data'
import type { HouseholdEstimate, Tier, Worker } from '@/data'
import { useLang } from '@/i18n/LanguageProvider'
import type { Lang, Localized } from '@/i18n/types'

export { bodyText, smallText } from '@/components/features/verify/parts'

/** Career tier names (Verified Starter, Trusted Pro, Certified Specialist), from the score data. */
const TIER_NAMES = Object.fromEntries(getScore(getDemoWorkerId()).tiers.map((t) => [t.tier, t.name])) as Record<Tier, Localized>

/** The demo "today" across the household screens (Wednesday 2 December 2026). */
export const DEMO_TODAY = '2026-12-02'

const MONTHS: Record<Lang, string[]> = {
  en: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
  bn: ['জানুয়ারি', 'ফেব্রুয়ারি', 'মার্চ', 'এপ্রিল', 'মে', 'জুন', 'জুলাই', 'আগস্ট', 'সেপ্টেম্বর', 'অক্টোবর', 'নভেম্বর', 'ডিসেম্বর'],
}
const WEEKDAYS: Record<Lang, string[]> = {
  en: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
  bn: ['রবিবার', 'সোমবার', 'মঙ্গলবার', 'বুধবার', 'বৃহস্পতিবার', 'শুক্রবার', 'শনিবার'],
}

/** "2026-12-03" -> "3 December 2026" / "৩ ডিসেম্বর ২০২৬", optionally with the weekday first. */
export function dateLabel(iso: string, lang: Lang, { weekday = false, year = true } = {}): string {
  const [y, m, d] = iso.split('-').map(Number)
  const day = new Date(Date.UTC(y, m - 1, d)).getUTCDay()
  const text = `${d} ${MONTHS[lang][m - 1]}${year ? ` ${y}` : ''}`
  return digits(weekday ? `${WEEKDAYS[lang][day]}, ${text}` : text, lang)
}

/** "Dhaka Metro-S 12-345" -> the plate's two lines. */
export function plateParts(w: Worker, pick: (l: Localized) => string) {
  const plate = pick(w.plateId)
  const cut = plate.lastIndexOf(' ')
  return { district: plate.slice(0, cut), plateId: plate.slice(cut + 1) }
}

export function WorkerPlate({ worker, size = 'sm', className }: { worker: Worker; size?: 'sm' | 'lg'; className?: string }) {
  const { pick } = useLang()
  const p = plateParts(worker, pick)
  return <TrustPlate district={p.district} plateId={p.plateId} score={worker.trustScore} size={size} className={className} />
}

const AVATAR = {
  sm: 'size-12 text-[17px]',
  md: 'size-14 text-[19px]',
  lg: 'size-[72px] text-[24px] border-[3px]',
}

/** Initials on painted green with a marigold rim: no photos in the demo. */
export function WorkerAvatar({ worker, size = 'md' }: { worker: Worker; size?: keyof typeof AVATAR }) {
  return (
    <span
      aria-hidden
      className={`tabular inline-flex shrink-0 items-center justify-center rounded-full border-2 border-marigold bg-green-700 font-bold tracking-[0.02em] text-tin-50 shadow-[0_2px_0_color-mix(in_srgb,var(--color-ink)_22%,transparent)] ${AVATAR[size]}`}
    >
      {worker.initials}
    </span>
  )
}

/** Skill badge (enamel medal colours) and career tier, side by side. */
export function TrustChips({ worker, onDark = false, className = '' }: { worker: Worker; onDark?: boolean; className?: string }) {
  const { t, pick, fmt } = useLang()
  const tier = fill(t.profile.tier, { n: fmt.num(worker.tier), name: pick(TIER_NAMES[worker.tier]) })
  return (
    <span className={`flex flex-wrap items-center gap-1.5 ${className}`.trim()}>
      <Badge tone={worker.badge}>{fill(t.verify.badgeName, { badge: t.verify.badges[worker.badge] })}</Badge>
      {onDark ? (
        <Badge tone="info" className="border-sky/55! bg-sky/18! text-tin-50!">
          {tier}
        </Badge>
      ) : (
        <Badge tone="info">{tier}</Badge>
      )}
    </span>
  )
}

/** "Tier 2 · Trusted Pro" as plain text. */
export function tierLabel(worker: Worker, t: ReturnType<typeof useLang>['t'], pick: (l: Localized) => string, num: (n: number) => string) {
  return fill(t.profile.tier, { n: num(worker.tier), name: pick(TIER_NAMES[worker.tier]) })
}

/** "★ 4.8 · 23 reviews" with the rating digits in the current script. */
export function Rating({ worker, onDark = false, className = '' }: { worker: Worker; onDark?: boolean; className?: string }) {
  const { t, lang, fmt } = useLang()
  return (
    <span className={`tabular inline-flex items-center gap-1 ${className}`.trim()}>
      <Star aria-hidden className="size-4 shrink-0 fill-marigold text-marigold-600" />
      <span className={`font-bold ${onDark ? 'text-tin-50' : 'text-ink'}`}>{digits(worker.rating.toFixed(1), lang)}</span>
      <span className={onDark ? 'text-tin/80' : 'text-ink-muted'}>· {fill(t.matches.reviews, { n: fmt.num(worker.reviewCount) })}</span>
    </span>
  )
}

type HeadingProps = { title: ReactNode; lede?: ReactNode; headingRef?: Ref<HTMLHeadingElement>; aside?: ReactNode }

/** Screen title: the page's h1 and one plain line under it. */
export function ScreenHeading({ title, lede, headingRef, aside }: HeadingProps) {
  return (
    <div className="grid gap-1">
      <div className="flex items-start justify-between gap-3">
        <h1 ref={headingRef} tabIndex={-1} className="min-w-0 text-[1.5rem] leading-snug font-bold outline-none [&:lang(bn)]:text-[1.6rem]">
          {title}
        </h1>
        {aside}
      </div>
      {lede ? <p className="text-[16px] leading-relaxed text-ink-muted [&:lang(bn)]:text-[17px]">{lede}</p> : null}
    </div>
  )
}

/** Section heading inside a screen. */
export function SectionTitle({ children, id, className = '' }: { children: ReactNode; id?: string; className?: string }) {
  return (
    <h2 id={id} className={`text-[17px] leading-snug font-bold [&:lang(bn)]:text-[18px] ${className}`.trim()}>
      {children}
    </h2>
  )
}

/**
 * Root of a household screen with an ActionDock: at least one viewport tall
 * (less the shell header, main padding and tab bar), so the dock rests at the
 * bottom even on a short step.
 */
export const screenRoot = 'flex min-h-[calc(100dvh-148px)] flex-col'

/**
 * The screen's main action, docked above the tab bar so it stays in reach.
 * Solid tin, so scrolled text never shows through; a short fade above the
 * hairline eases content into it.
 * Under 768px the global Demo pill floats at the bar's left, so the action
 * starts right of it; from 768px the pill sits outside the phone column.
 */
export function ActionDock({ children, className = '' }: { children: ReactNode; className?: string }) {
  return (
    <div
      data-action-dock
      className={`sticky bottom-[calc(57px+env(safe-area-inset-bottom))] z-20 -mx-4 mt-auto border-t border-tin-300 bg-tin py-3 pr-4 pl-[7.5rem] before:pointer-events-none before:absolute before:inset-x-0 before:-top-[13px] before:h-3 before:bg-[linear-gradient(to_top,var(--color-tin),transparent)] md:pl-4 ${className}`.trim()}
    >
      {children}
    </div>
  )
}

/** The fair wage: the suggested monthly figure, the range on a track, and the floor tick. */
export function FairWage({ est, perMonth, rangeLabel, floorText, size = 'md' }: {
  est: HouseholdEstimate
  perMonth: string
  rangeLabel: string
  floorText: string
  size?: 'sm' | 'md' | 'lg'
}) {
  const { lang, fmt } = useLang()
  return (
    <div className="grid gap-2.5">
      <p className="flex flex-wrap items-baseline gap-x-2 text-green-700">
        <span className={`leading-none font-bold ${size === 'lg' ? 'text-[2.75rem]' : size === 'sm' ? 'text-[2rem]' : 'text-[2.4rem]'}`}>
          <RollingNumber text={fmt.taka(est.salary.mid)} lang={lang} />
        </span>
        <span className="text-[15px] font-semibold text-ink-muted [&:lang(bn)]:text-[16px]">{perMonth}</span>
      </p>
      <p className="flex flex-wrap items-baseline gap-x-2 text-[15px] leading-snug [&:lang(bn)]:text-[16px]">
        <span className="text-ink-muted">{rangeLabel}</span>
        <span className="inline-flex items-baseline font-bold text-ink">
          <RollingNumber text={fmt.taka(est.salary.low)} lang={lang} />
          <span aria-hidden className="px-1">–</span>
          <RollingNumber text={fmt.taka(est.salary.high)} lang={lang} />
        </span>
      </p>
      <RangeMeter low={est.salary.low} mid={est.salary.mid} high={est.salary.high} floor={est.floor} />
      <p className="flex items-center gap-2 text-[14px] leading-snug text-ink-muted [&:lang(bn)]:text-[15px]">
        <span aria-hidden className="h-3.5 w-[3px] shrink-0 rounded-full bg-pink" />
        {floorText}
      </p>
    </div>
  )
}

type SegmentedProps<T extends string> = {
  name: string
  legend: string
  options: { value: T; label: string; icon?: LucideIcon }[]
  value: T
  onChange: (v: T) => void
  /** `lg`: taller segments with the icon above the word (worker screens). */
  size?: 'md' | 'lg'
  /** Visually hide the legend when a heading above already names the choice. */
  hideLegend?: boolean
}

/** A row of radios drawn as one segmented control; the green pill slides to the choice. */
export function Segmented<T extends string>({ name, legend, options, value, onChange, size = 'md', hideLegend = false }: SegmentedProps<T>) {
  const index = Math.max(0, options.findIndex((o) => o.value === value))
  const n = options.length
  return (
    <fieldset>
      <legend className={hideLegend ? 'sr-only' : legendClass}>{legend}</legend>
      <div className="relative grid rounded-xl border border-tin-300 bg-tin-200 p-1" style={{ gridTemplateColumns: `repeat(${n}, minmax(0, 1fr))` }}>
        <span
          aria-hidden
          className="absolute inset-y-1 left-1 rounded-[9px] bg-green-700 shadow-[0_1px_2px_color-mix(in_srgb,var(--color-ink)_25%,transparent)] transition-transform duration-200 ease-out"
          style={{ width: `calc((100% - 0.5rem) / ${n})`, transform: `translateX(${index * 100}%)` }}
        />
        {options.map((o) => (
          <label key={o.value} className={`relative flex items-center justify-center px-1 text-center ${size === 'lg' ? 'min-h-[68px]' : 'min-h-11'}`}>
            <input
              type="radio"
              name={name}
              value={o.value}
              checked={value === o.value}
              onChange={() => onChange(o.value)}
              className="peer absolute inset-0 z-10 m-0 cursor-pointer appearance-none rounded-[9px] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ink"
            />
            <span
              className={`relative flex items-center justify-center leading-tight font-semibold text-ink-muted transition-colors duration-200 ease-out peer-checked:text-tin-50 ${
                size === 'lg' ? 'flex-col gap-1 text-[16px] [&:lang(bn)]:text-[17px]' : 'gap-1.5 text-[15px] [&:lang(bn)]:text-[16px]'
              }`}
            >
              {o.icon ? <o.icon aria-hidden className={size === 'lg' ? 'size-6' : 'size-[18px]'} strokeWidth={2.2} /> : null}
              {o.label}
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  )
}

export const legendClass = 'mb-2 text-[15px] leading-snug font-semibold text-ink [&:lang(bn)]:text-[16px]'
