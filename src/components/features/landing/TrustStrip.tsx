'use client'

import { getImpact, getWorkers } from '@/data'
import { useLang } from '@/i18n/LanguageProvider'
import { digits, wrap } from './parts'

const IMPACT = getImpact()
const WORKERS = getWorkers()
const VERIFIED = IMPACT.sdgs.find((b) => b.goal === 16)!.metrics[0].value
const RATING = WORKERS.reduce((sum, w) => sum + w.rating, 0) / WORKERS.length

function Rivet() {
  return (
    <span
      aria-hidden
      className="block size-3 shrink-0 rounded-full border border-ink/60 bg-[radial-gradient(circle_at_35%_30%,var(--color-tin-50)_0%,var(--color-tin-300)_45%,var(--color-ink-muted)_100%)]"
    />
  )
}

/** Demo pilot numbers painted on a marigold tin sign, riveted like the licence plate. */
export function TrustStrip() {
  const { t, lang, fmt } = useLang()
  const s = t.landing.trust
  const items = [
    { value: fmt.num(VERIFIED), label: s.verified },
    { value: fmt.num(IMPACT.business.subscriptions.value), label: s.families },
    { value: digits(RATING.toFixed(1), lang), label: s.rating },
    { value: fmt.pct(IMPACT.business.commissionPct.value / 100), label: s.commission },
  ]
  const numberFace = lang === 'bn' ? 'font-display-bn text-[2.6rem] leading-[1.25]' : 'font-display-en text-[2.3rem] leading-[1.1]'

  return (
    <section aria-labelledby="trust-title" className={wrap}>
      <h2 id="trust-title" className="sr-only">
        {s.label}
      </h2>
      <div className="rounded-[8px] border-2 border-ink bg-marigold p-[3px] text-ink shadow-raised">
        <div className="relative rounded-[5px] border border-ink/70 px-5 py-5 sm:px-8 sm:py-6">
          <div className="absolute top-2.5 left-2.5 hidden sm:block">
            <Rivet />
          </div>
          <div className="absolute top-2.5 right-2.5 hidden sm:block">
            <Rivet />
          </div>
          <ul className="grid grid-cols-2 gap-x-6 gap-y-5 lg:grid-cols-4 lg:gap-0 lg:divide-x-4 lg:divide-double lg:divide-ink/35">
            {items.map((it) => (
              <li key={it.label} className="grid content-start gap-1 lg:px-6 lg:first:pl-2 lg:last:pr-2">
                <span className={`tabular font-normal ${numberFace}`}>{it.value}</span>
                <span className="text-[14.5px] [&:lang(bn)]:text-[15.5px] leading-snug font-semibold">{it.label}</span>
              </li>
            ))}
          </ul>
          <p className="mt-4 border-t border-dashed border-ink/35 pt-3 text-[13.5px] [&:lang(bn)]:text-[14.5px] leading-snug font-semibold text-ink/80">
            {t.landing.demoData}
          </p>
        </div>
      </div>
    </section>
  )
}
