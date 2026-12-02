'use client'

import { Logo } from '@/components/brand/Logo'
import { Button } from '@/components/ui/Button'
import { useLang } from '@/i18n/LanguageProvider'

export default function NotFound() {
  const { t } = useLang()
  return (
    <main className="surface-dark flex min-h-dvh flex-col items-center justify-center gap-5 bg-green-900 px-6 text-center">
      <Logo size="md" tone="green" />
      <h1 className="text-3xl leading-snug font-bold">{t.notFound.title}</h1>
      <p className="max-w-sm text-tin/85">{t.notFound.body}</p>
      <Button href="/" variant="primary">
        {t.notFound.home}
      </Button>
    </main>
  )
}
