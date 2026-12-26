'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { CircleHelp } from 'lucide-react'
import { Logo } from '@/components/brand/Logo'
import { PhoneColumnContext } from '@/components/ui/PhoneColumn'
import { useLang } from '@/i18n/LanguageProvider'
import { LanguageToggle } from './LanguageToggle'
import { LogoutButton } from './LogoutButton'
import { isActive, type NavItem } from './NavLinks'
import { SyntheticNote } from './SyntheticNote'

type PhoneShellProps = {
  area: 'customerArea' | 'partnerArea' | 'supportArea' | 'passArea'
  tabs: NavItem[]
  children: React.ReactNode
}

/**
 * The household and worker app frame, responsive by structure:
 * - Under 1024px it is a phone app: a teal top bar, the screen, and a tab bar
 *   at the bottom within thumb reach.
 * - From 1024px it is a desktop app: a teal side rail carries the logo, the
 *   same tabs as a vertical list, help and language; the screen gets a wide
 *   paper workspace and lays itself out in two columns (see .app-screen).
 */
export function PhoneShell({ area, tabs, children }: PhoneShellProps) {
  const { t } = useLang()
  const pathname = usePathname()
  const onSupport = pathname.replace(/\/$/, '') === '/support'

  return (
    <div className="min-h-dvh bg-paper-light text-ink lg:grid lg:grid-cols-[var(--app-rail)_minmax(0,1fr)]">
      <a
        href="#content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-full focus:bg-peach focus:px-4 focus:py-2 focus:font-bold focus:text-teal-deep"
      >
        {t.shell.skipToContent}
      </a>

      {/* Desktop rail */}
      <aside className="surface-dark sticky top-0 hidden h-dvh flex-col bg-teal px-5 pt-7 pb-24 text-paper lg:flex">
        <Link href="/" aria-label={t.common.brand} className="press inline-block self-start rounded-md no-underline">
          <Logo size="md" tone="green" />
        </Link>
        <p className="mt-2 text-[13px] font-semibold text-mist [&:lang(bn)]:text-[14px]">{t.shell[area]}</p>

        {tabs.length > 0 ? (
          <nav aria-label={t.shell.tabs} className="mt-9 border-t border-paper/20 pt-5">
            <ul className="grid gap-1">
              {tabs.map((item) => {
                const active = isActive(pathname, item)
                const Icon = item.icon
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      aria-current={active ? 'page' : undefined}
                      className={`press flex min-h-12 items-center gap-3 rounded-full px-4 text-[16px] no-underline transition-colors duration-150 [&:lang(bn)]:text-[17px] ${
                        active ? 'bg-paper/12 font-bold text-paper' : 'font-medium text-paper/80 hover:bg-paper/8 hover:text-paper'
                      }`}
                    >
                      <Icon aria-hidden className={`size-5 shrink-0 ${active ? 'text-peach' : ''}`} strokeWidth={active ? 2.4 : 2} />
                      <span>{item.label(t)}</span>
                    </Link>
                  </li>
                )
              })}
            </ul>
          </nav>
        ) : null}

        <div className="mt-auto grid gap-4 border-t border-paper/20 pt-5">
          <Link
            href="/support"
            aria-current={onSupport ? 'page' : undefined}
            className={`press flex min-h-12 items-center gap-3 rounded-full px-4 text-[16px] no-underline [&:lang(bn)]:text-[17px] ${
              onSupport ? 'bg-paper/12 font-bold' : 'font-medium text-paper/80 hover:bg-paper/8 hover:text-paper'
            }`}
          >
            <CircleHelp aria-hidden className="size-5 shrink-0" />
            {t.common.nav.help}
          </Link>
          <LogoutButton className="press flex min-h-12 items-center gap-3 rounded-full px-4 text-[16px] font-medium text-paper/80 hover:bg-paper/8 hover:text-paper [&:lang(bn)]:text-[17px]" />
          <div className="px-1">
            <LanguageToggle persist />
          </div>
        </div>
      </aside>

      <div className="flex min-h-dvh min-w-0 flex-col">
        {/* Phone top bar */}
        <header className="surface-dark sticky top-0 z-30 flex items-center justify-between gap-3 bg-teal px-4 py-2 text-paper lg:hidden">
          <div className="min-w-0">
            <Link href="/" aria-label={t.common.brand} className="press inline-block rounded-md no-underline">
              <Logo size="sm" tone="green" className="[&_span[lang=en]]:hidden" />
            </Link>
            <p className="mt-0.5 text-xs leading-tight text-mist">{t.shell[area]}</p>
          </div>
          <div className="flex shrink-0 items-center gap-1.5">
            <Link
              href="/support"
              aria-current={onSupport ? 'page' : undefined}
              className="press inline-flex min-h-11 min-w-11 items-center justify-center gap-1.5 rounded-full px-2.5 text-sm font-semibold no-underline hover:bg-paper/10"
            >
              <CircleHelp aria-hidden className="size-[18px]" />
              <span className="sr-only sm:not-sr-only">{t.common.nav.help}</span>
            </Link>
            <LogoutButton compact className="press inline-flex min-h-11 min-w-11 items-center justify-center rounded-full hover:bg-paper/10" />
            <LanguageToggle persist />
          </div>
        </header>

        <main id="content" className="flex-1 px-4 pt-5 pb-8 md:px-8 md:pt-8 lg:px-12 lg:pt-12 lg:pb-14">
          <div className="mx-auto w-full max-w-2xl lg:max-w-[1180px]">
            <PhoneColumnContext.Provider value={true}>{children}</PhoneColumnContext.Provider>
          </div>
        </main>

        <footer className={`border-t border-rule px-4 pt-4 md:px-8 lg:px-12 lg:pb-5 ${tabs.length > 0 ? 'pb-24' : 'pb-32'}`}>
          <div className="mx-auto w-full max-w-2xl lg:max-w-[1180px]">
            <LogoutButton everywhere className="press -ml-2 mb-3 inline-flex min-h-11 items-center gap-2 rounded-full px-2 text-[15px] font-semibold text-green-700 hover:bg-green-700/8 [&:lang(bn)]:text-[16px]" />
            <SyntheticNote />
          </div>
        </footer>

        {/* Phone tab bar */}
        {tabs.length > 0 ? (
          <nav
            aria-label={t.shell.tabs}
            className="sticky bottom-0 z-30 grid border-t border-rule bg-paper-white pb-[env(safe-area-inset-bottom)] lg:hidden"
            style={{ gridTemplateColumns: `repeat(${tabs.length}, minmax(0, 1fr))` }}
          >
            {tabs.map((item) => {
              const active = isActive(pathname, item)
              const Icon = item.icon
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? 'page' : undefined}
                  className={`press relative flex min-h-14 flex-col items-center justify-center gap-0.5 px-1 pt-1.5 pb-1 text-[13px] leading-tight no-underline ${
                    active ? 'font-bold text-green-700' : 'font-medium text-ink-muted hover:text-ink'
                  }`}
                >
                  {active ? <span aria-hidden className="absolute inset-x-5 top-0 h-[3px] rounded-b-full bg-peach" /> : null}
                  <Icon aria-hidden className="size-[22px]" strokeWidth={active ? 2.4 : 2} />
                  <span>{item.label(t)}</span>
                </Link>
              )
            })}
          </nav>
        ) : null}
      </div>
    </div>
  )
}
