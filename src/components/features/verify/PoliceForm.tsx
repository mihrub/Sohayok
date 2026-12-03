'use client'

import { Rosette } from '@/components/brand/Ornament'
import { fill } from '@/components/features/landing/parts'
import { getServices, type Badge } from '@/data'
import { useLang } from '@/i18n/LanguageProvider'
import { SUBJECT } from './subject'

const SERVICES = getServices()

type Props = {
  badge: Badge
  /** Already in the current language, e.g. "আব্দুল জব্বার (বাবা), ০১৭XX-XXXXXX". */
  contact: string
}

/**
 * A pre-filled police registration form, drawn as a paper document. It is a
 * helper document for the worker, stamped as not an official submission.
 * `data-print-area` makes it the only thing on the page when printed.
 */
export function PoliceForm({ badge, contact }: Props) {
  const { t, pick, fmt } = useLang()
  const p = t.verify.police
  const w = SUBJECT.worker
  const work = w.services.map((id) => pick(SERVICES.find((s) => s.id === id)!.name)).join(', ')
  const rows: [string, string][] = [
    [p.fields.name, pick(SUBJECT.name)],
    [p.fields.father, pick(SUBJECT.father)],
    [p.fields.dob, pick(SUBJECT.dob)],
    [p.fields.age, fill(p.years, { n: fmt.num(SUBJECT.age) })],
    [p.fields.nid, pick(SUBJECT.nid)],
    [p.fields.address, pick(SUBJECT.address)],
    [p.fields.contact, contact],
    [p.fields.work, work],
    [p.fields.experience, fill(p.years, { n: fmt.num(w.yearsExperience) })],
    [p.fields.badge, `${fill(t.verify.badgeName, { badge: t.verify.badges[badge] })} · ${pick(w.plateId)}`],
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
      <p className="hidden border-t border-tin-300 bg-tin px-4 py-2 text-[12.5px] print:block leading-snug text-ink-muted [&:lang(bn)]:text-[13.5px]">
        {t.common.synthetic}
      </p>
    </article>
  )
}
