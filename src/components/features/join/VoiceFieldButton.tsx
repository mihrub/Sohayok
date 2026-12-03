'use client'

import { Mic } from 'lucide-react'
import { useLang } from '@/i18n/LanguageProvider'

type Props = {
  /** The question this mic answers, e.g. "বয়স"; read after the visible word. */
  field: string
  listening: boolean
  disabled?: boolean
  onClick: () => void
}

/**
 * The per-question microphone: a word and an icon, never an icon alone.
 * Its name is "বলুন: বয়স", so each mic says which question it answers.
 * While listening it turns green, says "শুনছি…" and a soft ring breathes
 * around the mic.
 */
export function VoiceFieldButton({ field, listening, disabled, onClick }: Props) {
  const { t } = useLang()
  const word = listening ? t.join.voice.listening : t.join.speak
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled && !listening}
      aria-label={`${word}: ${field}`}
      className={`press inline-flex min-h-11 shrink-0 items-center gap-2 rounded-full border-2 py-1.5 pr-4 pl-1.5 text-[15px] leading-tight font-semibold [&:lang(bn)]:text-[16px] disabled:cursor-not-allowed disabled:opacity-45 ${
        listening
          ? 'border-green-700 bg-green-700 text-tin'
          : 'border-green-700/70 bg-tin-50 text-green-700 hover:border-green-700 hover:bg-green-700/8'
      }`}
    >
      <span
        aria-hidden
        className={`relative inline-flex size-8 items-center justify-center rounded-full ${listening ? 'bg-marigold text-ink' : 'bg-green-700 text-tin'}`}
      >
        {listening ? <span className="mic-ring absolute inset-0 rounded-full border-2 border-marigold opacity-0" /> : null}
        <Mic className="size-[18px]" strokeWidth={2.25} />
      </span>
      <span aria-hidden>{word}</span>
    </button>
  )
}
