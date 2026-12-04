'use client'

import { LocateFixed, PhoneCall } from 'lucide-react'
import { SectionTitle } from '@/components/features/booking/parts'
import { Tag, digits } from '@/components/features/landing/parts'
import { Panel, ResultChip, WaitBar, bodyText, smallText } from '@/components/features/verify/parts'
import { useLang } from '@/i18n/LanguageProvider'

export type CheckPhase = 'idle' | 'busy' | 'ok'

type Props = {
  mode: 'in' | 'out'
  phase: CheckPhase
  busyMs: number
}

const KEYPAD = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '*', '0', '#']
const KEY_PAINT: Record<string, string> = {
  '1': 'bg-ok text-tin-50',
  '2': 'bg-marigold text-ink',
  '9': 'bg-alert text-tin-50',
}

/** The consent line under every check-in and check-out: location is read once, now. */
export function LocationNote() {
  const { t } = useLang()
  return (
    <p className={`${smallText} flex items-center gap-2 font-semibold text-ink-muted`}>
      <LocateFixed aria-hidden className="size-[18px] shrink-0 text-sky-700" />
      {t.shift.checkIn.location}
    </p>
  )
}

function HotlineButtonPhone({
  screenText,
  active,
}: {
  screenText: string
  active: boolean
}) {
  const { t, lang } = useLang()
  return (
    <div
      aria-hidden
      className="w-[152px] shrink-0 rounded-[26px] border-2 border-ink bg-ink p-2.5 pb-3.5 shadow-raised sm:w-[164px]"
    >
      <div className="rounded-[10px] border-2 border-green-900 bg-[color-mix(in_srgb,var(--color-sky)_22%,var(--color-tin))] px-2.5 py-2 text-ink">
        <p className="tabular text-[13px] leading-tight font-bold tracking-wide [&:lang(bn)]:text-[14px]">
          {t.landing.nav.hotline}
        </p>
        <p className="mt-1 text-[13.5px] leading-snug font-semibold [&:lang(bn)]:text-[14.5px]">
          {screenText}
        </p>
        <p className="tabular mt-1 text-[13px] leading-tight text-ink-muted [&:lang(bn)]:text-[14px]">
          {digits('00:42', lang)}
        </p>
      </div>
      <div className="mt-2.5 grid grid-cols-3 gap-1.5">
        {KEYPAD.map((k) => (
          <span
            key={k}
            className={`tabular flex h-7 items-center justify-center rounded-[9px] text-[13.5px] font-bold [&:lang(bn)]:text-[14.5px] ${
              KEY_PAINT[k] ?? 'bg-tin/12 text-tin/80'
            } ${active && k === '1' ? 'ring-2 ring-tin-50' : ''}`}
          >
            {digits(k, lang)}
          </span>
        ))}
      </div>
    </div>
  )
}

/**
 * Hotline-only verification card for both check-in and check-out: shows the
 * hotline number, the button-phone keypad visual, and the 1 / 2 / 9 options.
 * The action button sits in the screen's dock.
 */
export function CheckInCard({ mode, phase, busyMs }: Props) {
  const { t, lang } = useLang()
  const c = t.shift.checkIn
  const h = c.hotline
  const busy = phase === 'busy'
  const titleId = mode === 'in' ? 'checkin-title' : 'checkout-title'
  const title = mode === 'in' ? c.title : t.shift.working.checkOutTitle

  const screenText =
    phase === 'busy'
      ? h.screenVerifying
      : phase === 'ok'
        ? h.screenVerified
        : mode === 'in'
          ? h.inScreen
          : h.outScreen

  const keys = mode === 'in' ? h.inKeys : h.outKeys
  const legend = [
    { key: '1', label: keys[0] },
    { key: '2', label: keys[1] },
    { key: '9', label: keys[2] },
  ]

  const status =
    phase === 'ok' ? (
      <ResultChip>{mode === 'in' ? h.inOk : h.outOk}</ResultChip>
    ) : busy ? (
      <div className="grid gap-2">
        <p className={`${smallText} font-semibold text-sky-700`}>
          {mode === 'in' ? h.inVerifying : h.outVerifying}
        </p>
        <WaitBar ms={busyMs} />
      </div>
    ) : null

  return (
    <section aria-labelledby={titleId} className="grid gap-3">
      <SectionTitle id={titleId}>{title}</SectionTitle>

      <Panel className="grid gap-4">
        <p className={`${bodyText} text-ink`}>{mode === 'in' ? h.inBody : h.outBody}</p>

        <div className="flex flex-wrap items-center gap-x-3.5 gap-y-2">
          <span
            aria-hidden
            className="inline-flex size-12 shrink-0 items-center justify-center rounded-full bg-green-900 text-marigold shadow-[0_2px_0_color-mix(in_srgb,var(--color-ink)_25%,transparent)]"
          >
            <PhoneCall className="size-6" />
          </span>
          <p className="tabular text-[2.25rem] leading-none font-bold tracking-[-0.02em] text-green-700 sm:text-[2.6rem]">
            {t.landing.nav.hotline}
          </p>
          <Tag>{t.landing.nav.hotlineLabel}</Tag>
        </div>

        <div className="flex flex-wrap items-center gap-5 sm:flex-nowrap sm:gap-7">
          <HotlineButtonPhone screenText={screenText} active={busy} />
          <ul className="grid gap-2.5">
            {legend.map((l) => (
              <li key={l.key} className="flex items-center gap-3 text-[15.5px] leading-snug font-semibold text-ink [&:lang(bn)]:text-[16.5px]">
                <span
                  aria-hidden
                  className={`tabular inline-flex size-9 shrink-0 items-center justify-center rounded-[10px] text-[16px] font-bold shadow-[0_2px_0_color-mix(in_srgb,var(--color-ink)_35%,transparent)] ${KEY_PAINT[l.key]}`}
                >
                  {digits(l.key, lang)}
                </span>
                <span>
                  <span className="sr-only">{digits(l.key, lang)}: </span>
                  {l.label}
                </span>
              </li>
            ))}
          </ul>
        </div>

        <div role="status" className="empty:hidden">
          {status}
        </div>
      </Panel>

      <LocationNote />
    </section>
  )
}
