'use client'

import Link from 'next/link'
import { ChevronRight, Gift } from 'lucide-react'
import { smallText } from '@/components/features/booking/parts'
import { fill } from '@/components/features/landing/parts'
import { getBenefits } from '@/data'
import { useLang } from '@/i18n/LanguageProvider'

const ELIGIBLE = getBenefits().filter((b) => b.status === 'eligible').length

/** The worker home's way into her benefits (the page has no tab of its own). */
export function BenefitsLink() {
  const { t, fmt } = useLang()
  const h = t.benefits.home
  return (
    <Link
      href="/partner/benefits"
      className="press flex min-h-[72px] items-center gap-3 rounded-2xl border border-tin-300 bg-tin-50 px-3.5 py-3 text-ink no-underline shadow-card hover:border-green-700/50"
    >
      <span aria-hidden className="inline-flex size-12 shrink-0 items-center justify-center rounded-2xl bg-marigold text-ink shadow-[0_2px_0_var(--color-marigold-700)]">
        <Gift className="size-6" strokeWidth={2.1} />
      </span>
      <span className="grid min-w-0 flex-1 gap-0.5">
        <span className="text-[17px] leading-snug font-bold [&:lang(bn)]:text-[18px]">{h.title}</span>
        <span className={`${smallText} text-ink-muted`}>{fill(h.body, { n: fmt.num(ELIGIBLE) })}</span>
      </span>
      <ChevronRight aria-hidden className="size-5 shrink-0 text-ink-muted" />
    </Link>
  )
}
