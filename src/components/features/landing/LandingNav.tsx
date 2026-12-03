'use client'

import Link from 'next/link'
import { useEffect, useId, useRef, useState } from 'react'
import { Menu, Phone, X } from 'lucide-react'
import { Logo } from '@/components/brand/Logo'
import { LanguageToggle } from '@/components/shell/LanguageToggle'
import { useLang } from '@/i18n/LanguageProvider'
import { wrap } from './parts'

const linkClass =
  'press relative inline-flex min-h-11 items-center rounded-md px-1 text-[15px] font-semibold whitespace-nowrap text-tin/85 no-underline hover:text-tin ' +
  // underline draws in from the left on hover
  'after:absolute after:inset-x-1 after:bottom-2 after:h-[2px] after:origin-left after:scale-x-0 after:rounded-full after:bg-marigold ' +
  'after:transition-transform after:duration-200 after:ease-out hover:after:scale-x-100'

export function LandingNav() {
  const { t } = useLang()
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
      if (window.matchMedia('(min-width: 768px)').matches) setOpen(false)
    }
    document.addEventListener('keydown', onKey)
    window.addEventListener('resize', onResize)
    return () => {
      document.removeEventListener('keydown', onKey)
      window.removeEventListener('resize', onResize)
    }
  }, [open])

  const links = [
    { href: '#how', label: n.how },
    { href: '#calculator', label: n.calculator },
    { href: '/partner/join', label: n.workers },
  ]
  const close = () => setOpen(false)

  return (
    <>
      <a
        href="#content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-md focus:bg-marigold focus:px-3 focus:py-2 focus:font-semibold focus:text-ink"
      >
        {t.shell.skipToContent}
      </a>
      <header
        data-scrolled={scrolled || open}
        className="group/nav surface-dark sticky top-0 z-40 bg-green-900 transition-shadow duration-200 ease-out data-[scrolled=true]:shadow-[0_10px_24px_-14px_color-mix(in_srgb,var(--color-ink)_55%,transparent)]"
      >
        <div className={`${wrap} flex h-16 items-center gap-3 md:h-[72px]`}>
          <Link href="/" aria-label={t.common.brand} className="press mr-auto rounded-md no-underline" onClick={close}>
            <Logo size="sm" tone="green" />
          </Link>

          <nav aria-label={n.label} className="hidden md:block">
            <ul className="flex items-center gap-4 lg:gap-6">
              {links.map((l) => (
                <li key={l.href}>
                  <Link href={l.href} className={linkClass}>
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <a
            href="#hotline"
            aria-label={`${n.hotlineLabel} ${n.hotline}`}
            className="press hidden min-h-11 min-w-11 items-center justify-center gap-2 rounded-full border border-tin/25 no-underline hover:border-marigold md:inline-flex lg:px-3.5"
          >
            <Phone aria-hidden className="size-4 text-marigold" />
            <span className="tabular hidden text-[15px] font-bold tracking-wide lg:inline">{n.hotline}</span>
            <span className="hidden text-[13px] [&:lang(bn)]:text-[14px] leading-tight text-tin/80 xl:inline">{n.hotlineLabel}</span>
          </a>

          <LanguageToggle />

          <button
            ref={buttonRef}
            type="button"
            aria-expanded={open}
            aria-controls={menuId}
            aria-label={open ? n.closeMenu : n.menu}
            onClick={() => setOpen((v) => !v)}
            className="press inline-flex size-11 shrink-0 items-center justify-center rounded-full border border-tin/30 hover:bg-tin/10 md:hidden"
          >
            {open ? <X aria-hidden className="size-5" /> : <Menu aria-hidden className="size-5" />}
          </button>
        </div>

        {/* Painted double rule: appears once the page scrolls under the bar */}
        <span
          aria-hidden
          className="pointer-events-none absolute inset-x-0 bottom-0 h-[6px] border-t-[2.5px] border-b-[1.5px] border-t-marigold border-b-pink opacity-0 transition-opacity duration-200 ease-out group-data-[scrolled=true]/nav:opacity-100"
        />

        {/* Full-width sheet menu below md */}
        <div
          id={menuId}
          inert={!open}
          data-open={open}
          className="absolute inset-x-0 top-full origin-top border-b-[3px] border-marigold bg-green-900 opacity-0 shadow-raised transition-[opacity,transform] duration-200 ease-out [transform:translateY(-6px)] data-[open=true]:opacity-100 data-[open=true]:[transform:none] data-[open=false]:pointer-events-none md:hidden"
        >
          <nav aria-label={n.label} className={`${wrap} pt-2 pb-5`}>
            <ul className="divide-y divide-tin/15">
              {links.map((l) => (
                <li key={l.href}>
                  <Link
                    href={l.href}
                    onClick={close}
                    className="press flex min-h-14 items-center text-lg font-semibold text-tin no-underline hover:text-marigold"
                  >
                    {l.label}
                  </Link>
                </li>
              ))}
              <li>
                <a
                  href="#hotline"
                  onClick={close}
                  className="press flex min-h-14 items-center gap-3 text-lg font-semibold text-tin no-underline hover:text-marigold"
                >
                  <Phone aria-hidden className="size-5 text-marigold" />
                  <span className="tabular">{n.hotline}</span>
                  <span className="text-sm font-medium text-tin/80">{n.hotlineLabel}</span>
                </a>
              </li>
            </ul>
          </nav>
        </div>
      </header>
      {open ? (
        <button
          type="button"
          tabIndex={-1}
          aria-hidden
          onClick={close}
          className="fixed inset-0 z-30 cursor-default bg-ink/40 md:hidden"
        />
      ) : null}
    </>
  )
}
