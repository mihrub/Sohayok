'use client'

import type { ReactNode, Ref } from 'react'
import { Check, Star, type LucideIcon } from 'lucide-react'
import { TrustPlate } from '@/components/brand/TrustPlate'
import { RangeMeter } from '@/components/features/landing/Calculator'
import { RollingNumber, clock, digits, fill } from '@/components/features/landing/parts'
import { Badge } from '@/components/ui/Badge'
import { TIERS } from '@/data'
import type { HouseholdEstimate, Tier, Worker } from '@/data'
import { useLang } from '@/i18n/LanguageProvider'
import type { Lang, Localized } from '@/i18n/types'

export { bodyText, smallText } from '@/components/features/verify/parts'

/** Career tier names (Verified Starter, Trusted Pro, Certified Specialist). */
const TIER_NAMES = Object.fromEntries(TIERS.map((t) => [t.tier, t.name])) as Record<Tier, Localized>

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

/** An instant as Dhaka's date and time (UTC+6, no daylight saving), e.g. "15 Dec 2026 · 9:30 PM". */
export function momentLabel(iso: string, lang: Lang): string {
  const local = new Date(Date.parse(iso) + 6 * 3_600_000).toISOString()
  return `${dateLabel(local.slice(0, 10), lang)} · ${clock(local.slice(11, 16), lang)}`
}

/** The 5-digit worker ID for the TrustPlate. */
export function plateParts(w: Worker, pick: (l: Localized) => string) {
  return { plateId: pick(w.plateId) }
}

export function WorkerPlate({ worker, size = 'sm', className }: { worker: Worker; size?: 'sm' | 'lg'; className?: string }) {
  const { pick } = useLang()
  return <TrustPlate plateId={pick(worker.plateId)} score={worker.trustScore} size={size} className={className} />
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
      {worker.badge ? <Badge tone={worker.badge}>{fill(t.verify.badgeName, { badge: t.verify.badges[worker.badge] })}</Badge> : null}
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
        <h1 ref={headingRef} tabIndex={-1} className="min-w-0 text-[1.5rem] leading-snug font-bold outline-none lg:text-[2.4rem] lg:leading-[1.1] lg:tracking-[-0.03em] [&:lang(bn)]:text-[1.6rem] lg:[&:lang(bn)]:text-[2.3rem] lg:[&:lang(bn)]:tracking-normal">
          {title}
        </h1>
        {aside}
      </div>
      {lede ? <p className="max-w-[60ch] text-[16px] leading-relaxed text-ink-muted lg:mt-2 lg:text-[18px] [&:lang(bn)]:text-[17px] lg:[&:lang(bn)]:text-[19px]">{lede}</p> : null}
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
export const screenRoot = 'app-screen flex min-h-[calc(100dvh-148px)] flex-col lg:min-h-0'

/**
 * A column group inside a screen. On a phone it vanishes (display: contents)
 * and its children stay in reading order; from lg, `main` is the wide left
 * column and `side` the narrower right one. `sticky` keeps a short side
 * column in view while the main one scrolls.
 */
export function Col({ side = false, sticky = false, children }: { side?: boolean; sticky?: boolean; children: ReactNode }) {
  return (
    <div className="app-col" data-col={side ? 2 : 1} data-sticky={sticky || undefined}>
      {children}
    </div>
  )
}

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
      className={`sticky bottom-[calc(57px+env(safe-area-inset-bottom))] z-20 -mx-4 mt-auto border-t border-tin-300 bg-tin py-3 pr-4 pl-[7.5rem] before:pointer-events-none before:absolute before:inset-x-0 before:-top-[13px] before:h-3 before:bg-[linear-gradient(to_top,var(--color-tin),transparent)] md:-mx-8 md:px-8 lg:bottom-0 lg:mx-0 lg:flex lg:flex-wrap lg:justify-end lg:gap-3 lg:px-0 lg:py-4 lg:[&>*]:w-auto! lg:[&>*]:min-w-[16rem] ${className}`.trim()}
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

/**
 * A row of radios drawn as one segmented control; the green pill slides to the
 * choice and a tick marks it. Colours follow React state, not `:checked` CSS,
 * so the old choice always lets go of its colour the moment a new one is made.
 */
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
        {options.map((o) => {
          const on = value === o.value
          return (
            <label key={o.value} className={`relative flex items-center justify-center px-1 text-center ${size === 'lg' ? 'min-h-[68px]' : 'min-h-11'}`}>
              <input
                type="radio"
                name={name}
                value={o.value}
                checked={on}
                onChange={() => onChange(o.value)}
                className="absolute inset-0 z-10 m-0 cursor-pointer appearance-none rounded-[9px] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ink"
              />
              <span
                className={`relative flex items-center justify-center leading-tight font-semibold transition-colors duration-200 ease-out ${on ? 'text-tin-50' : 'text-ink-muted'} ${
                  size === 'lg' ? 'flex-col gap-1 text-[16px] [&:lang(bn)]:text-[17px]' : 'gap-1 text-[15px] [&:lang(bn)]:text-[16px]'
                }`}
              >
                {o.icon ? <o.icon aria-hidden className={size === 'lg' ? 'size-6' : 'size-[18px]'} strokeWidth={2.2} /> : null}
                <span className="inline-flex items-center gap-1">
                  {on ? <Check aria-hidden data-tick className="size-4 shrink-0 text-marigold" strokeWidth={3} /> : null}
                  {o.label}
                </span>
              </span>
            </label>
          )
        })}
      </div>
    </fieldset>
  )
}

export const legendClass = 'mb-2 text-[15px] leading-snug font-semibold text-ink [&:lang(bn)]:text-[16px]'
