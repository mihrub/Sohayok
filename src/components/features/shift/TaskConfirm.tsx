'use client'

import type { CSSProperties, Ref } from 'react'
import { CircleCheck, LogOut, Mic, PhoneCall, TriangleAlert } from 'lucide-react'
import { Rosette } from '@/components/brand/Ornament'
import { clock, fill } from '@/components/features/landing/parts'
import { bodyText, smallText } from '@/components/features/verify/parts'
import { bn } from '@/i18n/messages/bn'
import { useLang } from '@/i18n/LanguageProvider'
import { CHECKIN_TIME, CHECKOUT_TIME } from './today'
import { VoicePrompt } from './VoicePrompt'

type ConfirmProps = {
  onGreen: () => void
  onYellow: () => void
  disabled?: boolean
  headingRef?: Ref<HTMLHeadingElement>
}

const tile =
  'press grid min-h-[156px] content-center justify-items-center gap-2 rounded-2xl border-2 px-3 py-4 text-center ' +
  'disabled:cursor-not-allowed disabled:opacity-45'

/**
 * End of the shift: two big colour buttons, the same as the hotline's keys
 * (green = done, yellow = problem or extra work), and a voice note in the
 * dock. The prompt is on screen and can be heard in Bangla.
 */
export function TaskConfirm({ onGreen, onYellow, disabled, headingRef }: ConfirmProps) {
  const { t, lang } = useLang()
  const c = t.shift.confirm
  return (
    <section aria-labelledby="confirm-title" className="grid scroll-mt-24 gap-3.5">
      <div className="grid gap-1">
        <h2 id="confirm-title" ref={headingRef} tabIndex={-1} className="text-[1.35rem] leading-snug font-bold outline-none [&:lang(bn)]:text-[1.45rem]">
          {c.title}
        </h2>
        <p className={`${smallText} tabular flex items-center gap-1.5 text-ink-muted`}>
          <LogOut aria-hidden className="size-4 shrink-0" />
          {fill(c.checkedOut, { time: clock(CHECKOUT_TIME, lang) })}
        </p>
      </div>

      <VoicePrompt text={c.prompt} spoken={bn.shift.confirm.prompt} />

      <div id="confirm-choices" role="group" aria-label={c.choices} className="grid scroll-mb-[152px] grid-cols-2 gap-3">
        <button type="button" disabled={disabled} onClick={onGreen} className={`${tile} border-ok-700 bg-ok-700 text-tin-50 shadow-[0_3px_0_var(--color-ok-900)] hover:bg-ok-800`}>
          <span aria-hidden className="inline-flex size-14 items-center justify-center rounded-full bg-tin-50 text-ok-700">
            <CircleCheck className="size-9" strokeWidth={2.4} />
          </span>
          <span className="text-[20px] leading-tight font-bold [&:lang(bn)]:text-[21px]">{c.green}</span>
          <span aria-hidden className="text-[14px] leading-snug font-semibold text-tin-50/95 [&:lang(bn)]:text-[15px]">
            {c.greenSub}
          </span>
        </button>
        <button type="button" disabled={disabled} onClick={onYellow} className={`${tile} border-marigold-600 bg-marigold text-ink shadow-[0_3px_0_var(--color-marigold-700)] hover:bg-marigold-600`}>
          <span aria-hidden className="inline-flex size-14 items-center justify-center rounded-full bg-ink text-marigold">
            <TriangleAlert className="size-8" strokeWidth={2.4} />
          </span>
          <span className="text-[19px] leading-tight font-bold [&:lang(bn)]:text-[19px]">{c.yellow}</span>
          <span aria-hidden className="text-[14px] leading-snug font-semibold text-ink [&:lang(bn)]:text-[15px]">
            {c.yellowSub}
          </span>
        </button>
      </div>
    </section>
  )
}

export type Outcome = 'green' | 'yellow' | 'voice'

/** What happened after the choice: confirmed, or a person will call. */
export function ConfirmOutcome({ outcome, headingRef }: { outcome: Outcome; headingRef?: Ref<HTMLHeadingElement> }) {
  const { t, lang } = useLang()
  const d = t.shift.done[outcome]
  const times = fill(t.shift.done.times, { in: clock(CHECKIN_TIME, lang), out: clock(CHECKOUT_TIME, lang) })

  if (outcome === 'green') {
    return (
      <section aria-labelledby="outcome-title" className="relative grid scroll-mt-24 justify-items-center gap-2.5 overflow-hidden rounded-2xl border-2 border-ok/45 bg-ok/10 px-5 pt-7 pb-6 text-center">
        <span
          data-reveal
          aria-hidden
          className="badge-pop relative inline-flex size-[76px] items-center justify-center rounded-full border-[3px] border-ink bg-ok shadow-[0_3px_0_color-mix(in_srgb,var(--color-ink)_35%,transparent)]"
          style={{ '--reveal-delay': '40ms' } as CSSProperties}
        >
          <Rosette tone="tin" className="absolute -top-3 -right-3 size-8" />
          <CircleCheck className="size-10 text-tin-50" strokeWidth={2.4} />
        </span>
        <h2 id="outcome-title" ref={headingRef} tabIndex={-1} className="text-[1.6rem] leading-snug font-bold text-ok-700 outline-none [&:lang(bn)]:text-[1.75rem]">
          {d.title}
        </h2>
        <p className={`${bodyText} max-w-[32ch] text-ink`}>{d.body}</p>
        <p className={`${smallText} tabular font-semibold text-ink-muted`}>{times}</p>
      </section>
    )
  }

  const Icon = outcome === 'yellow' ? PhoneCall : Mic
  return (
    <section aria-labelledby="outcome-title" className="grid scroll-mt-24 gap-3 rounded-2xl border-2 border-marigold-700 bg-marigold/35 p-5">
      <div className="flex items-start gap-3.5">
        <span aria-hidden className="inline-flex size-12 shrink-0 items-center justify-center rounded-full bg-ink text-marigold">
          <Icon className="size-6" strokeWidth={2.3} />
        </span>
        <h2 id="outcome-title" ref={headingRef} tabIndex={-1} className="pt-1 text-[1.3rem] leading-snug font-bold outline-none [&:lang(bn)]:text-[1.4rem]">
          {d.title}
        </h2>
      </div>
      <p className={`${bodyText} text-ink`}>{d.body}</p>
      <p className={`${smallText} tabular font-semibold text-ink-muted`}>{times}</p>
    </section>
  )
}
