'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { ChartColumn, CircleHelp, LayoutDashboard, PhoneCall, ScanFace } from 'lucide-react'
import { Logo } from '@/components/brand/Logo'
import { useLang } from '@/i18n/LanguageProvider'
import { LanguageToggle } from './LanguageToggle'
import { LogoutButton } from './LogoutButton'
import { isActive, type NavItem } from './NavLinks'
import { SyntheticNote } from './SyntheticNote'

const nav: NavItem[] = [
  { href: '/admin', label: (t) => t.common.nav.overview, icon: LayoutDashboard, prefixes: ['/admin'], exact: true },
  { href: '/admin/verification', label: (t) => t.common.nav.verification, icon: ScanFace, prefixes: ['/admin/verification'] },
  { href: '/admin/hotline', label: (t) => t.common.nav.hotline, icon: PhoneCall, prefixes: ['/admin/hotline'] },
  { href: '/impact', label: (t) => t.common.nav.impact, icon: ChartColumn, prefixes: ['/impact'] },
]

/** Admin frame: side rail on desktop, top bar with a horizontal nav under 768px. */
export function AdminShell({ children }: { children: React.ReactNode }) {
  const { t } = useLang()
  const pathname = usePathname()

  return (
    <div className="min-h-dvh bg-tin md:flex">
      <aside className="surface-dark sticky top-0 z-30 grid grid-cols-[1fr_auto] items-center gap-x-3 bg-green-900 px-4 py-2 md:h-dvh md:w-64 md:shrink-0 md:grid-cols-1 md:grid-rows-[auto_1fr_auto] md:items-stretch md:gap-y-6 md:px-5 md:pt-6 md:pb-20">
        <div className="min-w-0 md:order-1">
          <Link href="/" aria-label={t.common.brand} className="press inline-block rounded-md no-underline">
            <Logo size="sm" tone="green" />
          </Link>
          <p className="mt-0.5 text-xs leading-tight text-tin/80">{t.shell.adminArea}</p>
        </div>
        <div className="flex items-center gap-1.5 md:order-3">
          <Link
            href="/support"
            className="press inline-flex min-h-11 min-w-11 items-center justify-center gap-1.5 rounded-full px-2.5 text-sm font-semibold no-underline hover:bg-tin/10"
          >
            <CircleHelp aria-hidden className="size-[18px]" />
            <span className="sr-only sm:not-sr-only">{t.common.nav.help}</span>
          </Link>
          <LogoutButton compact className="press inline-flex min-h-11 min-w-11 items-center justify-center rounded-full hover:bg-tin/10" />
          <LanguageToggle persist />
        </div>
        <nav
          aria-label={t.shell.tabs}
          className="col-span-2 -mx-1 mt-1 flex gap-1 overflow-x-auto md:order-2 md:col-span-1 md:mx-0 md:mt-0 md:flex-col md:overflow-visible"
        >
          {nav.map((item) => {
            const active = isActive(pathname, item)
            const Icon = item.icon
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? 'page' : undefined}
                className={`press flex min-h-11 shrink-0 items-center gap-2 rounded-lg px-2.5 md:gap-2.5 md:px-3 text-[15px] whitespace-nowrap no-underline ${
                  active ? 'bg-tin/14 font-bold text-tin' : 'font-medium text-tin/80 hover:bg-tin/8 hover:text-tin'
                }`}
              >
                <Icon aria-hidden className={`size-5 ${active ? 'text-marigold' : ''}`} />
                <span>{item.label(t)}</span>
              </Link>
            )
          })}
        </nav>
      </aside>

      <div className="flex min-h-dvh min-w-0 flex-1 flex-col">
        <div className="hidden border-b border-tin-300 bg-tin-50 px-8 py-3 text-sm font-semibold text-ink-muted md:block">
          {t.shell.adminArea}
        </div>
        <main id="content" className="flex-1 px-4 py-6 md:px-8 md:py-8">
          {children}
        </main>
        <footer className="border-t border-tin-300 px-4 pt-4 pb-32 md:px-8 md:pb-4">
          <SyntheticNote />
        </footer>
      </div>
    </div>
  )
}
