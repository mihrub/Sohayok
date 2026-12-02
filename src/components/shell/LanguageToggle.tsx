'use client'

import { useLang } from '@/i18n/LanguageProvider'
import type { Lang } from '@/i18n/types'

const OPTIONS: Lang[] = ['bn', 'en']

export function LanguageToggle() {
  const { lang, setLang, t } = useLang()
  return (
    <div
      role="group"
      aria-label={t.common.toggle.label}
      className="inline-flex overflow-hidden rounded-full border border-current"
    >
      {OPTIONS.map((l) => (
        <button
          key={l}
          type="button"
          aria-pressed={lang === l}
          lang={l}
          onClick={() => setLang(l)}
          className="min-h-11 min-w-11 px-4 text-sm font-semibold aria-pressed:bg-current/15"
        >
          {t.common.toggle[l]}
        </button>
      ))}
    </div>
  )
}
