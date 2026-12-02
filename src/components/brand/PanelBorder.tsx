import type { ElementType, ReactNode } from 'react'
import { Rosette } from './Ornament'

type PanelBorderProps = {
  tone?: 'green' | 'tin'
  as?: ElementType
  className?: string
  children?: ReactNode
}

const grounds = {
  // Painted tin: a faint lift at the top, the way enamel catches light
  green:
    'surface-dark bg-green-900 bg-[radial-gradient(130%_90%_at_50%_0%,var(--color-green-800),var(--color-green-900)_70%)]',
  tin: 'bg-tin-50 text-ink',
}

const rules = {
  green: { outer: 'border-marigold', inner: 'border-pink' },
  tin: { outer: 'border-green-700', inner: 'border-pink' },
}

const CORNERS = [
  { pos: 'top-0 left-0', rotate: 0 },
  { pos: 'top-0 right-0', rotate: 90 },
  { pos: 'bottom-0 right-0', rotate: 180 },
  { pos: 'bottom-0 left-0', rotate: 270 },
] as const

/**
 * A rickshaw back-panel frame: a double painted rule (marigold over pink on
 * green, green over pink on tin) with floral rosettes at the four corners.
 * Use at most once per app screen, usually on the hero card.
 */
export function PanelBorder({ tone = 'green', as: Tag = 'div', className = '', children }: PanelBorderProps) {
  const r = rules[tone]
  return (
    <Tag className={`relative isolate rounded-[6px] shadow-card ${grounds[tone]} ${className}`.trim()}>
      {/* Rule geometry: the inner rule runs through each rosette's centre, so the leaves grow along it */}
      <span
        aria-hidden
        className={`pointer-events-none absolute inset-[10px] rounded-[3px] border-[3px] sm:inset-[13px] sm:border-4 ${r.outer}`}
      />
      <span
        aria-hidden
        className={`pointer-events-none absolute inset-[19px] rounded-[2px] border-[1.5px] sm:inset-[25px] sm:border-2 ${r.inner}`}
      />
      {CORNERS.map((c) => (
        <Rosette
          key={c.rotate}
          tone={tone}
          rotate={c.rotate}
          className={`pointer-events-none absolute size-10 sm:size-[52px] ${c.pos}`}
        />
      ))}
      <div className="relative px-[34px] py-9 sm:p-12">{children}</div>
    </Tag>
  )
}
