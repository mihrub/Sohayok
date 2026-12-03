'use client'

import type { CSSProperties } from 'react'
import { Headset, Phone, PhoneMissed, PhoneOff, PhoneOutgoing } from 'lucide-react'
import { digits } from '@/components/features/landing/parts'
import { useLang } from '@/i18n/LanguageProvider'
import { isLive, type Phase } from './call'

type Props = {
  /** The shell header's height: the bar sticks right under it. */
  top: number
  show: boolean
  phase: Phase
  elapsed: number
  dtmf: string
  onRed: () => void
}

/**
 * The phone's screen in one line, for when the LCD has scrolled under the
 * header: who is on the call, what it is doing, the clock, and a hang-up key.
 * It takes no room in the page (a zero-height sticky rail) and fades in from
 * just above, so the call never loses its caller or its clock.
 */
export function CallBar({ top, show, phase, elapsed, dtmf, onRed }: Props) {
  const { t, lang } = useLang()
  const p = t.ivr.phone
  const agent = phase === 'handoff'
  const Icon = agent ? Headset : phase === 'dialing' ? PhoneOutgoing : phase === 'missed' ? PhoneMissed : Phone
  const clock = digits(`${String(Math.floor(elapsed / 60)).padStart(2, '0')}:${String(elapsed % 60).padStart(2, '0')}`, lang)
  const last = dtmf.slice(-1)

  return (
    <div className="sticky z-20 -mx-4 -mb-5 h-0" style={{ top } as CSSProperties}>
      <div
        data-call-bar
        aria-hidden={!show}
        inert={!show}
        className={`surface-dark absolute inset-x-0 top-0 flex h-14 items-center gap-3 border-b border-ink/40 bg-green-900 px-4 shadow-[0_10px_18px_-12px_color-mix(in_srgb,var(--color-ink)_70%,transparent)] transition-[opacity,transform] duration-200 ease-out ${
          show ? 'translate-y-0 opacity-100' : 'pointer-events-none -translate-y-1.5 opacity-0'
        }`}
      >
        <span className="lcd-grid lcd-text tabular inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg bg-[color-mix(in_srgb,var(--color-ok)_32%,var(--color-tin-50))] px-2.5 text-[16px] font-bold text-green-900">
          <Icon aria-hidden className="size-4" strokeWidth={2.4} />
          {isLive(phase) ? clock : p.status[phase]}
        </span>
        <span className="grid min-w-0 flex-1 leading-tight">
          <span className="truncate text-[15px] font-bold text-tin-50">{agent ? p.agent : p.caller.replace('{n}', t.ivr.number)}</span>
          <span className="truncate text-[14px] text-tin/85 [&:lang(bn)]:text-[14.5px]">
            {p.status[phase]}
            {isLive(phase) && last ? ` · ${digits(last, lang)}` : ''}
          </span>
        </span>
        {isLive(phase) || phase === 'dialing' ? (
          <button
            type="button"
            onClick={onRed}
            aria-label={p.red.hangUp}
            className="press inline-flex size-11 shrink-0 items-center justify-center rounded-full bg-alert text-tin-50 shadow-[0_2px_0_color-mix(in_srgb,var(--color-alert-700)_70%,var(--color-ink))] hover:bg-alert-700"
          >
            <PhoneOff aria-hidden className="size-5" strokeWidth={2.4} />
          </button>
        ) : null}
      </div>
    </div>
  )
}
