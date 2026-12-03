'use client'

import { useEffect, useState, type CSSProperties } from 'react'
import { Check, CircleCheck, Clock, LoaderCircle, PhoneCall, Send, ShieldAlert, Star, UserX, UsersRound } from 'lucide-react'
import { Rating, SectionTitle, bodyText, dateLabel, smallText } from '@/components/features/booking/parts'
import { fill } from '@/components/features/landing/parts'
import { WaitBar } from '@/components/features/verify/parts'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { Sheet } from '@/components/ui/Sheet'
import type { FlaggedReview, Review, Worker } from '@/data'
import { useLang } from '@/i18n/LanguageProvider'

const SEND_MS = 900
const CASE_ID = 'AP-1124'

function Stars({ n }: { n: number }) {
  const { t, fmt } = useLang()
  return (
    <span role="img" aria-label={fill(t.score.reviews.stars, { n: fmt.num(n) })} className="inline-flex gap-0.5">
      {[1, 2, 3, 4, 5].map((i) => (
        <Star key={i} aria-hidden className={`size-4 ${i <= n ? 'fill-marigold text-marigold-600' : 'text-tin-300'}`} strokeWidth={2} />
      ))}
    </span>
  )
}

type Props = {
  worker: Worker
  reviews: Review[]
  flagged: FlaggedReview
  appealed: boolean
  onAppealed: () => void
}

/** Household reviews, and the one the AI flagged: a person checks it, and she can appeal. */
export function Reviews({ worker, reviews, flagged, appealed, onAppealed }: Props) {
  const { t, lang, pick } = useLang()
  const r = t.score.reviews
  const [open, setOpen] = useState(false)

  return (
    <section aria-labelledby="reviews-title" className="grid gap-3">
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
        <SectionTitle id="reviews-title">{r.title}</SectionTitle>
        <Rating worker={worker} className="text-[15px] [&:lang(bn)]:text-[16px]" />
      </div>

      <article
        data-testid="flagged-review"
        aria-labelledby="flag-title"
        className="grid gap-3 overflow-hidden rounded-2xl border-2 border-sky-700/45 bg-tin-50 shadow-card"
      >
        <div className="flex items-start gap-3 bg-sky/12 px-4 pt-3.5 pb-3">
          <span aria-hidden className="inline-flex size-10 shrink-0 items-center justify-center rounded-full bg-sky-700 text-tin-50">
            <ShieldAlert className="size-5" strokeWidth={2.3} />
          </span>
          <p id="flag-title" className="pt-0.5 text-[16px] leading-snug font-bold text-sky-900 [&:lang(bn)]:text-[17px]">
            {r.flag.title}
          </p>
        </div>
        <div className="grid gap-2 px-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <Stars n={flagged.rating} />
            <span className={`${smallText} tabular text-ink-muted`}>
              {pick(flagged.author)} · {dateLabel(flagged.date, lang)}
            </span>
          </div>
          <blockquote className={`${bodyText} text-ink-muted`}>“{pick(flagged.text)}”</blockquote>
          <p className={`${smallText} text-ink`}>
            <span className="font-bold">{r.flag.why}</span> {pick(flagged.reason)}
          </p>
        </div>
        <div className="grid gap-2.5 border-t border-tin-200 px-4 pt-3 pb-4">
          <p className={`${smallText} flex items-center gap-2 font-semibold text-sky-700`}>
            <UsersRound aria-hidden className="size-[18px] shrink-0" />
            {r.flag.status}
          </p>
          <div role="status" className="empty:hidden">
            {appealed ? (
              <p className={`${smallText} flex items-start gap-2 rounded-xl border border-ok/30 bg-ok/10 px-3 py-2.5 font-semibold text-ok-700`}>
                <CircleCheck aria-hidden className="mt-0.5 size-[18px] shrink-0" />
                {r.flag.appealed}
              </p>
            ) : null}
          </div>
          {appealed ? null : (
            <Button variant="secondary" className="w-full" onClick={() => setOpen(true)}>
              <Send aria-hidden />
              {r.flag.appeal}
            </Button>
          )}
        </div>
      </article>

      <Card pad="none" as="ul" className="grid">
        {reviews.map((rev) => (
          <li key={rev.date} className="grid gap-1.5 border-t border-tin-200 px-4 py-3.5 first:border-t-0">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <Stars n={rev.rating} />
              <span className={`${smallText} tabular text-ink-muted`}>
                {pick(rev.author)} · {dateLabel(rev.date, lang)}
              </span>
            </div>
            <p className={`${bodyText} text-ink`}>“{pick(rev.text)}”</p>
          </li>
        ))}
      </Card>

      <AppealSheet open={open} onOpenChange={setOpen} onSent={onAppealed} />
    </section>
  )
}

type Reason = 'time' | 'notMine' | 'call'
const REASONS: { id: Reason; icon: typeof Clock }[] = [
  { id: 'time', icon: Clock },
  { id: 'notMine', icon: UserX },
  { id: 'call', icon: PhoneCall },
]

/** Appeal: one big choice for the reason, send, then the confirmation with a case number. */
function AppealSheet({ open, onOpenChange, onSent }: { open: boolean; onOpenChange: (o: boolean) => void; onSent: () => void }) {
  const { t, lang } = useLang()
  const a = t.score.appeal
  const [reason, setReason] = useState<Reason | null>(null)
  const [phase, setPhase] = useState<'choose' | 'sending' | 'sent'>('choose')

  useEffect(() => {
    if (phase !== 'sending') return
    const id = window.setTimeout(() => setPhase('sent'), SEND_MS)
    return () => window.clearTimeout(id)
  }, [phase])

  const close = (o: boolean) => {
    if (phase === 'sending') return
    if (!o && phase === 'sent') onSent()
    onOpenChange(o)
  }

  return (
    <Sheet open={open} onOpenChange={close} title={a.title} description={phase === 'sent' ? undefined : a.body}>
      {phase === 'sent' ? (
        <div className="grid justify-items-center gap-2.5 pt-2 pb-3 text-center">
          <span
            data-reveal
            aria-hidden
            className="badge-pop inline-flex size-16 items-center justify-center rounded-full border-[3px] border-ink bg-ok text-tin-50 shadow-[0_3px_0_color-mix(in_srgb,var(--color-ink)_35%,transparent)]"
            style={{ '--reveal-delay': '20ms' } as CSSProperties}
          >
            <Check className="size-8" strokeWidth={3} />
          </span>
          <p role="status" className="text-[1.35rem] leading-snug font-bold text-ok-700 [&:lang(bn)]:text-[1.45rem]">
            {a.doneTitle}
          </p>
          <p className={`${bodyText} max-w-[34ch] text-ink`}>{a.doneBody}</p>
          <p className={`${smallText} tabular font-semibold text-ink-muted`} lang={lang}>
            {fill(a.caseNo, { id: CASE_ID })}
          </p>
          <Button size="lg" className="mt-2 w-full" onClick={() => close(false)}>
            {a.close}
          </Button>
        </div>
      ) : (
        <div className="grid gap-4 pb-2">
          <fieldset disabled={phase === 'sending'} className="grid gap-2">
            <legend className="mb-2 text-[15px] font-semibold text-ink [&:lang(bn)]:text-[16px]">{a.legend}</legend>
            {REASONS.map(({ id, icon: Icon }) => {
              const on = reason === id
              return (
                <label
                  key={id}
                  className={`press relative flex min-h-16 cursor-pointer items-center gap-3 rounded-2xl border-2 px-3 py-2.5 has-[:disabled]:cursor-not-allowed has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-ink ${
                    on ? 'border-green-700 bg-green-700/6' : 'border-tin-300 bg-tin-50 hover:border-green-700/50'
                  }`}
                >
                  <input
                    type="radio"
                    name="appeal-reason"
                    value={id}
                    checked={on}
                    onChange={() => setReason(id)}
                    className="absolute inset-0 z-10 m-0 cursor-pointer appearance-none rounded-2xl outline-none disabled:cursor-not-allowed"
                  />
                  <span aria-hidden className={`inline-flex size-10 shrink-0 items-center justify-center rounded-xl ${on ? 'bg-green-700 text-tin-50' : 'bg-tin-200 text-green-700'}`}>
                    <Icon className="size-5" strokeWidth={2.2} />
                  </span>
                  <span className="flex-1 text-[16px] leading-snug font-semibold [&:lang(bn)]:text-[17px]">{a.reasons[id]}</span>
                  <span
                    aria-hidden
                    className={`inline-flex size-6 shrink-0 items-center justify-center rounded-full border-2 transition-colors duration-150 ease-out ${
                      on ? 'border-green-700 bg-green-700 text-tin-50' : 'border-ink-muted/50 bg-tin-50'
                    }`}
                  >
                    {on ? <Check className="size-4" strokeWidth={3} /> : null}
                  </span>
                </label>
              )
            })}
          </fieldset>
          <div className="grid gap-2">
            <Button size="lg" className="w-full" disabled={!reason || phase === 'sending'} onClick={() => setPhase('sending')}>
              {phase === 'sending' ? <LoaderCircle aria-hidden className="animate-spin" /> : <Send aria-hidden />}
              {phase === 'sending' ? a.sending : a.send}
            </Button>
            {phase === 'sending' ? <WaitBar ms={SEND_MS} tone="green" /> : null}
          </div>
        </div>
      )}
    </Sheet>
  )
}
