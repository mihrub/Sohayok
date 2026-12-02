import type { ElementType, HTMLAttributes, ReactNode } from 'react'

type CardProps = {
  as?: ElementType
  /** Inner padding. `none` lets the content run to the edges (lists, media). */
  pad?: 'none' | 'md' | 'lg'
  className?: string
  children?: ReactNode
} & Omit<HTMLAttributes<HTMLElement>, 'className' | 'children'>

const pads = { none: '', md: 'p-4 sm:p-5', lg: 'p-5 sm:p-7' }

export function Card({ as: Tag = 'div', pad = 'md', className = '', children, ...rest }: CardProps) {
  return (
    <Tag
      className={`rounded-2xl border border-tin-300 bg-tin-50 text-ink shadow-card ${pads[pad]} ${className}`.trim()}
      {...rest}
    >
      {children}
    </Tag>
  )
}
