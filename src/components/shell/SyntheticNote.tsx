'use client'

import { Info } from 'lucide-react'
import { useLang } from '@/i18n/LanguageProvider'

/** Footer line every shell carries: the data is synthetic. */
export function SyntheticNote({ className = '' }: { className?: string }) {
  const { t } = useLang()
  return (
    <p className={`flex items-start gap-2 text-[13px] leading-snug text-ink-muted ${className}`.trim()}>
      <Info aria-hidden className="mt-0.5 size-4 shrink-0" />
      <span>{t.common.synthetic}</span>
    </p>
  )
}
