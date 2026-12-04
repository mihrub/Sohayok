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
      className="inline-flex shrink-0 overflow-hidden rounded-full border border-paper/40 p-0.5"
    >
      {OPTIONS.map((l) => (
        <button
          key={l}
          type="button"
          aria-pressed={lang === l}
          lang={l}
          onClick={() => setLang(lang === l ? (l === 'bn' ? 'en' : 'bn') : l)}
          className="press cursor-pointer min-h-10 min-w-10 rounded-full px-3 text-sm font-bold text-tin/90 transition-colors duration-150 ease-out hover:bg-paper/10 hover:text-paper aria-pressed:bg-peach aria-pressed:text-teal-deep aria-pressed:hover:bg-peach sm:px-3.5"
        >
          {t.common.toggle[l]}
        </button>
      ))}
    </div>
  )
}
