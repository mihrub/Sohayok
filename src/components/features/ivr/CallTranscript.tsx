'use client'

import { useEffect, useRef } from 'react'
import { AudioLines, AudioWaveform, FileCheck2, PhoneForwarded, RotateCcw, ScanSearch, UsersRound, Volume2, VolumeX } from 'lucide-react'
import { Tag, digits } from '@/components/features/landing/parts'
import { WaitBar, smallText } from '@/components/features/verify/parts'
import { useLang } from '@/i18n/LanguageProvider'
import type { Entry, Sentiment } from './call'

type Props = {
  entries: Entry[]
  /** The call is on: a live dot, and the log keeps to a window that follows the newest line. */
  live: boolean
  /** The keypad is needed: the log keeps to a short window so the keys stay in view. */
  bounded: boolean
  /** The window's height while bounded, as the settled layout measured it (px). */
  logH?: number
  /** Seconds on the call, mirrored from the phone's screen (null before it connects). */
  clock: number | null
  started: boolean
  sound: boolean
  onSound: () => void
  onRestart: () => void
}

const reducedMotion = () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches

/**
 * The call as text, line by line, in an aria-live log: the hotline on the
 * left (sky, a machine voice), Rehana on the right (marigold, with the key she
 * pressed as a keycap), records centred (green). Every spoken line is here,
 * so the call works with the sound off.
 */
export function CallTranscript({ entries, live, bounded, logH, clock, started, sound, onSound, onRestart }: Props) {
  const { t, lang } = useLang()
  const c = t.ivr.transcript
  const logRef = useRef<HTMLOListElement>(null)

  // Follow the newest line: inside the log's own window while the keys are needed,
  // otherwise on the page, just far enough to clear the dock.
  useEffect(() => {
    const el = logRef.current
    if (!el || entries.length === 0) return
    const behavior = reducedMotion() ? 'auto' : 'smooth'
    if (bounded) el.scrollTo({ top: el.scrollHeight, behavior })
    else if (live) el.lastElementChild?.scrollIntoView({ block: 'nearest', behavior })
  }, [entries.length, bounded, live])

  return (
    <section aria-labelledby="transcript-title" className="overflow-hidden rounded-2xl border border-tin-300 bg-tin-50 shadow-card">
      <div className="flex min-h-14 items-center justify-between gap-2 border-b border-tin-300 py-1.5 pr-1.5 pl-4">
        <div className="flex min-w-0 items-center gap-2.5">
          <h2 id="transcript-title" className="text-[17px] leading-snug font-bold whitespace-nowrap [&:lang(bn)]:text-[18px]">
            {c.title}
          </h2>
          {clock !== null ? (
            <span className="tabular inline-flex items-center gap-1.5 rounded-full bg-tin-200 px-2 py-0.5 text-[14px] leading-tight font-bold text-ink">
              {live ? <span aria-hidden className="live-dot size-2 rounded-full bg-alert" /> : null}
              <span className="sr-only">{live ? t.ivr.phone.status.connected : t.ivr.phone.status.ended}: </span>
              {digits(`${String(Math.floor(clock / 60)).padStart(2, '0')}:${String(clock % 60).padStart(2, '0')}`, lang)}
            </span>
          ) : null}
        </div>
        <div className="flex shrink-0 items-center">
          <button
            type="button"
            aria-pressed={sound}
            onClick={onSound}
            title={c.sound}
            className="press inline-flex min-h-11 min-w-11 items-center justify-center gap-1.5 rounded-full px-2.5 text-[14px] font-semibold text-ink-muted hover:bg-tin-200 hover:text-ink [&:lang(bn)]:text-[15px]"
          >
            {sound ? <Volume2 aria-hidden className="size-[18px]" /> : <VolumeX aria-hidden className="size-[18px]" />}
            <span className="sr-only">{c.sound}</span>
          </button>
          {started ? (
            <button
              type="button"
              onClick={onRestart}
              title={c.restart}
              className="press inline-flex min-h-11 min-w-11 items-center justify-center rounded-full text-green-700 hover:bg-tin-200"
            >
              <RotateCcw aria-hidden className="size-[19px]" strokeWidth={2.3} />
              <span className="sr-only">{c.restart}</span>
            </button>
          ) : null}
        </div>
      </div>

      <ol
        ref={logRef}
        role="log"
        aria-live="polite"
        aria-labelledby="transcript-title"
        style={bounded && logH ? { maxHeight: logH } : undefined}
        className={`grid content-start gap-3 overflow-y-auto overscroll-contain px-3.5 py-4 ${
          bounded ? 'log-fade max-h-36 [@media(min-height:700px)]:max-h-48' : ''
        } ${entries.length === 0 ? 'hidden' : ''}`}
      >
        {entries.map((e) => (
          <li key={e.id} data-line data-reveal className="line-in scroll-mt-36 scroll-mb-36">
            {e.kind === 'line' ? <Line entry={e} /> : e.kind === 'analysis' ? <Analysis sentiment={e.sentiment} /> : <Transfer ms={e.ms} />}
          </li>
        ))}
      </ol>
      {entries.length === 0 ? (
        <p className={`${smallText} flex items-center gap-2.5 px-4 py-5 text-ink-muted`}>
          <AudioLines aria-hidden className="size-5 shrink-0 text-sky-700" />
          {c.empty}
        </p>
      ) : null}
    </section>
  )
}

function Line({ entry }: { entry: Extract<Entry, { kind: 'line' }> }) {
  const { t, pick, lang } = useLang()
  const c = t.ivr.transcript
  const text = pick(entry.text)

  if (entry.speaker === 'system') {
    return (
      <div className="flex items-start gap-2.5 rounded-xl border border-ok/30 bg-ok/8 px-3 py-2.5">
        <FileCheck2 aria-hidden className="mt-0.5 size-[18px] shrink-0 text-ok-700" strokeWidth={2.3} />
        <p className={`${smallText} font-semibold text-ink`}>
          <span className="sr-only">{c.speakers.system}: </span>
          {text}
        </p>
      </div>
    )
  }

  if (entry.speaker === 'worker') {
    // "Pressed 1: work finished" → the keycap carries the digit, the words say what it meant.
    const meaning = entry.key ? text.replace(/^[^:]*:\s*/, '') : text
    return (
      <div className="grid justify-items-end gap-1 pl-8">
        <p className="flex items-center gap-1.5 text-[13px] leading-tight font-bold text-ink-muted [&:lang(bn)]:text-[14px]">
          {entry.voice ? <AudioWaveform aria-hidden className="size-3.5 text-marigold-700" strokeWidth={2.5} /> : null}
          {c.speakers.worker}
          {entry.voice ? <span className="font-semibold">· {c.voice}</span> : null}
        </p>
        <div className="flex items-center gap-2.5 rounded-[18px_4px_18px_18px] border border-marigold-600/60 bg-marigold/25 px-3 py-2">
          {entry.key ? (
            <span
              aria-hidden
              className="tabular inline-flex size-9 shrink-0 items-center justify-center rounded-[10px] bg-tin-50 text-[19px] font-bold text-ink shadow-[0_2px_0_var(--color-tin-300),0_3px_5px_-2px_color-mix(in_srgb,var(--color-ink)_45%,transparent)]"
            >
              {digits(entry.key, lang)}
            </span>
          ) : null}
          <p className="text-[16px] leading-snug font-semibold text-ink [&:lang(bn)]:text-[17px]">
            <span className="sr-only">{c.speakers.worker}: </span>
            {entry.key ? (
              <>
                <span className="sr-only">{text.slice(0, text.length - meaning.length)}</span>
                {meaning}
              </>
            ) : (
              text
            )}
          </p>
        </div>
      </div>
    )
  }

  // The hotline's automated voice (the agent speaks in her own panel).
  return (
    <div className="grid justify-items-start gap-1 pr-6">
      <p className="flex items-center gap-1.5 text-[13px] leading-tight font-bold text-sky-700 [&:lang(bn)]:text-[14px]">
        <AudioLines aria-hidden className="size-3.5" strokeWidth={2.5} />
        {c.speakers.ivr}
        <span className="font-semibold text-ink-muted">· {c.auto}</span>
      </p>
      <p className="rounded-[4px_18px_18px_18px] border border-sky/40 bg-sky/10 px-3 py-2 text-[16px] leading-snug text-ink [&:lang(bn)]:text-[17px]">
        <span className="sr-only">{c.speakers.ivr}: </span>
        {text}
      </p>
    </div>
  )
}

/** The AI's read of the worker's words: how distressed, about what. It flags; a person decides. */
function Analysis({ sentiment }: { sentiment: Sentiment }) {
  const { t, pick } = useLang()
  const a = t.ivr.analysis
  const levels = ['low', 'medium', 'high'] as const
  const at = levels.indexOf(sentiment.distress)
  return (
    <div role="group" aria-label={a.title} className="grid gap-3 rounded-2xl border-2 border-sky/45 bg-tin-50 p-3.5 shadow-card">
      <div className="flex items-center justify-between gap-2">
        <p className="flex items-center gap-2 text-[15px] leading-tight font-bold text-sky-700 [&:lang(bn)]:text-[16px]">
          <span aria-hidden className="inline-flex size-8 items-center justify-center rounded-full bg-sky-700 text-tin-50">
            <ScanSearch className="size-[18px]" strokeWidth={2.3} />
          </span>
          {a.title}
        </p>
        <Tag>{a.demo}</Tag>
      </div>
      <p className={`${smallText} font-semibold text-ink`}>{pick(sentiment.label)}</p>

      <div className="grid gap-1.5">
        <p className="flex items-baseline justify-between gap-2 text-[14px] leading-tight [&:lang(bn)]:text-[15px]">
          <span className="text-ink-muted">{a.distress}</span>
          <span className="font-bold text-ink">{a.levels[sentiment.distress]}</span>
        </p>
        <div aria-hidden className="grid grid-cols-3 gap-1">
          {levels.map((l, i) => (
            <span key={l} className={`h-2 rounded-full ${i <= at ? (i === 2 ? 'bg-alert' : 'bg-marigold') : 'bg-tin-200'}`} />
          ))}
        </div>
      </div>

      <div className="grid gap-1.5">
        <p className="text-[14px] leading-tight text-ink-muted [&:lang(bn)]:text-[15px]">{a.topics}</p>
        <ul className="flex flex-wrap gap-1.5">
          {sentiment.topics.map((topic) => (
            <li
              key={topic.en}
              className="inline-flex min-h-8 items-center rounded-full border border-marigold-700/50 bg-marigold/20 px-3 text-[14px] leading-tight font-semibold text-ink [&:lang(bn)]:text-[15px]"
            >
              {pick(topic)}
            </li>
          ))}
        </ul>
      </div>

      <p className="flex items-center gap-2 border-t border-tin-300 pt-2.5 text-[14px] leading-snug font-bold text-sky-700 [&:lang(bn)]:text-[15px]">
        <UsersRound aria-hidden className="size-[18px] shrink-0" strokeWidth={2.3} />
        {a.human}
      </p>
    </div>
  )
}

function Transfer({ ms }: { ms: number }) {
  const { t } = useLang()
  return (
    <div className="grid gap-2 rounded-xl border border-dashed border-pink/50 bg-pink/5 px-3 py-2.5">
      <p className={`${smallText} flex items-center gap-2 font-bold text-pink-700`}>
        <PhoneForwarded aria-hidden className="size-[18px] shrink-0" strokeWidth={2.3} />
        {t.ivr.lines.transfer}
      </p>
      <WaitBar ms={ms} tone="green" />
    </div>
  )
}
