'use client'

import { useState } from 'react'
import { ArrowLeftRight, CircleCheck, Send, Star } from 'lucide-react'
import { SectionTitle, legendClass, smallText } from '@/components/features/booking/parts'
import { fill, possessive } from '@/components/features/landing/parts'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { Field, inputClass } from '@/components/ui/Field'
import { useLang } from '@/i18n/LanguageProvider'

/** The month's review of the worker (stars and words), and the note that reviews go both ways. */
export function MonthlyReview({ name, month }: { name: string; month: string }) {
  const { t, lang, fmt } = useLang()
  const r = t.attendance.review
  const [stars, setStars] = useState(0)
  const [text, setText] = useState('')
  const [sent, setSent] = useState(false)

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
            if (stars > 0) setSent(true)
          }}
        >
          <fieldset disabled={sent}>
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
          <Field label={r.text}>
            <textarea rows={3} value={text} disabled={sent} onChange={(e) => setText(e.target.value)} placeholder={r.placeholder} className={`${inputClass} resize-y`} />
          </Field>
          {sent ? (
            <p role="status" className={`${smallText} flex items-center gap-2 rounded-xl border border-ok/30 bg-ok/10 px-3 py-2.5 font-semibold text-ok-700`}>
              <CircleCheck aria-hidden className="size-[18px] shrink-0" />
              {fill(r.done, { name })}
            </p>
          ) : (
            <Button type="submit" variant="secondary" disabled={stars === 0} className="justify-self-start">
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
