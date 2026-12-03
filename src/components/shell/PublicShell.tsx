'use client'

import Link from 'next/link'
import { ArrowLeft } from 'lucide-react'
import { Logo } from '@/components/brand/Logo'
import { useLang } from '@/i18n/LanguageProvider'
import { LanguageToggle } from './LanguageToggle'
import { SyntheticNote } from './SyntheticNote'

/** Simple public frame for pages outside the apps (the SDG impact dashboard). */
export function PublicShell({ children }: { children: React.ReactNode }) {
  const { t } = useLang()
  return (
    <div className="flex min-h-dvh flex-col bg-tin">
      <a
        href="#content"
        className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-50 focus:rounded-md focus:bg-marigold focus:px-3 focus:py-2 focus:font-semibold focus:text-ink"
      >
        {t.shell.skipToContent}
      </a>
      <header className="surface-dark bg-green-900">
        <div className="mx-auto flex w-full max-w-5xl items-center justify-between gap-3 px-4 py-2 md:px-8">
          <Link href="/" aria-label={t.common.brand} className="press min-w-0 rounded-md no-underline">
            <Logo size="sm" tone="green" />
          </Link>
          <div className="flex shrink-0 items-center gap-1.5">
            <Link
              href="/"
              className="press inline-flex min-h-11 min-w-11 items-center justify-center gap-1.5 rounded-full px-2.5 text-sm font-semibold no-underline hover:bg-tin/10"
            >
              <ArrowLeft aria-hidden className="size-[18px]" />
              <span className="sr-only sm:not-sr-only">{t.shell.backHome}</span>
            </Link>
            <LanguageToggle />
          </div>
        </div>
      </header>
      <main id="content" className="mx-auto w-full max-w-5xl flex-1 px-4 py-6 md:px-8 md:py-10">
        {children}
      </main>
      <footer className="border-t border-tin-300 px-4 pt-4 pb-32 md:px-8 md:pb-4">
        <div className="mx-auto w-full max-w-5xl">
          <SyntheticNote />
        </div>
      </footer>
    </div>
  )
}
