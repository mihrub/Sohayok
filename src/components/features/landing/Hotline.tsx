'use client'

import { useId, useRef, useState } from 'react'
import { ChevronDown, CircleCheck, PhoneCall } from 'lucide-react'
import { DisplayText } from '@/components/brand/DisplayText'
import { Button } from '@/components/ui/Button'
import { Field, inputClass } from '@/components/ui/Field'
import { isValidPhone, normalizePhone } from '@/components/features/login/phone'
import { useLang } from '@/i18n/LanguageProvider'
import { Tag, digits, fill, wrap } from './parts'

const KEYPAD = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '*', '0', '#']
// The three keys a worker uses, painted the way the hotline means them
const KEY_PAINT: Record<string, string> = {
  '1': 'bg-ok text-tin-50',
  '2': 'bg-marigold text-ink',
  '9': 'bg-alert text-tin-50',
}

function ButtonPhone() {
  const { t, lang } = useLang()
  const h = t.landing.hotline
  return (
    <div
      aria-hidden
      className="w-[168px] shrink-0 rounded-[30px] border-2 border-ink bg-ink p-3 pb-4 shadow-raised sm:w-[184px]"
    >
      <div className="rounded-[10px] border-2 border-green-900 bg-[color-mix(in_srgb,var(--color-sky)_22%,var(--color-tin))] px-2.5 py-2 text-ink">
        <p className="tabular text-[13px] [&:lang(bn)]:text-[14px] leading-tight font-bold tracking-wide">{t.landing.nav.hotline}</p>
        <p className="mt-1 text-[13.5px] [&:lang(bn)]:text-[14.5px] leading-snug font-semibold">{h.screen}</p>
        <p className="tabular mt-1 text-[13px] [&:lang(bn)]:text-[14px] leading-tight text-ink-muted">{digits('00:42', lang)}</p>
      </div>
      <div className="mt-3 grid grid-cols-3 gap-1.5">
        {KEYPAD.map((k) => (
          <span
            key={k}
            className={`tabular flex h-7 items-center justify-center rounded-[9px] text-[13.5px] [&:lang(bn)]:text-[14.5px] font-bold ${KEY_PAINT[k] ?? 'bg-tin/12 text-tin/80'}`}
          >
            {digits(k, lang)}
          </span>
        ))}
      </div>
    </div>
  )
}

export function Hotline() {
  const { t, lang } = useLang()
  const h = t.landing.hotline
  const c = h.callback
  const ids = useId()
  const [phone, setPhone] = useState('')
  const [time, setTime] = useState(0)
  const [invalid, setInvalid] = useState(false)
  const [sent, setSent] = useState<{ phone: string; time: number } | null>(null)
  const statusRef = useRef<HTMLDivElement>(null)
  const legend = [
    { key: '1', label: h.keys[0] },
    { key: '2', label: h.keys[1] },
    { key: '9', label: h.keys[2] },
  ]

  return (
    <section id="hotline" aria-labelledby="hotline-title" className="scroll-mt-16 bg-tin py-20 md:scroll-mt-[72px] md:py-28">
      <div className={`${wrap} grid gap-12 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:gap-16`}>
        <div className="grid content-start gap-8">
          <div className="grid gap-3">
            <DisplayText
              as="h2"
              id="hotline-title"
              className={`${lang === 'bn' ? 'text-[2.3rem] md:text-[2.9rem]' : 'text-[2rem] md:text-[2.6rem]'} text-green-700`}
            >
              {h.title}
            </DisplayText>
            <p className="max-w-[46ch] text-[1.05rem] leading-relaxed text-ink-muted md:text-lg">{h.lede}</p>
          </div>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <span className="inline-flex size-14 items-center justify-center rounded-full bg-green-700 text-marigold shadow-card">
              <PhoneCall aria-hidden className="size-7" />
            </span>
            <p className="tabular text-[3rem] leading-none font-bold tracking-wide text-green-700 md:text-[3.6rem]">
              {t.landing.nav.hotline}
            </p>
            <Tag>{t.landing.nav.hotlineLabel}</Tag>
          </div>

          <div className="flex items-center gap-6 sm:gap-10">
            <ButtonPhone />
            <ul className="grid gap-3">
              {legend.map((l) => (
                <li key={l.key} className="flex items-center gap-3 text-[16px] leading-snug font-semibold">
                  <span
                    aria-hidden
                    className={`tabular inline-flex size-10 shrink-0 items-center justify-center rounded-[11px] text-[17px] font-bold shadow-[0_2px_0_color-mix(in_srgb,var(--color-ink)_35%,transparent)] ${KEY_PAINT[l.key]}`}
                  >
                    {digits(l.key, lang)}
                  </span>
                  <span>
                    <span className="sr-only">{digits(l.key, lang)}: </span>
                    {l.label}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="grid content-start self-start rounded-2xl border border-tin-300 bg-tin-50 p-5 shadow-raised sm:p-7">
          <h3 className="text-[1.35rem] leading-snug font-bold">{c.title}</h3>
          <p className="mt-1.5 text-[15px] leading-relaxed text-ink-muted">{c.lede}</p>

          <div ref={statusRef} role="status" tabIndex={-1} className="outline-none">
            {sent ? (
              <div className="mt-6 grid gap-3 rounded-xl border border-ok/30 bg-ok/10 p-4">
                <p className="flex items-start gap-2.5 text-[17px] leading-snug font-bold text-ok-700">
                  <CircleCheck aria-hidden className="mt-0.5 size-5 shrink-0" />
                  {c.done}
                </p>
                <p className="text-[14.5px] [&:lang(bn)]:text-[15.5px] leading-relaxed text-ink">
                  {fill(c.doneDetail, { time: c.times[sent.time], phone: digits(sent.phone, lang) })}
                </p>
              </div>
            ) : null}
          </div>

          {sent ? (
            <Button variant="ghost" className="mt-3 justify-self-start text-green-700" onClick={() => setSent(null)}>
              {c.again}
            </Button>
          ) : (
            <form
              data-testid="callback-form"
              noValidate
              className="mt-6 grid gap-5"
              onSubmit={(e) => {
                e.preventDefault()
                if (!isValidPhone(phone)) return setInvalid(true)
                setInvalid(false)
                setSent({ phone: normalizePhone(phone), time })
                requestAnimationFrame(() => statusRef.current?.focus())
              }}
            >
              <Field label={c.phone} hint={c.phoneHint} error={invalid ? c.error : undefined}>
                <input
                  type="tel"
                  inputMode="numeric"
                  autoComplete="tel-national"
                  placeholder="01XXXXXXXXX"
                  value={phone}
                  onChange={(e) => {
                    setPhone(e.target.value)
                    if (invalid) setInvalid(false)
                  }}
                  className={`${inputClass} tabular text-lg tracking-wide`}
                />
              </Field>
              <div className="grid gap-1.5">
                <label htmlFor={`${ids}-time`} className="text-[15px] leading-snug font-semibold text-ink">
                  {c.time}
                </label>
                <div className="relative">
                  <select
                    id={`${ids}-time`}
                    value={time}
                    onChange={(e) => setTime(Number(e.target.value))}
                    className={`${inputClass} cursor-pointer appearance-none pr-11`}
                  >
                    {c.times.map((label, i) => (
                      <option key={label} value={i}>
                        {label}
                      </option>
                    ))}
                  </select>
                  <ChevronDown aria-hidden className="pointer-events-none absolute top-1/2 right-3.5 size-5 -translate-y-1/2 text-ink-muted" />
                </div>
              </div>
              <Button type="submit" size="lg" className="w-full">
                <PhoneCall aria-hidden />
                {c.submit}
              </Button>
            </form>
          )}
        </div>
      </div>
    </section>
  )
}
