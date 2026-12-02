'use client'

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { bn } from './messages/bn'
import { en } from './messages/en'
import { formatNumber, formatPercent, formatTaka } from './format'
import type { Lang, Localized, Messages } from './types'

const STORAGE_KEY = 'shohayok.lang'

type LangContextValue = {
  lang: Lang
  setLang: (l: Lang) => void
  t: Messages
  pick: (l: Localized) => string
  fmt: { num: (n: number) => string; taka: (n: number) => string; pct: (n: number) => string }
}

const LangContext = createContext<LangContextValue | null>(null)

const dictionaries: Record<Lang, Messages> = { bn, en }

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  // First render is always 'bn' to match the statically exported HTML.
  const [lang, setLangState] = useState<Lang>('bn')

  useEffect(() => {
    try {
      const stored = window.localStorage.getItem(STORAGE_KEY)
      if (stored === 'bn' || stored === 'en') {
        // Hydrate from storage after mount so the first render matches static HTML.
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setLangState(stored)
        document.documentElement.lang = stored
      }
    } catch {
      // storage unavailable; keep default
    }
  }, [])

  const setLang = useCallback((l: Lang) => {
    setLangState(l)
    document.documentElement.lang = l
    try {
      window.localStorage.setItem(STORAGE_KEY, l)
    } catch {
      // ignore
    }
  }, [])

  const value = useMemo<LangContextValue>(
    () => ({
      lang,
      setLang,
      t: dictionaries[lang],
      pick: (l) => l[lang],
      fmt: {
        num: (n) => formatNumber(n, lang),
        taka: (n) => formatTaka(n, lang),
        pct: (n) => formatPercent(n, lang),
      },
    }),
    [lang, setLang],
  )

  return <LangContext.Provider value={value}>{children}</LangContext.Provider>
}

export function useLang(): LangContextValue {
  const ctx = useContext(LangContext)
  if (!ctx) throw new Error('useLang must be used within LanguageProvider')
  return ctx
}
