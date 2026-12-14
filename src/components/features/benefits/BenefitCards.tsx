'use client'

import type { ReactNode } from 'react'
import {
  ArrowRight, Banknote, BriefcaseMedical, Check, CircleCheck, Droplets, FileSignature, GraduationCap, HandCoins, HeartPulse, KeyRound, Mic, Scale, ShieldCheck,
  Siren, TrendingUp, UserRound, type LucideIcon,
} from 'lucide-react'
import { bodyText, smallText } from '@/components/features/booking/parts'
import { Tag, fill } from '@/components/features/landing/parts'
import { Button } from '@/components/ui/Button'
import type { Benefit, TierInfo } from '@/data'
import { useLang } from '@/i18n/LanguageProvider'
import { StatusChip } from './parts'

export const BENEFIT_ICONS: Record<Benefit['id'], LucideIcon> = {
  insurance: HeartPulse,
  education: GraduationCap,
  loans: HandCoins,
  hygiene: Droplets,
  medicine: BriefcaseMedical,
  career: TrendingUp,
  protections: ShieldCheck,
}

/** The six protections, in the data's order. */
const PROTECTION_ICONS: LucideIcon[] = [Banknote, FileSignature, Siren, Scale, UserRound, Mic]

const cardBase = 'grid gap-3 rounded-2xl shadow-card'

/** How to get it, and, when she already meets it, the proof from her own record. */
function Unlock({ rule, met, onDark = false }: { rule: string; met?: string; onDark?: boolean }) {
  const { t } = useLang()
  return (
    <div className={`grid gap-1 rounded-xl px-3 py-2.5 ${onDark ? 'bg-tin/8' : 'bg-tin'}`}>
      <p className={`${smallText} flex items-start gap-2 ${onDark ? 'text-tin/90' : 'text-ink'}`}>
        <KeyRound aria-hidden className={`mt-0.5 size-4 shrink-0 ${onDark ? 'text-marigold' : 'text-ink-muted'}`} />
        <span>
          <span className="font-bold">{t.benefits.unlock}:</span> {rule}
        </span>
      </p>
      {met ? (
        <p className={`${smallText} tabular flex items-center gap-2 font-semibold ${onDark ? 'text-marigold' : 'text-ok-700'}`}>
          <CircleCheck aria-hidden className="size-4 shrink-0" strokeWidth={2.4} />
          {met}
        </p>
      ) : null}
    </div>
  )
}

function Points({ points, onDark = false, dense = false }: { points: string[]; onDark?: boolean; dense?: boolean }) {
  return (
    <ul className={`grid ${dense ? 'gap-1' : 'gap-1.5'}`}>
      {points.map((p) => (
        <li key={p} className={`${smallText} flex items-start gap-2 ${onDark ? 'text-tin/95' : 'text-ink'}`}>
          <Check aria-hidden className={`mt-0.5 size-4 shrink-0 ${onDark ? 'text-marigold' : 'text-ok'}`} strokeWidth={3} />
          {p}
        </li>
      ))}
    </ul>
  )
}

function Head({ benefit, onDark = false, size = 'md' }: { benefit: Benefit; onDark?: boolean; size?: 'lg' | 'md' | 'sm' }) {
  const { pick } = useLang()
  const Icon = BENEFIT_ICONS[benefit.id]
  const disc = onDark ? 'bg-marigold text-ink' : benefit.status === 'coming-next' ? 'bg-tin-200 text-ink-muted' : 'bg-green-700 text-marigold'
  const box = size === 'lg' ? 'size-14 rounded-2xl' : size === 'md' ? 'size-12 rounded-2xl' : 'size-11 rounded-xl'
  const title = size === 'lg' ? 'text-[1.3rem] [&:lang(bn)]:text-[1.4rem]' : size === 'sm' ? 'text-[16px] [&:lang(bn)]:text-[17px]' : 'text-[17px] [&:lang(bn)]:text-[18px]'
  if (size === 'sm') {
    return (
      <div className="grid gap-2">
        <div className="flex items-start justify-between gap-2">
          <span aria-hidden className={`inline-flex shrink-0 items-center justify-center ${box} ${disc}`}>
            <Icon className="size-6" strokeWidth={2.1} />
          </span>
          <StatusChip status={benefit.status} />
        </div>
        <h3 className={`${title} leading-snug font-bold`}>{pick(benefit.title)}</h3>
      </div>
    )
  }
  return (
    <div className="flex items-start gap-3">
      <span aria-hidden className={`inline-flex shrink-0 items-center justify-center ${box} ${disc}`}>
        <Icon className={size === 'lg' ? 'size-7' : 'size-6'} strokeWidth={2.1} />
      </span>
      <div className="grid min-w-0 flex-1 gap-1">
        <h3 className={`${title} leading-snug font-bold ${onDark ? 'text-tin-50' : 'text-ink'}`}>{pick(benefit.title)}</h3>
        <span>
          <StatusChip status={benefit.status} onDark={onDark} />
        </span>
      </div>
    </div>
  )
}

/** An active benefit, given the most room: painted green, its points and the proof she has it. */
export function FeatureCard({ benefit, met }: { benefit: Benefit; met?: string }) {
  const { pick } = useLang()
  return (
    <article
      data-testid="benefit-card"
      className={`${cardBase} surface-dark bg-green-900 bg-[radial-gradient(120%_80%_at_50%_0%,var(--color-green-800),var(--color-green-900)_70%)] p-4`}
    >
      <Head benefit={benefit} onDark size="lg" />
      <p className={`${bodyText} text-tin-50`}>{pick(benefit.summary)}</p>
      <Points points={benefit.points.map(pick)} onDark />
      {benefit.unlockRule ? <Unlock rule={pick(benefit.unlockRule)} met={met} onDark /> : null}
    </article>
  )
}

/** The 2–3× earning path: tier pay targets as ranges on one scale, labelled as targets. */
export function CareerCard({ benefit, tiers, current }: { benefit: Benefit; tiers: TierInfo[]; current: number }) {
  const { t, pick, fmt } = useLang()
  const b = t.benefits
  const max = Math.max(...tiers.map((x) => x.projectedPay.high))
  return (
    <article data-testid="benefit-card" className={`${cardBase} border-2 border-marigold-600 bg-tin-50 p-4`}>
      <Head benefit={benefit} size="lg" />
      <p className={`${bodyText} text-ink`}>{pick(benefit.summary)}</p>

      <div className="grid gap-2.5 rounded-xl border border-tin-300 bg-tin p-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className={`${smallText} font-bold text-ink`}>{b.pay}</p>
          <Tag className="border-marigold-700/50! bg-marigold/25! text-ink!">{t.score.ladder.target}</Tag>
        </div>
        <ul className="grid gap-2.5">
          {tiers.map((x) => {
            const mine = x.tier === current
            return (
              <li key={x.tier} className="grid gap-1">
                <p className={`${smallText} flex flex-wrap items-center gap-x-1.5 font-semibold ${mine ? 'text-ink' : 'text-ink-muted'}`}>
                  {fill(t.score.ladder.tier, { n: fmt.num(x.tier) })} · {pick(x.name)}
                  {mine ? <span className="rounded-full bg-ink px-1.5 py-px text-[12px] leading-snug font-bold text-marigold [&:lang(bn)]:text-[13px]">{b.you}</span> : null}
                </p>
                <p className={`${smallText} tabular font-bold ${mine ? 'text-green-700' : 'text-ink'}`}>
                  {fmt.taka(x.projectedPay.low)}–{fmt.taka(x.projectedPay.high)} <span className="font-normal text-ink-muted">{t.score.ladder.perMonth}</span>
                </p>
                <div aria-hidden className="relative h-2.5 rounded-full bg-tin-200">
                  <span
                    className={`absolute inset-y-0 rounded-full ${mine ? 'bg-marigold shadow-[inset_0_0_0_1.5px_var(--color-marigold-700)]' : x.tier < current ? 'bg-green-700' : 'bg-green-700/35'}`}
                    style={{ left: `${(x.projectedPay.low / max) * 100}%`, width: `${((x.projectedPay.high - x.projectedPay.low) / max) * 100}%` }}
                  />
                </div>
              </li>
            )
          })}
        </ul>
        <p className="flex">
          <Tag>{t.landing.assumption}</Tag>
        </p>
      </div>

      <p className={`${smallText} text-ink-muted`}>{b.careerNote}</p>
      {benefit.unlockRule ? <Unlock rule={pick(benefit.unlockRule)} /> : null}
      <Button href="/partner/score" variant="secondary" className="w-full">
        {b.seeScore}
        <ArrowRight aria-hidden />
      </Button>
    </article>
  )
}

/** Protections every worker has from day one, as a two-column checklist with an icon each. */
export function ProtectionsCard({ benefit }: { benefit: Benefit }) {
  const { pick } = useLang()
  return (
    <article data-testid="benefit-card" className={`${cardBase} border border-tin-300 bg-tin-50 p-4`}>
      <Head benefit={benefit} />
      <p className={`${smallText} text-ink-muted`}>{pick(benefit.summary)}</p>
      <ul className="grid grid-cols-2 gap-2">
        {benefit.points.map((p, i) => {
          const Icon = PROTECTION_ICONS[i] ?? ShieldCheck
          return (
            <li key={p.en} className="flex min-h-14 items-center gap-2 rounded-xl border border-tin-200 bg-tin px-2.5 py-2">
              <Icon aria-hidden className="size-5 shrink-0 text-green-700" strokeWidth={2.2} />
              <span className="text-[14px] leading-snug font-semibold [&:lang(bn)]:text-[15px]">{pick(p)}</span>
            </li>
          )
        })}
      </ul>
    </article>
  )
}

type StandardProps = {
  benefit: Benefit
  met?: string
  /** The card's action: a claim button, or a link to where it lives. */
  action?: ReactNode
  compact?: boolean
}

/** An eligible benefit: standard size, its points, how to get it, and one action. Coming-next ones render quieter. */
export function StandardCard({ benefit, met, action, compact = false }: StandardProps) {
  const { pick } = useLang()
  const quiet = benefit.status === 'coming-next'
  return (
    <article
      data-testid="benefit-card"
      className={`${compact ? 'flex flex-col gap-2.5 rounded-2xl p-3.5 shadow-card' : `${cardBase} p-4`} ${quiet ? 'border border-dashed border-ink/25 bg-tin-200/50 shadow-none' : 'border border-tin-300 bg-tin-50'}`}
    >
      <Head benefit={benefit} size={compact ? 'sm' : 'md'} />
      <p className={`${compact ? smallText : bodyText} ${quiet ? 'text-ink-muted' : 'text-ink'}`}>{pick(benefit.summary)}</p>
      <Points points={benefit.points.map(pick)} dense={compact} />
      {benefit.unlockRule ? <Unlock rule={pick(benefit.unlockRule)} met={met} /> : null}
      {action ? <div className={compact ? 'mt-auto pt-1' : ''}>{action}</div> : null}
    </article>
  )
}

/** A claim button that turns into its "request sent (demo)" status. */
type ClaimProps = { label: string; sent: boolean; busy?: boolean; error?: string | null; onClaim: () => void }

export function ClaimButton({ label, sent, busy = false, error = null, onClaim }: ClaimProps) {
  const { t } = useLang()
  return (
    <div className="grid gap-2">
      <div role="status" className="empty:hidden">
        {sent ? (
          <p className={`${smallText} flex min-h-11 items-center gap-2 rounded-[10px] border border-ok/30 bg-ok/10 px-3 font-semibold text-ok-700`}>
            <CircleCheck aria-hidden className="size-[18px] shrink-0" />
            {t.benefits.applied}
          </p>
        ) : null}
      </div>
      {error ? (
        <p role="alert" className={`${smallText} font-semibold text-alert-700`}>
          {error}
        </p>
      ) : null}
      {sent ? null : (
        <Button variant="secondary" className="w-full whitespace-normal" disabled={busy} onClick={onClaim}>
          {label}
        </Button>
      )}
    </div>
  )
}
