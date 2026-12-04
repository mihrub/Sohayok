'use client'

import { createContext, useCallback, useContext, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { bn } from './messages/bn'
import { en } from './messages/en'
import { formatNumber, formatPercent, formatTaka } from './format'
import { LANG_STORAGE_KEY as STORAGE_KEY, type Lang, type Localized, type Messages } from './types'

function readStored(): Lang | null {
  try {
    const stored = window.localStorage.getItem(STORAGE_KEY)
    return stored === 'bn' || stored === 'en' ? stored : null
  } catch {
    return null // storage unavailable; keep default
  }
}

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
  // Language the page should settle on; the pre-paint mark on <html> stays until React shows it.
  const target = useRef<Lang | null>(null)

  // Layout effect: the switch to the stored language commits before the browser paints,
  // so the Bangla static HTML is never shown to someone who chose English.
  useLayoutEffect(() => {
    const stored = readStored()
    target.current = stored ?? 'bn'
    if (stored && stored !== 'bn') {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setLangState(stored)
    }

    const onStorage = (e: StorageEvent) => {
      if (e.key === STORAGE_KEY && (e.newValue === 'bn' || e.newValue === 'en')) {
        setLangState(e.newValue)
      }
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [])

  useLayoutEffect(() => {
    const root = document.documentElement
    root.lang = lang
    document.title = lang === 'bn' ? 'সহায়ক — Shohayok' : 'Shohayok'
    if (lang === target.current) root.removeAttribute('data-lang-pending')
  }, [lang])

  const setLang = useCallback((l: Lang) => {
    setLangState(l)
    document.documentElement.lang = l
    document.title = l === 'bn' ? 'সহায়ক — Shohayok' : 'Shohayok'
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
