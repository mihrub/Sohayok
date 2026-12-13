'use client'

import { Rosette } from '@/components/brand/Ornament'
import { digits, fill } from '@/components/features/landing/parts'
import { useLang } from '@/i18n/LanguageProvider'
import type { PoliceFormView } from '@/types/api'

type Props = {
  /** Filled in by the API from her verified records. */
  form: PoliceFormView
  /** Years of experience, from her profile. */
  experience: number
}

/**
 * A pre-filled police registration form, drawn as a paper document. It is a
 * helper document for the worker, stamped as not an official submission.
 * `data-print-area` makes it the only thing on the page when printed.
 */
export function PoliceForm({ form, experience }: Props) {
  const { t, pick, fmt, lang } = useLang()
  const p = t.verify.police
  const contact = form.emergencyContact
    ? `${form.emergencyContact.name} (${form.emergencyContact.relation}), ${digits(form.emergencyContact.phoneMasked, lang).replace(/-/g, '\u2011')}`
    : p.noContact
  const rows: [string, string][] = [
    [p.fields.name, pick(form.name)],
    [p.fields.father, pick(form.father)],
    [p.fields.age, fill(p.years, { n: fmt.num(form.age) })],
    [p.fields.nid, `${pick(form.nid)} · ${p.nidNote}`],
    [p.fields.area, pick(form.area)],
    [p.fields.contact, contact],
    [p.fields.work, form.services.map((s) => pick(s)).join(', ')],
    [p.fields.experience, fill(p.years, { n: fmt.num(experience) })],
    [p.fields.badge, form.badge ? fill(t.verify.badgeName, { badge: t.verify.badges[form.badge] }) : '—'],
    [p.fields.employer, p.employerValue],
  ]

  return (
    <article
      data-print-area
      aria-labelledby="police-doc-title"
      className="relative overflow-hidden rounded-[6px] border border-ink/30 bg-tin-50 text-ink shadow-raised"
    >
      <header className="border-b-[3px] border-double border-ink/55 px-4 pt-4 pb-3.5">
        <div className="flex items-start justify-between gap-3">
          <div className="grid min-w-0 gap-0.5">
            <h2 id="police-doc-title" className="text-[1.15rem] leading-snug font-bold [&:lang(bn)]:text-[1.2rem]">
              {p.docTitle}
            </h2>
            <p className="text-[13.5px] leading-snug text-ink-muted [&:lang(bn)]:text-[14.5px]">{p.docSub}</p>
          </div>
          <Rosette tone="tin" className="size-9 shrink-0" />
        </div>
        <p className="mt-3 inline-flex -rotate-2 items-center rounded-[4px] border-2 border-alert-700 px-2.5 py-1 text-[13.5px] leading-snug font-bold text-alert-700 [&:lang(bn)]:text-[14.5px]">
          {p.stamp}
        </p>
      </header>

      <dl className="px-4">
        {rows.map(([label, value]) => (
          <div key={label} className="grid grid-cols-[7.25rem_minmax(0,1fr)] gap-3 border-b border-dashed border-ink/20 py-2.5 last:border-b-0">
            <dt className="text-[13.5px] leading-snug font-semibold text-ink-muted [&:lang(bn)]:text-[14.5px]">{label}</dt>
            <dd className="tabular text-[15px] leading-snug font-semibold [&:lang(bn)]:text-[16px]">{value}</dd>
          </div>
        ))}
      </dl>

      <div className="grid grid-cols-2 gap-5 px-4 pt-7 pb-4">
        {[p.signWorker, p.signEmployer].map((s) => (
          <div key={s}>
            <div className="h-9 border-b border-ink/60" />
            <p className="mt-1 text-[13px] leading-snug text-ink-muted [&:lang(bn)]:text-[14px]">{s}</p>
          </div>
        ))}
      </div>
    </article>
  )
}
