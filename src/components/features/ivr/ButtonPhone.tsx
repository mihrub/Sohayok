'use client'

import type { CSSProperties, Ref } from 'react'
import { BatteryFull, Headset, Phone, PhoneIncoming, PhoneMissed, PhoneOff, PhoneOutgoing } from 'lucide-react'
import { digits } from '@/components/features/landing/parts'
import { useLang } from '@/i18n/LanguageProvider'
import { isLive, type Key, type Phase } from './call'
import { Keypad } from './Keypad'

type Props = {
  phase: Phase
  elapsed: number
  dtmf: string
  expected: Key[]
  onKey: (k: Key) => void
  onGreen: () => void
  onRed: () => void
  phoneRef?: Ref<HTMLDivElement>
}

/** "mm:ss" in the current script. */
const timer = (s: number, lang: 'bn' | 'en') => digits(`${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`, lang)

/**
 * A chunky button phone drawn in CSS: an earpiece, a small green LCD with the
 * caller, the call clock and the keys pressed, a green call key and a red end
 * key either side of the d-pad, and the 12-key pad. Only the keys are
 * controls; the d-pad is moulding.
 */
export function ButtonPhone({ phase, elapsed, dtmf, expected, onKey, onGreen, onRed, phoneRef }: Props) {
  const { t } = useLang()
  const p = t.ivr.phone
  const live = isLive(phase)
  const ringing = phase === 'ringing'
  const greenOn = phase === 'idle' || ringing
  const redOn = ringing || phase === 'dialing' || live
  const greenName = ringing ? p.green.answer : p.green.start
  const redName = ringing ? p.red.decline : p.red.hangUp

  return (
    <div
      ref={phoneRef}
      role="group"
      aria-label={p.label}
      data-phase={phase}
      className={`phone-body relative w-[272px] rounded-[48px] px-[18px] pt-3 pb-5 ${ringing ? 'phone-ring' : ''}`}
    >
      {/* Earpiece and the notification light */}
      <div aria-hidden className="relative mx-auto mb-2.5 flex h-3 w-16 items-center justify-center">
        <span className="h-1.5 w-14 rounded-full bg-ink shadow-[inset_0_1px_1px_color-mix(in_srgb,var(--color-tin)_15%,transparent)]" />
        <span
          className={`absolute -right-5 size-1.5 rounded-full transition-colors duration-200 ${
            ringing ? 'live-dot bg-ok' : live ? 'bg-marigold' : 'bg-ink/70'
          }`}
        />
      </div>

      <Screen phase={phase} elapsed={elapsed} dtmf={dtmf} />

      {/* Call key, d-pad, end key */}
      <div data-callrow className="mt-3 mb-3 grid scroll-mt-[4.75rem] grid-cols-[1fr_68px_1fr] items-center gap-3">
        <button
          type="button"
          aria-label={greenName}
          aria-disabled={greenOn ? undefined : true}
          onClick={() => (greenOn ? onGreen() : undefined)}
          style={{ '--edge': 'var(--color-ok-900)' } as CSSProperties}
          className={`phone-key relative flex h-12 items-center justify-center rounded-[22px_12px_12px_22px] bg-ok-700 text-tin-50 hover:bg-ok-800! ${
            greenOn ? '' : 'cursor-default opacity-60'
          }`}
        >
          {ringing ? <span aria-hidden className="key-hint pointer-events-none absolute -inset-[3px] rounded-[25px_15px_15px_25px] border-2 border-marigold" /> : null}
          <Phone aria-hidden className="size-6" strokeWidth={2.4} fill="currentColor" />
        </button>

        <span
          aria-hidden
          className="relative mx-auto grid size-[68px] place-items-center rounded-full bg-[color-mix(in_srgb,var(--color-tin)_9%,transparent)] shadow-[inset_0_2px_3px_color-mix(in_srgb,var(--color-ink)_45%,transparent),0_1px_0_color-mix(in_srgb,var(--color-tin)_14%,transparent)]"
        >
          {[0, 90, 180, 270].map((deg) => (
            <span
              key={deg}
              className="absolute inset-0 grid justify-items-center pt-[7px]"
              style={{ transform: `rotate(${deg}deg)` }}
            >
              <span className="h-0 w-0 border-x-[5px] border-b-[6px] border-x-transparent border-b-tin/25" />
            </span>
          ))}
          <span className="size-7 rounded-full bg-[color-mix(in_srgb,var(--color-tin)_13%,var(--color-green-900))] shadow-[0_1px_0_color-mix(in_srgb,var(--color-ink)_50%,transparent)]" />
        </span>

        <button
          type="button"
          aria-label={redName}
          aria-disabled={redOn ? undefined : true}
          onClick={() => (redOn ? onRed() : undefined)}
          style={{ '--edge': 'color-mix(in srgb, var(--color-alert-700) 70%, var(--color-ink))' } as CSSProperties}
          className={`phone-key flex h-12 items-center justify-center rounded-[12px_22px_22px_12px] bg-alert text-tin-50 hover:bg-alert-700! ${
            redOn ? '' : 'cursor-default opacity-60'
          }`}
        >
          <PhoneOff aria-hidden className="size-6" strokeWidth={2.4} />
        </button>
      </div>

      <div data-keypad>
        <Keypad listen={live} onKey={onKey} expected={expected} />
      </div>
    </div>
  )
}

/** The LCD: lit while a call is on, dim at rest. */
function Screen({ phase, elapsed, dtmf }: { phase: Phase; elapsed: number; dtmf: string }) {
  const { t, lang } = useLang()
  const p = t.ivr.phone
  const lit = phase !== 'idle'
  const caller = p.caller.replace('{n}', t.ivr.number)
  const agent = phase === 'handoff'
  const Icon =
    phase === 'ringing' ? PhoneIncoming : phase === 'dialing' ? PhoneOutgoing : phase === 'missed' ? PhoneMissed : agent ? Headset : Phone
  const clockShown = isLive(phase) || (phase === 'ended' && elapsed > 0)
  const soft = (() => {
    if (phase === 'ringing') return [p.soft.answer, p.soft.reject]
    if (isLive(phase)) return [p.soft.sos, p.soft.end]
    if (phase === 'dialing') return ['', p.soft.end]
    if (phase === 'missed') return [p.soft.free, '']
    return [p.soft.menu, '']
  })()

  return (
    <div data-lcd className="rounded-[20px] bg-ink p-2 shadow-[inset_0_2px_4px_color-mix(in_srgb,var(--color-tin)_8%,transparent)]">
      <div
        data-lit={lit}
        className={`lcd-grid lcd-text relative grid h-[104px] grid-rows-[auto_1fr_auto] overflow-hidden rounded-[11px] px-2.5 pt-1.5 pb-1 text-green-900 shadow-[inset_0_2px_6px_color-mix(in_srgb,var(--color-ink)_35%,transparent)] transition-[background-color] duration-200 ease-out ${
          lit ? 'bg-[color-mix(in_srgb,var(--color-ok)_32%,var(--color-tin-50))]' : 'bg-[color-mix(in_srgb,var(--color-ok)_16%,var(--color-tin-300))]'
        }`}
      >
        <div aria-hidden className="flex items-center justify-between">
          <svg viewBox="0 0 16 10" className="h-2.5 w-4 fill-current">
            {[0, 1, 2, 3].map((i) => (
              <rect key={i} x={i * 4} y={8 - i * 2.5} width="2.6" height={2 + i * 2.5} rx="0.4" />
            ))}
          </svg>
          <BatteryFull className="size-4" strokeWidth={2.2} />
        </div>

        <div className="grid content-center gap-0.5">
          <p className="flex min-w-0 items-center gap-1.5 text-[16px] leading-tight font-bold">
            <Icon aria-hidden className="size-4 shrink-0" strokeWidth={2.4} />
            <span className="truncate">{agent ? p.agent : caller}</span>
          </p>
          <p className="tabular flex items-baseline justify-between gap-2 text-[14px] leading-tight font-semibold">
            <span>{p.status[phase]}</span>
            {clockShown ? <span className="text-[15px] font-bold">{timer(elapsed, lang)}</span> : null}
          </p>
          <p aria-hidden className="tabular h-[18px] truncate text-[15px] leading-tight font-bold tracking-[0.28em]">
            {isLive(phase) || phase === 'ended' ? digits(dtmf, lang) : ''}
          </p>
        </div>

        {/* Each key press flashes its digit large and inverted on the screen for ~600ms (keyed, so it replays) */}
        {isLive(phase) && dtmf ? (
          <span
            key={dtmf.length}
            aria-hidden
            className="lcd-echo tabular absolute top-1/2 right-2.5 grid size-12 place-items-center rounded-lg bg-green-900 text-[30px] leading-none font-bold text-[color-mix(in_srgb,var(--color-ok)_32%,var(--color-tin-50))]"
          >
            {digits(dtmf.slice(-1), lang)}
          </span>
        ) : null}

        <div aria-hidden className="flex items-center justify-between border-t border-green-900/25 pt-0.5 text-[13px] leading-tight font-semibold">
          <span>{soft[0]}</span>
          <span>{soft[1]}</span>
        </div>
      </div>
    </div>
  )
}
