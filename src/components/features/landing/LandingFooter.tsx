'use client'

import Link from 'next/link'
import { Info, Phone } from 'lucide-react'
import { Logo } from '@/components/brand/Logo'
import { PaintedRule } from '@/components/brand/Ornament'
import { useLang } from '@/i18n/LanguageProvider'
import { wrap } from './parts'

// TODO: point at the README "Tools and AI used" section once the repository is public.
const TOOLS_AND_AI_HREF = '#todo-readme-tools-and-ai-used'

const footLink = 'press inline-flex min-h-11 items-center text-[15px] text-tin/80 underline-offset-4 hover:text-tin hover:underline'

export function LandingFooter() {
  const { t } = useLang()
  const l = t.landing
  const links = [
    { href: '#how', label: l.nav.how },
    { href: '#calculator', label: l.nav.calculator },
    { href: '/partner/join', label: l.nav.workers },
    { href: '/impact', label: t.common.nav.impact },
    { href: '/support', label: t.common.nav.help },
  ]

  return (
    // Bottom padding keeps the last line clear of the floating Demo pill
    <footer className="surface-dark bg-green-900 pt-12 pb-40 md:pb-24">
      <div className={wrap}>
        <PaintedRule tone="green" />
        <div className="mt-10 grid gap-10 md:grid-cols-[minmax(0,5fr)_minmax(0,4fr)_minmax(0,3fr)]">
          <div className="grid content-start gap-3">
            <Logo size="md" tone="green" />
            <p className="max-w-[34ch] text-[15px] leading-relaxed text-tin/85">{t.shell.tagline}</p>
          </div>
          <nav aria-label={l.footer.label}>
            <ul className="grid grid-cols-2 gap-x-6 md:grid-cols-1">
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
            <p className="text-[14px] [&:lang(bn)]:text-[15px] text-tin/80">{l.nav.hotlineLabel}</p>
            <p className="tabular flex items-center gap-2 text-[1.75rem] leading-tight font-bold text-marigold">
              <Phone aria-hidden className="size-6" />
              {l.nav.hotline}
            </p>
          </div>
        </div>

        <div className="mt-10 grid gap-3 border-t border-tin/15 pt-6 text-[14px] [&:lang(bn)]:text-[15px] leading-snug text-tin/85 md:flex md:flex-wrap md:items-center md:gap-x-6">
          <p className="flex items-start gap-2">
            <Info aria-hidden className="mt-0.5 size-4 shrink-0" />
            {t.common.synthetic}
          </p>
          <a href={TOOLS_AND_AI_HREF} className={`${footLink} text-[14px] [&:lang(bn)]:text-[15px] md:ml-auto`}>
            {l.footer.tools}
          </a>
          <p>{l.footer.license}</p>
          <p>{l.footer.copyright}</p>
        </div>
      </div>
    </footer>
  )
}
