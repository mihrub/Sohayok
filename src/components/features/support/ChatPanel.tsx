'use client'

import { useEffect, useRef } from 'react'
import { ClipboardPen, UserRoundCheck, UsersRound } from 'lucide-react'
import { Rosette } from '@/components/brand/Ornament'
import { useLang } from '@/i18n/LanguageProvider'
import type { Localized } from '@/types/domain'
import { CHIP_TEXT, type Chip, type Turn } from './chat'

type Props = {
  /** The support person who answers a request. */
  agent: Localized
  turns: Turn[]
  chips: Chip[]
  typing: Turn['from'] | null
  onTap: (c: Chip) => void
}

const bubbleText = 'text-[16px] leading-relaxed [&:lang(bn)]:text-[17px]'

/** The scripted chat: a log of bubbles (assistant, you, the person who joins) and the quick replies under it. */
export function ChatPanel({ agent, turns, chips, typing, onTap }: Props) {
  const { t, pick } = useLang()
  const c = t.support.chat
  const logRef = useRef<HTMLDivElement>(null)

  // Keep the newest turn in view inside the log (not the page)
  useEffect(() => {
    const el = logRef.current
    if (!el) return
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    el.scrollTo({ top: el.scrollHeight, behavior: reduce ? 'auto' : 'smooth' })
  }, [turns.length, typing])

  return (
    <section aria-labelledby="chat-title" className="overflow-hidden rounded-2xl border border-tin-300 bg-tin-50 shadow-card">
      <div className="flex items-center gap-3 border-b border-tin-300 px-4 py-3">
        <BotMark />
        <div className="grid min-w-0">
          <h2 id="chat-title" className="text-[17px] leading-snug font-bold [&:lang(bn)]:text-[18px]">
            {c.title}
          </h2>
          <p className="text-[13.5px] leading-snug text-ink-muted [&:lang(bn)]:text-[14.5px]">{c.note}</p>
        </div>
      </div>

      <div
        ref={logRef}
        role="log"
        aria-live="polite"
        aria-label={c.log}
        tabIndex={0}
        className="grid max-h-[26rem] content-start gap-3 overflow-y-auto overscroll-contain bg-tin px-3.5 py-4"
      >
        {turns.map((turn) => (
          <Bubble key={turn.id} turn={turn} agent={agent} />
        ))}
        {typing ? (
          <div className={`flex items-end gap-2 ${typing === 'user' ? 'justify-end' : ''}`}>
            {typing === 'agent' ? <AgentMark name={agent} /> : <BotMark small />}
            <span className="inline-flex h-10 items-center gap-1 rounded-2xl rounded-bl-md border border-tin-300 bg-tin-50 px-3.5">
              <span className="sr-only">{c.typing}</span>
              {[0, 1, 2].map((i) => (
                <span
                  key={i}
                  aria-hidden
                  className="size-1.5 rounded-full bg-ink-muted motion-safe:animate-pulse"
                  style={{ animationDelay: `${i * 160}ms` }}
                />
              ))}
            </span>
          </div>
        ) : null}
      </div>

      <div role="group" aria-label={c.replies} className="flex flex-wrap gap-2 border-t border-tin-300 px-3.5 py-3">
        {chips.map((chip) => (
          <ChipButton key={chip} chip={chip} label={chip === 'human' ? c.human : pick(CHIP_TEXT[chip])} onTap={onTap} />
        ))}
        {chips.length === 0 ? <span className="min-h-11" aria-hidden /> : null}
      </div>
    </section>
  )
}

function Bubble({ turn, agent: name }: { turn: Turn; agent: Localized }) {
  const { t, pick } = useLang()
  const c = t.support.chat
  const text = pick(turn.text)
  if (turn.from === 'system') {
    return (
      <p className="flex items-center justify-center gap-1.5 py-1 text-[13.5px] font-semibold text-sky-700 [&:lang(bn)]:text-[14.5px]">
        <UserRoundCheck aria-hidden className="size-4" />
        {text}
      </p>
    )
  }
  if (turn.from === 'user') {
    return (
      <div className="flex justify-end">
        <p className={`max-w-[85%] rounded-2xl rounded-br-md bg-green-700 px-3.5 py-2 text-tin-50 ${bubbleText}`}>{text}</p>
      </div>
    )
  }
  const agent = turn.from === 'agent'
  return (
    <div className="flex items-end gap-2">
      {agent ? <AgentMark name={name} /> : <BotMark small />}
      <div
        className={`grid max-w-[85%] gap-0.5 rounded-2xl rounded-bl-md border px-3.5 py-2 ${agent ? 'border-sky/45 bg-sky/12' : 'border-tin-300 bg-tin-50'}`}
      >
        <span className={`text-[12.5px] font-bold [&:lang(bn)]:text-[13.5px] ${agent ? 'text-sky-700' : 'text-ink-muted'}`}>
          {agent ? `${pick(name)} · ${c.person}` : c.bot}
        </span>
        <p className={bubbleText}>{text}</p>
      </div>
    </div>
  )
}

function ChipButton({ chip, label, onTap }: { chip: Chip; label: string; onTap: (c: Chip) => void }) {
  const person = chip === 'human'
  const form = chip === 'openForm'
  const Icon = person ? UsersRound : form ? ClipboardPen : null
  return (
    <button
      type="button"
      onClick={() => onTap(chip)}
      className={`press inline-flex min-h-11 items-center gap-1.5 rounded-full border px-4 text-[15px] leading-tight font-semibold [&:lang(bn)]:text-[16px] ${
        person
          ? 'border-sky-700 bg-sky-700 text-tin-50 hover:border-sky-800 hover:bg-sky-800'
          : form
            ? 'border-marigold-600 bg-marigold text-ink hover:bg-marigold-600'
            : 'border-green-700 bg-tin-50 text-green-700 hover:bg-green-700/8'
      }`}
    >
      {Icon ? <Icon aria-hidden className="size-[18px]" /> : null}
      {label}
    </button>
  )
}

function BotMark({ small = false }: { small?: boolean }) {
  return (
    <span aria-hidden className={`inline-flex shrink-0 items-center justify-center rounded-full bg-green-900 ${small ? 'size-7' : 'size-10'}`}>
      <Rosette tone="green" className={small ? 'size-5' : 'size-7'} />
    </span>
  )
}

function AgentMark({ name }: { name: Localized }) {
  const { pick } = useLang()
  return (
    <span aria-hidden className="inline-flex size-7 shrink-0 items-center justify-center rounded-full bg-sky-700 text-[13px] font-bold text-tin-50">
      {Array.from(pick(name))[0]}
    </span>
  )
}
