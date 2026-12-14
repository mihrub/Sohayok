'use client'

import type { CSSProperties, ReactNode, Ref } from 'react'
import { CircleAlert, CircleCheck, CircleDashed, ScanLine, UsersRound, type LucideIcon } from 'lucide-react'
import { useLang } from '@/i18n/LanguageProvider'

/** Body copy on the worker screens: one size up in Bangla, whose letters run small. */
export const bodyText = 'text-[16px] leading-relaxed [&:lang(bn)]:text-[17px]'
export const smallText = 'text-[14px] leading-snug [&:lang(bn)]:text-[15px]'

type IntroProps = {
  icon: LucideIcon
  title: string
  body: string
  headingRef?: Ref<HTMLHeadingElement>
}

/** Each step opens with a big painted icon, its name as the page heading, and one plain instruction. */
export function StepIntro({ icon: Icon, title, body, headingRef }: IntroProps) {
  return (
    <div className="flex items-start gap-3.5">
      <span
        aria-hidden
        className="inline-flex size-12 shrink-0 items-center justify-center rounded-2xl bg-green-700 text-marigold shadow-[0_2px_0_color-mix(in_srgb,var(--color-ink)_25%,transparent)]"
      >
        <Icon className="size-6" strokeWidth={2.1} />
      </span>
      <div className="grid min-w-0 gap-1">
        <h1 ref={headingRef} tabIndex={-1} className="text-[1.5rem] leading-snug font-bold outline-none [&:lang(bn)]:text-[1.6rem]">
          {title}
        </h1>
        <p className={`${bodyText} text-ink-muted`}>{body}</p>
      </div>
    </div>
  )
}

/** A determinate bar that fills over the simulated wait, so "checking" has a visible end. */
export function WaitBar({ ms, tone = 'sky' }: { ms: number; tone?: 'sky' | 'green' }) {
  return (
    <div className="h-2 overflow-hidden rounded-full bg-tin-200 shadow-[inset_0_1px_1px_color-mix(in_srgb,var(--color-ink)_8%,transparent)]">
      <div
        data-reveal
        className={`wait-fill h-full rounded-full ${tone === 'sky' ? 'bg-sky-700' : 'bg-green-700'}`}
        style={{ '--wait': `${ms}ms` } as CSSProperties}
      />
    </div>
  )
}

export type CheckState = 'waiting' | 'running' | 'done'

type ResultProps = {
  state: CheckState
  title: string
  /** Shown instead of the title while the check runs, e.g. "যাচাই চলছে…". */
  running?: string
  /** Simulated wait for the running bar. */
  ms?: number
  chip?: string
  why?: ReactNode
  /** Done, but a person has to look at it: an amber alert instead of the green tick. */
  flagged?: boolean
  /** Extra line under the why, such as the human-in-the-loop note. */
  children?: ReactNode
}

/**
 * One check, in one of three states: waiting (dashed ring), running (scan icon
 * and a filling bar), done (green tick, a result chip and the reason why). A
 * flagged result is done too, but marked amber: a person decides.
 */
export function ResultRow({ state, title, running, ms = 1000, chip, why, flagged = false, children }: ResultProps) {
  const { t } = useLang()
  const icon =
    state === 'done' && flagged ? (
      <span className="inline-flex size-9 items-center justify-center rounded-full bg-marigold text-ink">
        <CircleAlert className="size-5" strokeWidth={2.4} />
      </span>
    ) : state === 'done' ? (
      <span className="inline-flex size-9 items-center justify-center rounded-full bg-ok text-tin-50">
        <CircleCheck className="size-5" strokeWidth={2.4} />
      </span>
    ) : state === 'running' ? (
      <span className="inline-flex size-9 items-center justify-center rounded-full bg-sky/15 text-sky-700">
        <ScanLine className="size-5" strokeWidth={2.4} />
      </span>
    ) : (
      <span className="inline-flex size-9 items-center justify-center rounded-full text-ink-muted/70">
        <CircleDashed className="size-6" />
      </span>
    )

  return (
    <div className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-3 gap-y-1.5" data-state={state}>
      <span aria-hidden className="pt-0.5">
        {icon}
      </span>
      <div className="grid min-w-0 gap-1.5">
        <div className="flex min-h-10 flex-wrap items-center justify-between gap-x-3 gap-y-1">
          <p
            className={`text-[16.5px] leading-snug font-bold [&:lang(bn)]:text-[17.5px] ${state === 'waiting' ? 'text-ink-muted' : 'text-ink'}`}
          >
            {state === 'running' && running ? running : title}
          </p>
          {state === 'done' && chip ? flagged ? <FlagChip>{chip}</FlagChip> : <ResultChip>{chip}</ResultChip> : null}
          {state === 'waiting' ? <span className={`${smallText} font-semibold text-ink-muted`}>{t.verify.checks.waiting}</span> : null}
        </div>
        {state === 'running' ? <WaitBar ms={ms} /> : null}
        {state === 'done' && why ? (
          <p className={`${smallText} text-ink`}>
            <span className="font-bold">{t.verify.whyLabel}</span> {why}
          </p>
        ) : null}
        {children}
      </div>
    </div>
  )
}

export function ResultChip({ children }: { children: ReactNode }) {
  return (
    <span className="tabular inline-flex min-h-8 items-center gap-1.5 rounded-full border border-ok/35 bg-ok/10 px-3 text-[14px] leading-tight font-bold whitespace-nowrap text-ok-700 [&:lang(bn)]:text-[15px]">
      {children}
    </span>
  )
}

/** A result a person still has to look at. */
export function FlagChip({ children }: { children: ReactNode }) {
  return (
    <span className="tabular inline-flex min-h-8 items-center gap-1.5 rounded-full border border-marigold-600 bg-marigold/25 px-3 text-[14px] leading-tight font-bold whitespace-nowrap text-ink [&:lang(bn)]:text-[15px]">
      {children}
    </span>
  )
}

/** The "AI flags, a person decides" note shown with any check that could be doubtful. */
export function HumanNote() {
  const { t } = useLang()
  const h = t.verify.checks.human
  return (
    <aside className="flex items-start gap-3 rounded-2xl border border-sky/45 bg-sky/10 p-4">
      <span aria-hidden className="inline-flex size-10 shrink-0 items-center justify-center rounded-full bg-sky-700 text-tin-50">
        <UsersRound className="size-5" />
      </span>
      <div className="grid gap-0.5">
        <p className="text-[16px] leading-snug font-bold text-sky-700 [&:lang(bn)]:text-[17px]">{h.title}</p>
        <p className={`${smallText} text-ink`}>{h.body}</p>
      </div>
    </aside>
  )
}

/** A white card holding a step's working area (a capture frame, a list of fields). */
export function Panel({ children, className = '' }: { children: ReactNode; className?: string }) {
  return (
    <div className={`rounded-2xl border border-tin-300 bg-tin-50 p-4 shadow-card ${className}`.trim()}>{children}</div>
  )
}
