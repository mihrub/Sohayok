'use client'

import { LandingNav } from '@/components/features/landing/LandingNav'
import { Headline, Pill, StickyNote, gutter } from '@/components/features/marketing/ui'
import { useLang } from '@/i18n/LanguageProvider'

export default function NotFound() {
  const { t, fmt } = useLang()
  return (
    <div className="surface-dark flex min-h-dvh flex-col bg-teal text-paper">
      <LandingNav />
      <main id="content" className={`${gutter} grid flex-1 items-center gap-12 py-20 md:grid-cols-[1.2fr_0.8fr]`}>
        <div className="grid content-start justify-items-start gap-6">
          <Headline as="h1" text={`**${t.notFound.title}**`} tone="teal" size="hero" className="max-w-[12ch]" />
          <p className="max-w-[30rem] text-[clamp(17px,1.4vw,20px)] leading-[1.55] text-paper/95">{t.notFound.body}</p>
          <Pill href="/" className="mt-3">
            {t.notFound.home}
          </Pill>
        </div>
        <StickyNote title={fmt.num(404)} tilt={-7} className="w-[200px] justify-self-center md:justify-self-end [&_strong]:text-[64px]" />
      </main>
    </div>
  )
}
