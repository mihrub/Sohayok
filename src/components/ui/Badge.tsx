import type { ReactNode } from 'react'

export type BadgeTone = 'ok' | 'gold' | 'silver' | 'bronze' | 'info' | 'alert' | 'warn' | 'neutral'

const tones: Record<BadgeTone, string> = {
  ok: 'border-ok/30 bg-ok/10 text-ok-700',
  info: 'border-sky/40 bg-sky/12 text-sky-700',
  alert: 'border-alert/30 bg-alert/10 text-alert-700',
  // Needs a look (amber tint; ink text keeps AA) and a quiet closed state
  warn: 'border-marigold-600/60 bg-marigold/18 text-ink',
  neutral: 'border-ink/15 bg-tin-200 text-ink-muted',
  // Skill levels read as enamel medals: solid metal paint, ink lettering
  gold: 'border-marigold-600 bg-marigold text-ink',
  silver: 'border-ink/20 bg-silver text-ink',
  bronze: 'border-ink/25 bg-bronze text-ink',
}

type BadgeProps = {
  tone: BadgeTone
  icon?: ReactNode
  className?: string
  children: ReactNode
}

export function Badge({ tone, icon, className = '', children }: BadgeProps) {
  return (
    <span
      className={`inline-flex min-h-7 items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[13px] font-semibold leading-[1.35] whitespace-nowrap [&_svg]:size-3.5 [&_svg]:shrink-0 ${tones[tone]} ${className}`.trim()}
    >
      {icon ? <span aria-hidden className="inline-flex">{icon}</span> : null}
      {children}
    </span>
  )
}
