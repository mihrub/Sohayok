'use client'

import { useEffect, useState, type ReactNode } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { ArrowRight, Mic, PhoneCall, PhoneMissed, UsersRound } from 'lucide-react'
import { Tag, digits } from '@/components/features/landing/parts'
import { useLang } from '@/i18n/LanguageProvider'
import { errorText } from '@/lib/errors'
import type { AdminCall } from '@/types/api'

/**
 * Runs one console action at a time: while it is out, `busy` names it so its
 * buttons can wait. A success shows `done` and reloads the page's data; a
 * failure shows why.
 */
export function useAction() {
  const { t, lang } = useLang()
  const router = useRouter()
  const [busy, setBusy] = useState<string | null>(null)
  const run = async (key: string, call: () => Promise<unknown>, done?: string) => {
    setBusy(key)
    try {
      await call()
      if (done) toast.success(done)
      router.refresh()
    } catch (err) {
      toast.error(errorText(err, t, lang))
    } finally {
      setBusy(null)
    }
  }
  return { busy, run }
}

/** A panel with nothing in it. */
export function Empty({ children }: { children: ReactNode }) {
  return <p className="px-4 py-6 text-center text-[14.5px] leading-snug text-ink-muted md:px-5 [&:lang(bn)]:text-[15.5px]">{children}</p>
}

/** Page title row: h1, one plain line, and the demo-data chip on the right. */
export function AdminHeader({ title, lede }: { title: string; lede?: ReactNode }) {
  const { t } = useLang()
  return (
    <header className="flex flex-wrap items-start justify-between gap-x-6 gap-y-2">
      <div className="grid min-w-0 gap-1">
        <h1 className="text-[1.55rem] leading-snug font-bold md:text-[1.8rem] [&:lang(bn)]:text-[1.65rem] md:[&:lang(bn)]:text-[1.9rem]">
          {title}
        </h1>
        {lede ? <p className="max-w-[72ch] text-[15px] leading-relaxed text-ink-muted [&:lang(bn)]:text-[16px]">{lede}</p> : null}
      </div>
      <Tag className="mt-1.5">{t.admin.demo}</Tag>
    </header>
  )
}

/** "AI flags, a person decides": the standing rule on every screen where the AI flags people. */
export function HumanBanner() {
  const { t } = useLang()
  const h = t.admin.human
  return (
    <aside className="flex items-start gap-3 rounded-xl border border-sky/45 bg-sky/10 px-4 py-3">
      <span aria-hidden className="mt-0.5 inline-flex size-8 shrink-0 items-center justify-center rounded-full bg-sky-700 text-tin-50">
        <UsersRound className="size-[18px]" />
      </span>
      <p className="text-[14.5px] leading-snug text-ink [&:lang(bn)]:text-[15.5px]">
        <strong className="font-bold text-sky-700">{h.title}.</strong> {h.body}
      </p>
    </aside>
  )
}

type PanelProps = {
  title: ReactNode
  id: string
  icon?: ReactNode
  /** Right side of the header: a count, a link. */
  aside?: ReactNode
  /** Link at the foot of the panel. */
  more?: { href: string; label: string }
  className?: string
  children: ReactNode
}

/** A titled working area on the ops screens: a white card with a hairline header. */
export function Panel({ title, id, icon, aside, more, className = '', children }: PanelProps) {
  return (
    <section aria-labelledby={id} className={`flex flex-col rounded-2xl border border-tin-300 bg-tin-50 shadow-card ${className}`.trim()}>
      <div className="flex min-h-14 items-center justify-between gap-3 border-b border-tin-300 px-4 py-2.5 md:px-5">
        <h2 id={id} className="flex min-w-0 items-center gap-2 text-[16px] leading-snug font-bold [&:lang(bn)]:text-[17px]">
          {icon ? <span aria-hidden className="inline-flex shrink-0 [&_svg]:size-[18px]">{icon}</span> : null}
          {title}
        </h2>
        {aside}
      </div>
      <div className="flex-1">{children}</div>
      {more ? (
        <div className="border-t border-tin-300 px-4 py-1.5 md:px-5">
          <MoreLink href={more.href}>{more.label}</MoreLink>
        </div>
      ) : null}
    </section>
  )
}

export function MoreLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link
      href={href}
      className="press group inline-flex min-h-11 items-center gap-1.5 text-[15px] font-semibold text-green-700 underline-offset-4 hover:underline [&:lang(bn)]:text-[16px]"
    >
      {children}
      <ArrowRight aria-hidden className="size-4 transition-transform duration-200 ease-out group-hover:translate-x-0.5" />
    </Link>
  )
}

/** A count in a panel header. */
export function Count({ n, tone = 'muted' }: { n: number; tone?: 'muted' | 'alert' }) {
  const { fmt } = useLang()
  return (
    <span
      className={`tabular inline-flex min-w-7 items-center justify-center rounded-full px-2 text-[13px] leading-6 font-bold ${
        tone === 'alert' ? 'bg-alert text-tin-50' : 'bg-tin-200 text-ink-muted'
      }`}
    >
      {fmt.num(n)}
    </span>
  )
}

/** What the caller did, drawn as a keycap (1, 2, 9) or a small icon label (voice, missed call, a call still going). */
export function KeyChip({ k }: { k: AdminCall['key'] }) {
  const { t, lang } = useLang()
  const label = t.admin.hotline.keys[k]
  if (k === 'voice' || k === 'missed' || k === 'pending') {
    const Icon = k === 'voice' ? Mic : k === 'missed' ? PhoneMissed : PhoneCall
    return (
      <span className="inline-flex items-center gap-1.5 text-[14px] font-semibold whitespace-nowrap text-ink [&:lang(bn)]:text-[15px]">
        <Icon aria-hidden className="size-4 text-ink-muted" />
        {label}
      </span>
    )
  }
  const sos = k === '9'
  return (
    <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
      <span
        aria-hidden
        className={`tabular inline-flex h-7 min-w-7 items-center justify-center rounded-md border px-1.5 text-[15px] leading-none font-bold shadow-[0_2px_0_color-mix(in_srgb,var(--color-ink)_22%,transparent)] ${
          sos ? 'border-alert-700 bg-alert text-tin-50' : 'border-ink/30 bg-tin text-ink'
        }`}
      >
        {digits(k, lang)}
      </span>
      <span className={sos ? 'text-[14px] font-bold text-alert-700 [&:lang(bn)]:text-[15px]' : 'sr-only'}>{label}</span>
    </span>
  )
}

/**
 * Under 768px the page's next action, docked at the foot. The Demo pill rests
 * in the dock's left band (the shell lowers it on these routes), so nothing
 * sits under it. From 768px the pill sits beside the content and the dock hides.
 */
export function PillDock({ children }: { children: ReactNode }) {
  return (
    <div
      data-action-dock
      className="sticky bottom-0 z-20 -mx-4 border-t border-tin-300 bg-tin pt-3 pr-4 pb-[calc(0.75rem+env(safe-area-inset-bottom))] pl-[7.5rem] before:pointer-events-none before:absolute before:inset-x-0 before:-top-[13px] before:h-3 before:bg-[linear-gradient(to_top,var(--color-tin),transparent)] md:hidden"
    >
      {children}
    </div>
  )
}

/** True from the given width up; false on the server and before hydration. */
export function useMinWidth(px: number): boolean {
  const [match, setMatch] = useState(false)
  useEffect(() => {
    const mq = window.matchMedia(`(min-width: ${px}px)`)
    const on = () => setMatch(mq.matches)
    on()
    mq.addEventListener('change', on)
    return () => mq.removeEventListener('change', on)
  }, [px])
  return match
}

/** Table cell and header classes shared by the queue and the call log. */
export const th = 'px-4 py-2.5 text-left text-[13px] font-semibold whitespace-nowrap text-ink-muted [&:lang(bn)]:text-[14px]'
export const td = 'px-4 py-3 align-middle text-[14.5px] leading-snug [&:lang(bn)]:text-[15.5px]'
