'use client'

import type { ElementType, HTMLAttributes, ReactNode } from 'react'
import { useLang } from '@/i18n/LanguageProvider'

type DisplayTextProps = {
  as?: ElementType
  className?: string
  children?: ReactNode
} & Omit<HTMLAttributes<HTMLElement>, 'className' | 'children'>

/*
 * Display type in the current language. Latin is Bricolage Grotesque set
 * tight, the way a picture-book spread sets its title; Bangla falls through
 * to Anek Bangla, whose matras and conjuncts need open leading and no
 * negative tracking. Size comes from the caller.
 */
const faces = {
  bn: 'font-display-bn font-bold leading-[1.22] tracking-[-0.005em]',
  en: 'font-display-en font-bold leading-[1.02] tracking-[-0.035em]',
}

export function DisplayText({ as: Tag = 'span', className = '', children, ...rest }: DisplayTextProps) {
  const { lang } = useLang()
  return (
    <Tag className={`${faces[lang]} ${className}`.trim()} {...rest}>
      {children}
    </Tag>
  )
}
