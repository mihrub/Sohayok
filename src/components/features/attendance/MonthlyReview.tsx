'use client'

import { useState } from 'react'
import { ArrowLeftRight, CircleCheck, Hourglass, Send, Star } from 'lucide-react'
import { SectionTitle, legendClass, smallText } from '@/components/features/booking/parts'
import { fill, possessive } from '@/components/features/landing/parts'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { Field, inputClass } from '@/components/ui/Field'
import { useLang } from '@/i18n/LanguageProvider'
import { api } from '@/lib/api'
import { errorText } from '@/lib/errors'

/** The API's minimum: a review says at least a little. */
const MIN_TEXT = 3

type Props = {
  name: string
  month: string
  contractKey: string
  /** This month's review is already in. */
  given: boolean
}

/** The month's review of the worker (stars and words), and the note that reviews go both ways. */
export function MonthlyReview({ name, month, contractKey, given }: Props) {
  const { t, lang, fmt } = useLang()
  const r = t.attendance.review
  const [stars, setStars] = useState(0)
  const [text, setText] = useState('')
  const [result, setResult] = useState<'published' | 'under-review' | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const sent = result !== null || given
  const short = text.trim().length < MIN_TEXT

  const submit = async () => {
    if (stars === 0 || short || busy) return
    setBusy(true)
    setError(null)
    try {
      const res = await api.post<{ status: 'published' | 'under-review' }>(`/contracts/${encodeURIComponent(contractKey)}/reviews`, { rating: stars, text: text.trim() })
      setResult(res.status)
    } catch (err) {
      setError(errorText(err, t, lang))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="grid gap-3">
      <Card as="section" aria-labelledby="review-title" className="grid gap-4">
        <div className="grid gap-1">
          <SectionTitle id="review-title">{r.title}</SectionTitle>
          <p className={`${smallText} text-ink-muted`}>{fill(r.body, { of: possessive(name, lang), month })}</p>
        </div>
        <form
          className="grid gap-4"
          onSubmit={(e) => {
            e.preventDefault()
            submit()
          }}
        >
          <fieldset disabled={sent || busy}>
            <legend className={legendClass}>{r.stars}</legend>
            <div className="flex gap-1">
              {[1, 2, 3, 4, 5].map((n) => {
                const on = n <= stars
                return (
                  <label key={n} className="press relative inline-flex size-12 cursor-pointer items-center justify-center rounded-xl has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-ink has-[:disabled]:cursor-default">
                    <input
                      type="radio"
                      name="review-stars"
                      value={n}
                      checked={stars === n}
                      onChange={() => setStars(n)}
                      aria-label={fill(r.star, { n: fmt.num(n) })}
                      className="absolute inset-0 m-0 cursor-pointer appearance-none rounded-xl outline-none disabled:cursor-default"
                    />
                    <Star aria-hidden className={`size-9 transition-colors duration-150 ease-out ${on ? 'fill-marigold text-marigold-600' : 'text-tin-300'}`} strokeWidth={1.8} />
                  </label>
                )
              })}
            </div>
          </fieldset>
          <Field label={r.text} hint={stars > 0 && short && !sent ? r.short : undefined}>
            <textarea
              rows={3}
              value={text}
              disabled={sent || busy}
              maxLength={600}
              onChange={(e) => setText(e.target.value)}
              placeholder={r.placeholder}
              className={`${inputClass} resize-y`}
            />
          </Field>
          {error ? (
            <p role="alert" className={`${smallText} font-semibold text-alert-700`}>
              {error}
            </p>
          ) : null}
          {result === 'under-review' ? (
            <p role="status" className={`${smallText} flex items-center gap-2 rounded-xl border border-sky/45 bg-sky/10 px-3 py-2.5 font-semibold text-sky-700`}>
              <Hourglass aria-hidden className="size-[18px] shrink-0" />
              {r.held}
            </p>
          ) : sent ? (
            <p role="status" className={`${smallText} flex items-center gap-2 rounded-xl border border-ok/30 bg-ok/10 px-3 py-2.5 font-semibold text-ok-700`}>
              <CircleCheck aria-hidden className="size-[18px] shrink-0" />
              {result ? fill(r.done, { name }) : fill(r.given, { month })}
            </p>
          ) : (
            <Button type="submit" variant="secondary" disabled={stars === 0 || short || busy} className="justify-self-start">
              <Send aria-hidden />
              {r.submit}
            </Button>
          )}
        </form>
      </Card>

      <aside className="flex items-start gap-3 rounded-2xl border border-sky/45 bg-sky/10 p-4">
        <span aria-hidden className="inline-flex size-10 shrink-0 items-center justify-center rounded-full bg-sky-700 text-tin-50">
          <ArrowLeftRight className="size-5" />
        </span>
        <div className="grid gap-0.5">
          <p className="text-[16px] leading-snug font-bold text-sky-700 [&:lang(bn)]:text-[17px]">{r.twoWay.title}</p>
          <p className={`${smallText} text-ink`}>{fill(r.twoWay.body, { name })}</p>
        </div>
      </aside>
    </div>
  )
}
