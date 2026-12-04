'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useEffect, useId, useRef, useState } from 'react'
import { Menu, Phone, X } from 'lucide-react'
import { Logo } from '@/components/brand/Logo'
import { LanguageToggle } from '@/components/shell/LanguageToggle'
import { useLang } from '@/i18n/LanguageProvider'
import { Pill, gutter } from '@/components/features/marketing/ui'

const linkBase =
  'press relative inline-flex min-h-11 items-center px-0.5 text-[14px] font-semibold whitespace-nowrap no-underline transition-colors duration-200 [&:lang(bn)]:text-[15px] ' +
  'after:absolute after:inset-x-0.5 after:bottom-2 after:h-px after:origin-left after:bg-current ' +
  'after:transition-transform after:duration-200 after:ease-out'

export function LandingNav() {
  const { t } = useLang()
  const pathname = usePathname()
  const n = t.landing.nav
  const [scrolled, setScrolled] = useState(false)
  const [open, setOpen] = useState(false)
  const buttonRef = useRef<HTMLButtonElement>(null)
  const menuId = useId()

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false)
        buttonRef.current?.focus()
      }
    }
    const onResize = () => {
      if (window.matchMedia('(min-width: 1024px)').matches) setOpen(false)
    }
    document.addEventListener('keydown', onKey)
    window.addEventListener('resize', onResize)
    return () => {
      document.removeEventListener('keydown', onKey)
      window.removeEventListener('resize', onResize)
    }
  }, [open])

  const normalizedPath = pathname.length > 1 ? pathname.replace(/\/$/, '') : pathname

  const links = [
    { href: '/about', label: n.about },
    { href: '/how-it-works', label: n.how },
    { href: '/services', label: n.services },
    { href: '/pricing', label: n.pricing },
    { href: '/why-join-us', label: n.whyJoinUs },
  ]
  const close = () => setOpen(false)

  return (
    <>
      <a
        href="#content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-full focus:bg-peach focus:px-4 focus:py-2 focus:font-bold focus:text-teal-deep"
      >
        {t.shell.skipToContent}
      </a>
      <header
        data-scrolled={scrolled || open}
        className="group/nav surface-dark sticky top-0 z-40 bg-teal text-paper transition-shadow duration-200 ease-out data-[scrolled=true]:shadow-[0_12px_28px_-16px_rgb(5_28_27/0.6)]"
      >
        <div className={`${gutter}`}>
        <div className="flex h-16 items-center gap-2 border-b border-paper/30 transition-[border-color] duration-200 group-data-[scrolled=true]/nav:border-transparent sm:gap-3 lg:h-[91px]">
          <Link href="/" aria-label={t.common.brand} className="press mr-auto min-w-0 rounded-md no-underline" onClick={close}>
            <Logo size="md" tone="green" className="max-sm:[&_span[lang=en]]:hidden" />
          </Link>

          <nav aria-label={n.label} className="hidden lg:block">
            <ul className="mr-4 flex items-center gap-6 xl:mr-6 xl:gap-[39px]">
              {links.map((l) => {
                const active = normalizedPath === l.href
                return (
                  <li key={l.href}>
                    <Link
                      href={l.href}
                      aria-current={active ? 'page' : undefined}
                      className={`${linkBase} ${
                        active
                          ? 'text-peach after:scale-x-100'
                          : 'text-paper hover:text-peach after:scale-x-0 hover:after:scale-x-100'
                      }`}
                    >
                      {l.label}
                    </Link>
                  </li>
                )
              })}
            </ul>
          </nav>

          <Link
            href="/partner/hotline"
            aria-label={`${n.hotlineLabel} ${n.hotline}`}
            className="press tabular mr-1 hidden min-h-11 items-center gap-1.5 text-[14px] font-bold whitespace-nowrap text-lime no-underline hover:text-peach xl:inline-flex [&:lang(bn)]:text-[15px]"
          >
            <Phone aria-hidden className="size-4" strokeWidth={2.2} />
            {n.hotline}
          </Link>

          <LanguageToggle />

          <Pill href="/login?role=household" variant="outline" size="md" arrow="out" className="ml-1 max-sm:hidden" onClick={close}>
            {n.cta}
          </Pill>

          <button
            ref={buttonRef}
            type="button"
            aria-expanded={open}
            aria-controls={menuId}
            aria-label={open ? n.closeMenu : n.menu}
            onClick={() => setOpen((v) => !v)}
            className="press inline-flex size-11 shrink-0 items-center justify-center rounded-full border border-paper/40 hover:bg-paper/10 lg:hidden"
          >
            {open ? <X aria-hidden className="size-5" /> : <Menu aria-hidden className="size-5" />}
          </button>
        </div>
        </div>

        {/* Full-width sheet menu below lg */}
        <div
          id={menuId}
          inert={!open}
          data-open={open}
          className="absolute inset-x-0 top-full origin-top bg-teal opacity-0 shadow-raised transition-[opacity,transform] duration-200 ease-out [transform:translateY(-6px)] data-[open=true]:opacity-100 data-[open=true]:[transform:none] data-[open=false]:pointer-events-none lg:hidden"
        >
          <nav aria-label={n.label} className={`${gutter} pt-2 pb-6`}>
            <ul className="divide-y divide-paper/20">
              {links.map((l) => {
                const active = normalizedPath === l.href
                return (
                  <li key={l.href}>
                    <Link
                      href={l.href}
                      aria-current={active ? 'page' : undefined}
                      onClick={close}
                      className={`press flex min-h-14 items-center text-[1.35rem] font-bold tracking-[-0.02em] no-underline hover:text-peach ${
                        active ? 'text-peach' : 'text-paper'
                      }`}
                    >
                      {l.label}
                    </Link>
                  </li>
                )
              })}
            </ul>
            <Pill href="/login?role=household" className="mt-5 w-full sm:hidden" onClick={close}>
              {n.cta}
            </Pill>
          </nav>
        </div>
      </header>
      {open ? (
        <button
          type="button"
          tabIndex={-1}
          aria-hidden
          onClick={close}
          className="fixed inset-0 z-30 cursor-default bg-teal-deep/50 lg:hidden"
        />
      ) : null}
    </>
  )
}
