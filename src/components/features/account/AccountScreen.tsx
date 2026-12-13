'use client'

import { useId, useState } from 'react'
import { useRouter } from 'next/navigation'
import { ChevronDown, CircleCheck, Home, LifeBuoy, Lock, MapPin, Phone, Save, ShieldCheck } from 'lucide-react'
import { toast } from 'sonner'
import { ActionDock, Col, ScreenHeading, SectionTitle, Segmented, dateLabel, screenRoot, smallText } from '@/components/features/booking/parts'
import { digits, fill } from '@/components/features/landing/parts'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { Field, inputClass } from '@/components/ui/Field'
import { getAreas, getPlans } from '@/data'
import type { AreaId } from '@/data'
import { useLang } from '@/i18n/LanguageProvider'
import type { Lang } from '@/i18n/types'
import { api, saveLanguage } from '@/lib/api'
import { errorText } from '@/lib/errors'
import { dhakaDay } from '@/lib/time'
import type { ContractView, HouseholdMe } from '@/types/api'

const AREAS = getAreas()
const PLAN = getPlans()[0]

/** "Tanvir Ahmed" -> "TA". */
function initials(name: string) {
  return name
    .split(/\s+/)
    .filter((w) => w && !w.endsWith('.'))
    .slice(0, 2)
    .map((w) => w[0])
    .join('')
    .toUpperCase()
}

type Props = { me: HouseholdMe; phoneMasked: string; contract: ContractView | null }

/** Household account: verified details, the editable profile, language, subscription; help sits in the dock. */
export function AccountScreen({ me, phoneMasked, contract }: Props) {
  const { t, lang, setLang, pick, fmt } = useLang()
  const a = t.account
  const v = a.verified
  const sub = contract?.subscription?.status === 'active' ? contract.subscription : null

  const rows = [
    { icon: Phone, k: v.phone, value: digits(phoneMasked, lang), how: v.phoneHow, ok: true },
    { icon: MapPin, k: v.area, value: pick(me.area.name), how: null, ok: null },
    { icon: Home, k: v.address, value: me.addressOnFile ? v.onFile : v.missing, how: null, ok: me.addressOnFile },
  ]

  const changeLang = (l: Lang) => {
    setLang(l)
    saveLanguage(l)
  }

  return (
    <div className={`${screenRoot} gap-6`}>
      <ScreenHeading title={a.title} lede={a.lede} />

      <Col>
        <Card as="section" aria-labelledby="verified-title" className="grid gap-4">
          <div className="flex items-start gap-2.5">
            <ShieldCheck aria-hidden className="mt-0.5 size-6 shrink-0 text-ok-700" />
            <div className="grid gap-0.5">
              <h2 id="verified-title" className="text-[17px] leading-snug font-bold text-ok-700 [&:lang(bn)]:text-[18px]">
                {v.title}
              </h2>
              <p className={`${smallText} text-ink`}>{v.body}</p>
            </div>
          </div>

          <div className="flex items-center gap-3.5 border-t border-tin-200 pt-4">
            <span
              aria-hidden
              className="tabular inline-flex size-14 shrink-0 items-center justify-center rounded-full border-2 border-marigold bg-green-700 text-[19px] font-bold tracking-[0.02em] text-tin-50 shadow-[0_2px_0_color-mix(in_srgb,var(--color-ink)_22%,transparent)]"
            >
              {initials(me.name.en || me.name.bn) || '·'}
            </span>
            <p className="min-w-0 text-[19px] leading-snug font-bold [&:lang(bn)]:text-[20px]">{pick(me.name) || a.edit.name}</p>
          </div>

          <dl className="-mb-1 grid border-t border-tin-200">
            {rows.map(({ icon: Icon, k, value, how, ok }) => (
              <div key={k} className="flex items-start gap-3 border-b border-tin-200 py-3 last:border-b-0">
                <Icon aria-hidden className="mt-0.5 size-5 shrink-0 text-green-700" />
                <div className="grid min-w-0 flex-1 gap-0.5">
                  <dt className={`${smallText} text-ink-muted`}>{k}</dt>
                  <dd className="tabular text-[16px] leading-snug font-semibold [&:lang(bn)]:text-[17px]">{value}</dd>
                </div>
                {ok ? (
                  <span className={`${smallText} inline-flex shrink-0 items-center gap-1 pt-0.5 font-semibold text-ok-700`}>
                    {how ? <CircleCheck aria-hidden className="size-[18px]" /> : <Lock aria-hidden className="size-[18px]" />}
                    {how ?? null}
                  </span>
                ) : null}
              </div>
            ))}
          </dl>
        </Card>

        <ProfileForm key={`${lang}|${me.name.bn}|${me.name.en}|${me.area.id}`} me={me} />
      </Col>

      <Col side>
        <Card as="section" aria-labelledby="sub-title" className="grid gap-2.5">
          <SectionTitle id="sub-title">{a.subscription.title}</SectionTitle>
          {sub ? (
            <>
              <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5">
                <p className="text-[16px] font-semibold [&:lang(bn)]:text-[17px]">{pick(PLAN.name)}</p>
                <span className="inline-flex min-h-7 items-center gap-1.5 rounded-full bg-ok px-2.5 text-[13px] font-bold text-tin-50 [&:lang(bn)]:text-[14px]">
                  <CircleCheck aria-hidden className="size-4" strokeWidth={2.5} />
                  {a.subscription.active}
                </span>
              </div>
              {sub.endsAt ? (
                <p className="tabular text-[1.35rem] leading-snug font-bold text-green-700">{fill(a.subscription.until, { date: dateLabel(dhakaDay(sub.endsAt), lang) })}</p>
              ) : null}
              <p className={`${smallText} tabular text-ink-muted`}>
                {fill(a.subscription.price, { n: fmt.taka(sub.pricePerQuarter) })} · {a.subscription.commission}
              </p>
            </>
          ) : (
            <p className={`${smallText} text-ink-muted`}>{a.subscription.none}</p>
          )}
        </Card>

        <section aria-labelledby="lang-title" className="grid gap-2">
          <SectionTitle id="lang-title">{a.language.title}</SectionTitle>
          <p className={`${smallText} text-ink-muted`}>{a.language.body}</p>
          <Segmented<Lang>
            name="account-lang"
            legend={a.language.title}
            hideLegend
            value={lang}
            onChange={changeLang}
            options={(['bn', 'en'] as const).map((l) => ({ value: l, label: t.common.toggle[l] }))}
          />
        </section>

        <p className={`${smallText} text-ink-muted`}>{a.help.body}</p>
      </Col>

      <ActionDock>
        <Button href="/support" size="lg" className="w-full">
          <LifeBuoy aria-hidden />
          {a.help.link}
        </Button>
      </ActionDock>
    </div>
  )
}

/** Name, area and address. The address goes in encrypted and never comes back out. */
function ProfileForm({ me }: { me: HouseholdMe }) {
  const { t, lang, pick } = useLang()
  const e = t.account.edit
  const router = useRouter()
  const areaId = useId()
  // The name is kept in both scripts. The field edits the one on screen and leaves the other
  // spelling alone; a name with no spelling yet in the other script takes this one.
  const [name, setName] = useState(pick(me.name) || me.name.bn || me.name.en)
  const [area, setArea] = useState<AreaId>(me.area.id)
  const [address, setAddress] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const trimmed = name.trim()
  const addressText = address.trim()
  const addressShort = addressText.length > 0 && addressText.length < 5

  const save = async () => {
    if (!trimmed || addressShort || busy) return
    setBusy(true)
    setError(null)
    try {
      const other = lang === 'bn' ? me.name.en : me.name.bn
      const names = trimmed === pick(me.name) ? {} : lang === 'bn' ? { nameBn: trimmed, ...(other ? {} : { nameEn: trimmed }) } : { nameEn: trimmed, ...(other ? {} : { nameBn: trimmed }) }
      await api.patch('/household/me', { ...names, area, ...(addressText ? { address: addressText } : {}) })
      setAddress('')
      toast.success(e.saved)
      router.refresh()
    } catch (err) {
      setError(errorText(err, t, lang))
    } finally {
      setBusy(false)
    }
  }

  return (
    <Card as="section" aria-labelledby="edit-title" className="grid gap-4">
      <SectionTitle id="edit-title">{e.title}</SectionTitle>
      <form
        className="grid gap-4"
        onSubmit={(ev) => {
          ev.preventDefault()
          save()
        }}
      >
        <Field label={e.name}>
          <input value={name} onChange={(ev) => setName(ev.target.value)} maxLength={80} autoComplete="name" required className={inputClass} />
        </Field>
        <div className="grid gap-1.5">
          <label htmlFor={areaId} className="text-[15px] leading-snug font-semibold text-ink">
            {e.area}
          </label>
          <div className="relative">
            <select id={areaId} value={area} onChange={(ev) => setArea(ev.target.value as AreaId)} className={`${inputClass} cursor-pointer appearance-none pr-11`}>
              {AREAS.map((x) => (
                <option key={x.id} value={x.id}>
                  {pick(x.name)}
                </option>
              ))}
            </select>
            <ChevronDown aria-hidden className="pointer-events-none absolute top-1/2 right-3.5 size-5 -translate-y-1/2 text-ink-muted" />
          </div>
        </div>
        <Field label={e.address} hint={e.addressHint}>
          <textarea rows={2} value={address} onChange={(ev) => setAddress(ev.target.value)} maxLength={200} autoComplete="street-address" className={`${inputClass} resize-y`} />
        </Field>
        {error ? (
          <p role="alert" className={`${smallText} font-semibold text-alert-700`}>
            {error}
          </p>
        ) : null}
        <Button type="submit" variant="secondary" disabled={!trimmed || addressShort || busy} className="justify-self-start">
          <Save aria-hidden />
          {e.save}
        </Button>
      </form>
    </Card>
  )
}
