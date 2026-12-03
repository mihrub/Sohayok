'use client'

import type { CSSProperties } from 'react'
import { Baby, BriefcaseMedical, Check, CookingPot, HeartHandshake, LockKeyhole, SprayCan, type LucideIcon } from 'lucide-react'
import { useLang } from '@/i18n/LanguageProvider'
import type { Lesson, Tier } from '@/data'

export type RungState = 'done' | 'reached' | 'locked'

const MEDAL: Record<RungState, string> = {
  done: 'border-ok-900 bg-ok-700 text-tin-50 shadow-[0_2px_0_var(--color-ok-900)]',
  reached: 'border-ink bg-marigold text-ink shadow-[0_2px_0_var(--color-marigold-700)]',
  locked: 'border-dashed border-ink-muted/60 bg-tin-200 text-ink-muted',
}

/**
 * A tier as a painted disc: done is a green tick, the tier she holds is
 * marigold with its number, the next one is a dashed tin disc with a lock.
 * `pop` lets the disc settle in once (the step-up moment).
 */
export function TierMedal({ tier, state, pop, delay = 0, className = '' }: { tier: Tier; state: RungState; pop?: boolean; delay?: number; className?: string }) {
  const { fmt } = useLang()
  return (
    <span
      aria-hidden
      {...(pop ? { 'data-reveal': true } : {})}
      style={pop ? ({ '--reveal-delay': `${delay}ms` } as CSSProperties) : undefined}
      className={`tabular relative inline-flex size-11 shrink-0 items-center justify-center rounded-full border-2 text-[20px] leading-none font-bold ${MEDAL[state]} ${pop ? 'badge-pop' : ''} ${className}`.trim()}
    >
      {state === 'done' ? <Check className="size-6" strokeWidth={3} /> : state === 'locked' ? <LockKeyhole className="size-5" strokeWidth={2.3} /> : fmt.num(tier)}
    </span>
  )
}

export const LESSON_ICONS: Record<Lesson['id'], LucideIcon> = {
  hygiene: SprayCan,
  cooking: CookingPot,
  childcare: Baby,
  'elder-care': HeartHandshake,
  'first-aid': BriefcaseMedical,
}

/** The course that opens Tier 3 for Rehana (the score data's next step names it). */
export const TIER3_LESSON: Lesson['id'] = 'elder-care'
