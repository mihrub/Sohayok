import type { CSSProperties } from 'react'

export type OrnamentTone = 'green' | 'tin'

type MarkProps = { className?: string; style?: CSSProperties }

/**
 * The Shohayok mark: a head held by two open arcs, a person looked after.
 * Drawn in currentColor so it takes the colour of whatever it sits in.
 */
export function BrandMark({ className = '', style }: MarkProps) {
  return (
    <svg viewBox="0 0 32 32" aria-hidden focusable="false" className={className} style={style} fill="none">
      <circle cx="16" cy="8.2" r="3.4" fill="currentColor" />
      <path d="M4.5 16.5c3.4 4.2 7.2 6.1 11.5 6.1s8.1-1.9 11.5-6.1" stroke="currentColor" strokeWidth="2.7" strokeLinecap="round" />
      <path d="M8.6 25.4c2.4 1.7 4.9 2.5 7.4 2.5s5-.8 7.4-2.5" stroke="currentColor" strokeWidth="2.7" strokeLinecap="round" />
    </svg>
  )
}

type RosetteProps = {
  tone?: OrnamentTone
  /** Kept for older call sites; the seal does not rotate. */
  rotate?: 0 | 90 | 180 | 270
  className?: string
  style?: CSSProperties
}

/**
 * A small lime seal carrying the mark, used where a screen stamps something as
 * done or official (a signed contract, a confirmed task).
 */
export function Rosette({ tone = 'green', className = '', style }: RosetteProps) {
  const ring = tone === 'green' ? 'var(--color-teal-deep)' : 'var(--color-teal)'
  return (
    <svg viewBox="0 0 40 40" aria-hidden focusable="false" className={className} style={style} fill="none">
      <circle cx="20" cy="20" r="18.5" fill="var(--color-lime)" stroke={ring} strokeOpacity="0.35" />
      <g transform="translate(8 8) scale(0.75)" color="var(--color-teal-deep)">
        <circle cx="16" cy="8.2" r="3.4" fill="currentColor" />
        <path d="M4.5 16.5c3.4 4.2 7.2 6.1 11.5 6.1s8.1-1.9 11.5-6.1" stroke="currentColor" strokeWidth="2.9" strokeLinecap="round" />
        <path d="M8.6 25.4c2.4 1.7 4.9 2.5 7.4 2.5s5-.8 7.4-2.5" stroke="currentColor" strokeWidth="2.9" strokeLinecap="round" />
      </g>
    </svg>
  )
}

type RuleProps = { tone?: OrnamentTone; className?: string }

/** A hairline divider in the ground's own ink. */
export function PaintedRule({ tone = 'green', className = '' }: RuleProps) {
  const line = tone === 'green' ? 'bg-paper/30' : 'bg-ink/20'
  return <div aria-hidden className={`h-px w-full ${line} ${className}`.trim()} />
}

type OrnamentProps = { kind?: 'rosette' | 'rule' } & RosetteProps

/** Convenience switch over the seal and the rule. */
export function Ornament({ kind = 'rosette', ...rest }: OrnamentProps) {
  return kind === 'rule' ? <PaintedRule tone={rest.tone} className={rest.className} /> : <Rosette {...rest} />
}
