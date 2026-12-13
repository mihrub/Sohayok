'use client'

import { useId, useState, type FormEvent, type Ref } from 'react'
import { Banknote, Check, House, LoaderCircle, MessageCircleMore, ShieldAlert, Send, type LucideIcon } from 'lucide-react'
import { fill } from '@/components/features/landing/parts'
import { Button } from '@/components/ui/Button'
import { inputClass } from '@/components/ui/Field'
import { useLang } from '@/i18n/LanguageProvider'

export type GrievanceType = 'unpaid' | 'abuse' | 'unsafe' | 'other'
const TYPES: { id: GrievanceType; icon: LucideIcon }[] = [
  { id: 'unpaid', icon: Banknote },
  { id: 'abuse', icon: ShieldAlert },
  { id: 'unsafe', icon: House },
  { id: 'other', icon: MessageCircleMore },
]

type Props = {
  type: GrievanceType | null
  onType: (t: GrievanceType) => void
  /** Sends the complaint; resolves with why it failed, or null once it is open. */
  onSubmit: (v: { type: GrievanceType; details: string; anonymous: boolean }) => Promise<string | null>
  headingRef?: Ref<HTMLHeadingElement>
}

/** Report a problem: what kind (four big choices), a few words if she wants, and an anonymous switch. */
export function GrievanceForm({ type, onType, onSubmit, headingRef }: Props) {
  const { t } = useLang()
  const f = t.support.form
  const [details, setDetails] = useState('')
  const [anonymous, setAnonymous] = useState(false)
  const [error, setError] = useState(false)
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState<string | null>(null)
  const id = useId()

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (busy) return
    if (!type) {
      setError(true)
      document.querySelector<HTMLInputElement>(`input[name="${id}-type"]`)?.focus()
      return
    }
    setBusy(true)
    setFailed(null)
    const why = await onSubmit({ type, details: details.trim(), anonymous })
    setBusy(false)
    if (why) return setFailed(why)
    setDetails('')
    setAnonymous(false)
    setError(false)
  }

  return (
    <section id="report" aria-labelledby={`${id}-title`} className="scroll-mt-24 rounded-2xl border border-tin-300 bg-tin-50 p-4 shadow-card">
      <h2 ref={headingRef} tabIndex={-1} id={`${id}-title`} className="text-[17px] leading-snug font-bold outline-none [&:lang(bn)]:text-[18px]">
        {f.title}
      </h2>
      <p className="mt-0.5 text-[14.5px] leading-snug text-ink-muted [&:lang(bn)]:text-[15.5px]">{f.lede}</p>

      <form noValidate onSubmit={(e) => void submit(e)} className="mt-4 grid gap-5">
        <fieldset aria-describedby={error ? `${id}-error` : undefined}>
          <legend className="mb-2 text-[15px] leading-snug font-semibold [&:lang(bn)]:text-[16px]">{f.type}</legend>
          <div className="grid grid-cols-2 gap-2">
            {TYPES.map(({ id: value, icon: Icon }) => {
              const on = type === value
              return (
                <label
                  key={value}
                  className={`press relative flex min-h-[76px] flex-col items-start justify-center gap-1.5 rounded-xl border px-3 py-2.5 pr-9 has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-ink ${
                    on ? 'border-green-700 bg-green-700/8 shadow-[inset_0_0_0_1px_var(--color-green-700)]' : 'border-tin-300 bg-tin-50'
                  }`}
                >
                  <input
                    type="radio"
                    name={`${id}-type`}
                    value={value}
                    checked={on}
                    onChange={() => {
                      onType(value)
                      setError(false)
                    }}
                    className="absolute inset-0 m-0 cursor-pointer appearance-none rounded-xl"
                  />
                  <Icon aria-hidden className={`size-[22px] ${on ? 'text-green-700' : 'text-ink-muted'}`} />
                  <span className="text-[15px] leading-tight font-semibold [&:lang(bn)]:text-[16px]">{f.types[value]}</span>
                  <span
                    aria-hidden
                    className={`absolute top-2.5 right-2.5 inline-flex size-5 items-center justify-center rounded-full border-2 transition-colors duration-150 ease-out ${
                      on ? 'border-green-700 bg-green-700 text-tin-50' : 'border-ink-muted/50 bg-tin-50'
                    }`}
                  >
                    {on ? <Check className="size-3.5" strokeWidth={3.5} /> : null}
                  </span>
                </label>
              )
            })}
          </div>
          {error ? (
            <p id={`${id}-error`} role="alert" className="mt-2 text-sm font-medium text-alert-700 [&:lang(bn)]:text-[15px]">
              {f.error}
            </p>
          ) : null}
        </fieldset>

        <div className="grid gap-1.5">
          <label htmlFor={`${id}-details`} className="text-[15px] leading-snug font-semibold [&:lang(bn)]:text-[16px]">
            {f.details}
          </label>
          <textarea
            id={`${id}-details`}
            rows={3}
            value={details}
            onChange={(e) => setDetails(e.target.value)}
            aria-describedby={`${id}-details-hint`}
            className={`${inputClass} resize-y`}
          />
          <p id={`${id}-details-hint`} className="text-sm leading-snug text-ink-muted [&:lang(bn)]:text-[15px]">
            {fill(f.detailsHint, { n: t.ivr.number })}
          </p>
        </div>

        <div className="flex items-start justify-between gap-4">
          <div className="grid gap-0.5">
            <span id={`${id}-anon`} className="text-[15px] leading-snug font-semibold [&:lang(bn)]:text-[16px]">
              {f.anon}
            </span>
            <span id={`${id}-anon-hint`} className="text-sm leading-snug text-ink-muted [&:lang(bn)]:text-[15px]">
              {f.anonHint}
            </span>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={anonymous}
            aria-labelledby={`${id}-anon`}
            aria-describedby={`${id}-anon-hint`}
            onClick={() => setAnonymous((a) => !a)}
            className="press relative mt-0.5 inline-flex h-11 w-16 shrink-0 items-center"
          >
            <span
              aria-hidden
              className={`absolute inset-x-0 top-1/2 h-7 -translate-y-1/2 rounded-full border transition-colors duration-200 ease-out ${
                anonymous ? 'border-green-700 bg-green-700' : 'border-tin-300 bg-tin-200'
              }`}
            />
            <span
              aria-hidden
              className={`absolute top-1/2 left-1 size-5 -translate-y-1/2 rounded-full bg-tin-50 shadow-[0_1px_2px_color-mix(in_srgb,var(--color-ink)_30%,transparent)] transition-transform duration-200 ease-out ${
                anonymous ? 'translate-x-[2.25rem]' : ''
              }`}
            />
          </button>
        </div>

        {failed ? (
          <p role="alert" className="text-[15px] leading-snug font-semibold text-alert-700 [&:lang(bn)]:text-[16px]">
            {failed}
          </p>
        ) : null}
        <Button type="submit" size="lg" className="w-full" disabled={busy}>
          {busy ? <LoaderCircle aria-hidden className="animate-spin" /> : <Send aria-hidden />}
          {f.submit}
        </Button>
      </form>
    </section>
  )
}
