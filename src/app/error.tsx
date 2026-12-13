'use client'

import { LandingNav } from '@/components/features/landing/LandingNav'
import { Headline, gutter } from '@/components/features/marketing/ui'
import { Button } from '@/components/ui/Button'
import { useLang } from '@/i18n/LanguageProvider'

/** Shown when a page could not load its data, for example while the API is down. */
export default function Error({ retry }: { error: Error & { digest?: string }; retry: () => void }) {
  const { t } = useLang()
  return (
    <div className="surface-dark flex min-h-dvh flex-col bg-teal text-paper">
      <LandingNav />
      <main id="content" className={`${gutter} grid flex-1 content-center justify-items-start gap-6 py-20`}>
        <Headline as="h1" text={`**${t.errors.pageTitle}**`} tone="teal" size="hero" className="max-w-[14ch]" />
        <p className="max-w-[30rem] text-[clamp(17px,1.4vw,20px)] leading-[1.55] text-paper/95">{t.errors.pageBody}</p>
        <Button size="lg" onClick={() => retry()}>
          {t.errors.retry}
        </Button>
      </main>
    </div>
  )
}
