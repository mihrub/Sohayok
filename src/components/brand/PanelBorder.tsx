import type { ElementType, ReactNode } from 'react'

type PanelBorderProps = {
  tone?: 'green' | 'tin'
  as?: ElementType
  className?: string
  children?: ReactNode
}

const grounds = {
  // Teal with a soft pool of lighter teal behind the content, like the glow behind the hero device
  green:
    'surface-dark bg-teal bg-[radial-gradient(90%_70%_at_70%_20%,color-mix(in_srgb,var(--color-teal-raised)_70%,transparent),transparent_70%)]',
  tin: 'bg-paper-white text-ink border border-rule',
}

/**
 * A feature panel: the hero card of an app screen. Rounded, quiet, no rules or
 * ornaments; the content carries it. Use at most once per screen.
 */
export function PanelBorder({ tone = 'green', as: Tag = 'div', className = '', children }: PanelBorderProps) {
  return (
    <Tag className={`relative isolate overflow-hidden rounded-[22px] shadow-card ${grounds[tone]} ${className}`.trim()}>
      <div className="relative px-6 py-8 sm:p-10">{children}</div>
    </Tag>
  )
}
