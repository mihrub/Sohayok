'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useEffect, useId, useRef, useState } from 'react'
import { CalendarCheck, Compass, LogIn, UserRound, Wrench } from 'lucide-react'
import { useLang } from '@/i18n/LanguageProvider'

/** The seeded demo accounts (synthetic people). In demo mode their login code shows on screen. */
const persona = (phone: string, next: string) => `/login?${new URLSearchParams({ phone, next })}`

/** Floating pill (bottom-left), only in demo mode: logs in as a demo person and walks the golden path. */
export function DemoSwitcher() {
  const { t, fmt } = useLang()
  // The ops and impact pages have no tab bar: under 768px the pill rests in their bottom dock instead
  const pathname = usePathname()
  const low = /^\/(admin|impact)(\/|$)/.test(pathname)
  const d = t.demo
  const [open, setOpen] = useState(false)
  const rootRef = useRef<HTMLDivElement>(null)
  const buttonRef = useRef<HTMLButtonElement>(null)
  const menuId = useId()

  useEffect(() => {
    if (!open) return
    const onPointer = (e: PointerEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) setOpen(false)
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false)
        buttonRef.current?.focus()
      }
    }
    document.addEventListener('pointerdown', onPointer)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('pointerdown', onPointer)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  const roles = [
    { href: persona('01710000001', '/app/book'), icon: UserRound, label: d.customer, note: d.customerNote },
    { href: persona('01710000002', '/app/attendance'), icon: CalendarCheck, label: d.attendance, note: d.attendanceNote },
    { href: persona('01710000010', '/partner'), icon: Wrench, label: d.worker, note: d.workerNote },
    { href: '/login', icon: LogIn, label: d.login, note: d.loginNote },
  ]
  // One entry per spec step; d.steps is a fixed-length tuple, so a missing label fails typecheck.
  const path = [
    { href: '/', label: d.steps[0] },
    { href: '/partner/join', label: d.steps[1] },
    { href: '/app/book', label: d.steps[2] },
    { href: '/partner/hotline', label: d.steps[3] },
    { href: '/partner/score', label: d.steps[4] },
    { href: '/impact', label: d.steps[5] },
  ] as const

  return (
    <div ref={rootRef} className={`fixed ${low ? 'bottom-[calc(0.75rem+env(safe-area-inset-bottom))]' : 'bottom-[calc(4.75rem+env(safe-area-inset-bottom))]'} left-3 z-40 md:bottom-4 md:left-4 print:hidden`}>
      <button
        ref={buttonRef}
        type="button"
        aria-haspopup="true"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        onClick={() => setOpen((v) => !v)}
        className="press surface-dark inline-flex min-h-11 items-center gap-2 rounded-full border border-marigold/70 bg-ink px-4 text-sm font-semibold shadow-raised"
      >
        <Compass aria-hidden className="size-[18px] text-marigold" />
        {d.label}
      </button>

      {open ? (
        <div
          id={menuId}
          data-demo-menu
          aria-label={d.title}
          role="group"
          className="demo-pop absolute bottom-full left-0 mb-2 max-h-[min(34rem,calc(100dvh-8rem))] w-[min(21rem,calc(100vw-1.5rem))] origin-bottom-left overflow-y-auto overscroll-contain rounded-2xl border border-tin-300 bg-tin-50 p-2 text-ink shadow-raised"
        >
          <p className="px-3 pt-2 pb-1 text-xs font-bold tracking-wide text-ink-muted uppercase">{d.roles}</p>
          <ul>
            {roles.map(({ href, icon: Icon, label, note }) => (
              <li key={href}>
                <Link
                  href={href}
                  onClick={() => setOpen(false)}
                  className="press flex min-h-12 items-center gap-3 rounded-xl px-3 py-1.5 no-underline hover:bg-tin-200"
                >
                  <Icon aria-hidden className="size-5 shrink-0 text-green-700" />
                  <span className="min-w-0">
                    <span className="block text-[15px] leading-tight font-semibold">{label}</span>
                    <span className="block text-[13px] leading-tight text-ink-muted">{note}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>

          <p className="mt-2 border-t border-tin-300 px-3 pt-3 pb-1 text-xs font-bold tracking-wide text-ink-muted uppercase">
            {d.pathTitle}
          </p>
          <ol>
            {path.map(({ href, label }, i) => (
              <li key={i}>
                <Link
                  href={href}
                  onClick={() => setOpen(false)}
                  className="press flex min-h-11 items-center gap-3 rounded-xl px-3 py-1.5 no-underline hover:bg-tin-200"
                >
                  <span
                    aria-hidden
                    className="tabular inline-flex size-6 shrink-0 items-center justify-center rounded-full bg-marigold text-[13px] font-bold"
                  >
                    {fmt.num(i + 1)}
                  </span>
                  <span className="text-[15px] leading-snug">{label}</span>
                </Link>
              </li>
            ))}
          </ol>
        </div>
      ) : null}
    </div>
  )
}
