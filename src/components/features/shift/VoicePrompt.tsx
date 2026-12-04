'use client'

import { useEffect, useState } from 'react'
import { Volume2 } from 'lucide-react'
import { useLang } from '@/i18n/LanguageProvider'
import { bodyText } from '@/components/features/verify/parts'

type Props = {
  /** Shown on screen, in the current language. */
  text: string
  /** Read aloud: always the Bangla prompt, for workers who do not read. */
  spoken: string
}

/**
 * The spoken instruction for the task confirmation. "Listen" reads the Bangla
 * prompt with the browser's speech (bn-BD) when it has one; it never plays by
 * itself. The words are always on screen too, so without speech the button
 * just lights the text up.
 */
export function VoicePrompt({ text, spoken }: Props) {
  const { t, lang } = useLang()
  const c = t.shift.confirm
  const [playing, setPlaying] = useState(false)
  const [flash, setFlash] = useState(0)

  // Leaving the screen stops any speech we started.
  useEffect(
    () => () => {
      try {
        window.speechSynthesis?.cancel()
      } catch {
        // no speech engine: nothing to stop
      }
    },
    [],
  )

  const play = () => {
    setFlash((n) => n + 1)
    // Feature-detect at the moment of the press: some browsers drop the API.
    const synth = typeof window !== 'undefined' && 'speechSynthesis' in window ? window.speechSynthesis : undefined
    if (!synth || typeof window.SpeechSynthesisUtterance !== 'function') return
    try {
      synth.cancel()
      const line = lang === 'bn' ? spoken : text
      const u = new window.SpeechSynthesisUtterance(line)
      u.lang = lang === 'bn' ? 'bn-BD' : 'en-US'
      u.rate = 0.9
      u.onend = () => setPlaying(false)
      u.onerror = () => setPlaying(false)
      setPlaying(true)
      synth.speak(u)
    } catch {
      setPlaying(false)
    }
  }

  return (
    <div className="flex items-start gap-3 rounded-2xl border border-sky/45 bg-sky/10 p-3.5">
      <button
        type="button"
        onClick={play}
        aria-pressed={playing}
        className="press grid min-h-[72px] w-[72px] shrink-0 content-center justify-items-center gap-1 rounded-2xl bg-sky-700 px-1 text-[14px] leading-tight font-bold text-tin-50 shadow-[0_2px_0_var(--color-sky-900)] hover:bg-sky-800 [&:lang(bn)]:text-[15px]"
      >
        <span aria-hidden className="inline-flex h-6 items-center">
          {playing ? (
            <span className="flex h-5 items-center gap-[3px]">
              {[0, 160, 80].map((d) => (
                <span key={d} className="voice-bar h-5 w-[3px] rounded-full bg-tin-50" style={{ animationDelay: `${d}ms` }} />
              ))}
            </span>
          ) : (
            <Volume2 className="size-6" strokeWidth={2.3} />
          )}
        </span>
        {playing ? c.playing : c.play}
      </button>
      <p key={flash} className={`${bodyText} min-w-0 rounded-lg px-1 font-semibold text-ink ${flash > 0 ? 'field-paint' : ''}`}>
        {text}
      </p>
    </div>
  )
}
