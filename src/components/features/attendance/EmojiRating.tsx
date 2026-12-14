'use client'

import { useState } from 'react'
import { Angry, CircleCheck, Frown, Laugh, Meh, Smile } from 'lucide-react'
import { toast } from 'sonner'
import { smallText } from '@/components/features/verify/parts'
import { useLang } from '@/i18n/LanguageProvider'
import { api } from '@/lib/api'
import { errorText } from '@/lib/errors'

const FACES = [Angry, Frown, Meh, Smile, Laugh]
/** Selected paint: unhappy in alert red, okay in marigold, happy in ok green. */
const ON = [
  'border-alert bg-alert/12 text-alert-700',
  'border-alert bg-alert/12 text-alert-700',
  'border-marigold-600 bg-marigold/25 text-ink',
  'border-ok bg-ok/12 text-ok-700',
  'border-ok bg-ok/12 text-ok-700',
]

/** Before a choice each face already carries its tone, quietly. */
const TONE = ['text-alert-700', 'text-alert-700', 'text-marigold-700', 'text-ok-700', 'text-ok-700']

type Props = {
  labelledBy: string
  shiftId: string
  /** The rating already given today (1 to 5), if any. */
  initial?: number
}

/** One-tap rating of today's shift: five drawn faces, one choice, saved at once. */
export function EmojiRating({ labelledBy, shiftId, initial }: Props) {
  const { t, lang } = useLang()
  const r = t.attendance.rating
  const [value, setValue] = useState<number | null>(initial ? initial - 1 : null)
  const [saving, setSaving] = useState(false)

  const rate = async (i: number) => {
    const before = value
    setValue(i)
    setSaving(true)
    try {
      await api.post(`/shifts/${encodeURIComponent(shiftId)}/rating`, { rating: i + 1 })
    } catch (err) {
      setValue(before)
      toast.error(errorText(err, t, lang))
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="grid gap-2">
      <div role="group" aria-labelledby={labelledBy} aria-busy={saving} className="grid grid-cols-5 gap-2">
        {FACES.map((Face, i) => {
          const on = value === i
          return (
            <button
              key={i}
              type="button"
              aria-label={r.labels[i]}
              aria-pressed={on}
              disabled={saving}
              onClick={() => rate(i)}
              className={`press flex aspect-square min-h-14 items-center justify-center rounded-2xl border-2 ${
                on ? ON[i] : `border-tin-300 bg-tin-50 ${TONE[i]} hover:border-current ${value !== null ? 'opacity-60' : ''}`
              }`}
            >
              <Face aria-hidden className={`size-8 transition-transform duration-200 ease-out ${on ? 'scale-110' : ''}`} strokeWidth={on ? 2.3 : 1.9} />
            </button>
          )
        })}
      </div>
      <div className="flex justify-between gap-3 px-0.5" aria-hidden>
        <span className="text-[13px] text-ink-muted [&:lang(bn)]:text-[14px]">{r.labels[0]}</span>
        <span className="text-[13px] text-ink-muted [&:lang(bn)]:text-[14px]">{r.labels[4]}</span>
      </div>
      <p role="status" className={`${smallText} min-h-6 font-semibold ${value === null || saving ? 'text-ink-muted' : 'text-ok-700'}`}>
        {value === null || saving ? (
          r.hint
        ) : (
          <span className="inline-flex items-center gap-1.5">
            <CircleCheck aria-hidden className="size-[18px] shrink-0" />
            {r.saved} · {r.labels[value]}
          </span>
        )}
      </p>
    </div>
  )
}
