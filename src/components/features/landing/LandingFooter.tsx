'use client'

import Link from 'next/link'
import { Phone } from 'lucide-react'
import { Logo } from '@/components/brand/Logo'
import { useLang } from '@/i18n/LanguageProvider'
import { Headline, Pill, gutter } from '@/components/features/marketing/ui'

const footLink = 'press inline-flex min-h-10 items-center text-[15px] text-paper/85 no-underline transition-colors hover:text-peach [&:lang(bn)]:text-[16px]'

/**
 * The real close: a last two-tone line with both doors on deep teal, then the
 * site map, the demo hotline and a hairline row with the fine print.
 */
export function LandingFooter() {
  const { t } = useLang()
  const l = t.landing
  const a = t.marketing.about
  const links = [
    { href: '/about', label: l.nav.about },
    { href: '/how-it-works', label: l.nav.how },
    { href: '/services', label: l.nav.services },
    { href: '/pricing', label: l.nav.pricing },
    { href: '/why-join-us', label: l.nav.whyJoinUs },
    { href: '/impact', label: t.common.nav.impact },
    { href: '/support', label: t.common.nav.help },
  ]

  return (
    // Bottom padding keeps the last line clear of the floating Demo pill
    <footer className="surface-dark bg-teal-deep pt-24 pb-40 text-paper md:pt-[115px] md:pb-24">
      <div className={gutter}>
        <div className="flex flex-col justify-between gap-10 pb-24 lg:flex-row lg:items-end lg:gap-[50px] lg:pb-[120px]">
          <Headline as="h2" text={l.close.title} tone="deep" size="hero" className="max-w-[14ch] [&:lang(bn)]:max-w-[16ch]" />
          <div className="flex shrink-0 flex-wrap gap-3 lg:mb-2">
            <Pill href="/login?role=household">{a.ctaBook}</Pill>
            <Pill href="/partner/join" variant="outline">
              {a.ctaJoin}
            </Pill>
          </div>
        </div>

        <div className="grid gap-10 border-t border-paper/25 pt-10 md:grid-cols-[minmax(0,5fr)_minmax(0,4fr)_minmax(0,3fr)]">
          <div className="grid content-start gap-3">
            <Logo size="md" tone="green" />
            <p className="max-w-[34ch] text-[15px] leading-relaxed text-mist">{t.shell.tagline}</p>
          </div>
          <nav aria-label={l.footer.label}>
            <ul className="grid grid-cols-2 gap-x-8">
              {links.map((lnk) => (
                <li key={lnk.href}>
                  <Link href={lnk.href} className={footLink}>
                    {lnk.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
          <div className="grid content-start gap-1">
            <p className="text-[14px] text-mist [&:lang(bn)]:text-[15px]">{l.nav.hotlineLabel}</p>
            <p className="tabular flex items-center gap-2 text-[2rem] leading-tight font-bold tracking-[-0.03em] text-peach">
              <Phone aria-hidden className="size-6" strokeWidth={2} />
              {l.nav.hotline}
            </p>
          </div>
        </div>

        <div className="mt-10 flex flex-wrap justify-between gap-x-6 gap-y-3 border-t border-paper/25 pt-7 text-[13px] leading-snug text-mist [&:lang(bn)]:text-[14px]">
          <p>
            {l.footer.copyright} · {t.common.synthetic}
          </p>
          <a href="#content" className="no-underline hover:text-peach hover:underline">
            {l.footer.back}
          </a>
        </div>
      </div>
    </footer>
  )
}
