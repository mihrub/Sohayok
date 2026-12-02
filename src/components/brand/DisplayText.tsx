'use client'

import type { ElementType, HTMLAttributes, ReactNode } from 'react'
import { useLang } from '@/i18n/LanguageProvider'

type DisplayTextProps = {
  as?: ElementType
  className?: string
  children?: ReactNode
} & Omit<HTMLAttributes<HTMLElement>, 'className' | 'children'>

/*
 * Display lettering in the current language: Galada (hand-lettered Bangla)
 * or Shrikhand (Latin signage). Galada's tall matras and descending conjuncts
 * need open leading, so each face carries its own line-height; size comes
 * from the caller.
 */
const faces = {
  bn: 'font-display-bn font-normal leading-[1.45] tracking-normal',
  en: 'font-display-en font-normal leading-[1.12] tracking-[-0.005em]',
}

export function DisplayText({ as: Tag = 'span', className = '', children, ...rest }: DisplayTextProps) {
  const { lang } = useLang()
  return (
    <Tag className={`${faces[lang]} ${className}`.trim()} {...rest}>
      {children}
    </Tag>
  )
}
