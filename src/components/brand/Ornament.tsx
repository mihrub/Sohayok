import type { CSSProperties } from 'react'

export type OrnamentTone = 'green' | 'tin'

/*
 * Hand-painted rickshaw-panel ornaments, drawn as tiny inline SVG.
 * Colours come from CSS variables so one drawing serves both grounds:
 *   on green: pink petals, marigold heart, sky leaves, tin highlights
 *   on tin:   pink petals, marigold heart, green leaves, sky dots
 */
const toneVars: Record<OrnamentTone, CSSProperties> = {
  green: {
    '--orn-leaf': 'var(--color-sky)',
    '--orn-dot': 'var(--color-tin)',
    '--orn-heart-eye': 'var(--color-green-900)',
  } as CSSProperties,
  tin: {
    '--orn-leaf': 'var(--color-green-700)',
    '--orn-dot': 'var(--color-sky)',
    '--orn-heart-eye': 'var(--color-ink)',
  } as CSSProperties,
}

const PETALS = [0, 60, 120, 180, 240, 300]
const DOTS = [30, 90, 150, 210, 270, 330]
// One petal pointing up from the centre (20,20); rounded at the tip like a brush stroke.
const PETAL = 'M20 19.5C15.6 15.8 15.9 9.6 20 7.6c4.1 2 4.4 8.2 0 11.9Z'
// One leaf running along +x from the centre, so it follows the panel rule.
const LEAF = 'M21 20c4.6-5.2 11.6-5.4 18-.2c-6.4 5.2-13.4 5-18 .2Z'

type RosetteProps = {
  tone?: OrnamentTone
  /** Leaves follow the panel rules; rotate per corner (0 = top-left). */
  rotate?: 0 | 90 | 180 | 270
  className?: string
  style?: CSSProperties
}

/** Floral corner rosette: six petals, two leaves along the rules, a marigold heart. */
export function Rosette({ tone = 'green', rotate = 0, className = '', style }: RosetteProps) {
  return (
    <svg
      viewBox="0 0 40 40"
      aria-hidden
      focusable="false"
      className={className}
      style={{ ...toneVars[tone], ...style }}
    >
      <g transform={rotate ? `rotate(${rotate} 20 20)` : undefined}>
        <path d={LEAF} fill="var(--orn-leaf)" />
        <path d={LEAF} fill="var(--orn-leaf)" transform="rotate(90 20 20)" />
        {PETALS.map((a) => (
          <path key={a} d={PETAL} fill="var(--color-pink)" transform={`rotate(${a} 20 20)`} />
        ))}
        {PETALS.map((a) => (
          <path
            key={`h${a}`}
            d="M20 16.6v-5.4"
            stroke="var(--color-tin)"
            strokeOpacity={0.75}
            strokeWidth={1.1}
            strokeLinecap="round"
            transform={`rotate(${a} 20 20)`}
          />
        ))}
        {DOTS.map((a) => (
          <circle key={`d${a}`} cx="20" cy="8.4" r="1.25" fill="var(--orn-dot)" transform={`rotate(${a} 20 20)`} />
        ))}
        <circle cx="20" cy="20" r="4.6" fill="var(--color-marigold)" />
        <circle cx="20" cy="20" r="1.7" fill="var(--orn-heart-eye)" />
      </g>
    </svg>
  )
}

type RuleProps = { tone?: OrnamentTone; className?: string }

/** Double painted rule with a rosette at its centre: a section divider. */
export function PaintedRule({ tone = 'green', className = '' }: RuleProps) {
  const outer = tone === 'green' ? 'border-marigold' : 'border-green-700'
  const line = `h-[6px] flex-1 border-t-[2.5px] border-b-[1.5px] ${outer} border-b-pink`
  return (
    <div aria-hidden className={`flex items-center gap-1.5 ${className}`.trim()}>
      <span className={line} />
      <Rosette tone={tone} className="size-6 shrink-0" />
      <span className={line} />
    </div>
  )
}

type OrnamentProps = { kind?: 'rosette' | 'rule' } & RosetteProps

/** Convenience switch over the two ornaments. */
export function Ornament({ kind = 'rosette', ...rest }: OrnamentProps) {
  return kind === 'rule' ? <PaintedRule tone={rest.tone} className={rest.className} /> : <Rosette {...rest} />
}
