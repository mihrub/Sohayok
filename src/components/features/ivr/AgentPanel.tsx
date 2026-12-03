'use client'

import type { Ref } from 'react'
import { Headset } from 'lucide-react'
import { smallText } from '@/components/features/verify/parts'
import { useLang } from '@/i18n/LanguageProvider'
import type { Localized } from '@/data'

type Props = {
  lines: { id: number; text: Localized }[]
  live: boolean
  panelRef?: Ref<HTMLElement>
}

/**
 * The handoff: a person, not the machine, takes the call. Shirin's panel is
 * pink (the people colour on this screen) and says plainly that she is a
 * person, then her words arrive one by one.
 */
export function AgentPanel({ lines, live, panelRef }: Props) {
  const { t, pick } = useLang()
  const a = t.ivr.agent
  const name = t.ivr.transcript.speakers.agent
  return (
    <section
      ref={panelRef}
      aria-labelledby="agent-title"
      data-reveal
      className="line-in grid scroll-mt-24 scroll-mb-36 gap-3.5 rounded-2xl border-2 border-pink/45 bg-tin-50 p-4 shadow-card"
    >
      <div className="flex items-center gap-3">
        <span aria-hidden className="relative inline-flex size-14 shrink-0 items-center justify-center rounded-full border-2 border-pink bg-pink text-[21px] font-bold text-tin-50 shadow-[0_2px_0_var(--color-pink-700)]">
          {name.slice(0, name.startsWith('শি') ? 2 : 1)}
          <span className="absolute -right-1 -bottom-1 inline-flex size-6 items-center justify-center rounded-full border-2 border-tin-50 bg-green-700 text-tin-50">
            <Headset className="size-3.5" strokeWidth={2.5} />
          </span>
        </span>
        <div className="grid min-w-0 gap-0.5">
          <h2 id="agent-title" className="text-[18px] leading-snug font-bold [&:lang(bn)]:text-[19px]">
            {a.title}
          </h2>
          <p className={`${smallText} text-ink-muted`}>{a.role}</p>
        </div>
      </div>

      {live ? (
        <p className="inline-flex w-fit items-center gap-2 rounded-full border border-ok/35 bg-ok/10 px-3 py-1 text-[14px] leading-tight font-bold text-ok-700 [&:lang(bn)]:text-[15px]">
          <span aria-hidden className="live-dot size-2 rounded-full bg-ok" />
          {a.live}
        </p>
      ) : null}

      <ol aria-live="polite" className="grid gap-2.5">
        {lines.map((l) => (
          <li key={l.id} data-reveal className="line-in">
            <p className="rounded-[4px_18px_18px_18px] border border-pink/35 bg-pink/8 px-3.5 py-2.5 text-[16px] leading-snug text-ink [&:lang(bn)]:text-[17px]">
              <span className="sr-only">{name}: </span>
              {pick(l.text)}
            </p>
          </li>
        ))}
      </ol>
    </section>
  )
}
