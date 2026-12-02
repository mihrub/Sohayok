'use client'

import { useLang } from '@/i18n/LanguageProvider'
import type { Messages } from '@/i18n/types'

type StubKey = Exclude<keyof Messages['pages'], never>

/** Heading-only placeholder; later tasks replace each page that uses it. */
export function StubPage({ page }: { page: StubKey }) {
  const { t } = useLang()
  const copy = t.pages[page]
  return (
    <section>
      <h1 className="text-2xl leading-snug font-bold">{copy.title}</h1>
      <p className="mt-2 text-[15px] text-ink-muted">{copy.soon}</p>
    </section>
  )
}
