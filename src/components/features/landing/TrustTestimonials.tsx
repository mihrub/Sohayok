'use client'

import { useLang } from '@/i18n/LanguageProvider'
import { Headline, MUTED, StickyNote, gutter } from '@/components/features/marketing/ui'

/**
 * One household persona's story, set large in the reading face and labelled
 * as illustrative on a lime note. No customer counts: the survey is still
 * running, so the page claims none.
 */
export function TrustTestimonials() {
  const { t } = useLang()
  const tm = t.landing.testimonials

  return (
    <section aria-labelledby="trust-testimonials-title" className={`${gutter} grid gap-x-[8%] gap-y-12 lg:grid-cols-[0.8fr_1.2fr]`}>
      <div className="grid content-start gap-6">
        <Headline id="trust-testimonials-title" text={tm.title} tone="deep" className="max-w-[11ch]" />
        <p className={`max-w-[30rem] text-[clamp(17px,1.4vw,20px)] leading-[1.55] ${MUTED.deep}`}>{tm.lede}</p>
      </div>

      <figure className="relative border-t border-paper/25 pt-10 lg:mt-[68px]">
        <blockquote className="max-w-[26ch] font-serif text-[clamp(1.75rem,3vw,2.75rem)] leading-[1.2] font-medium text-paper [&:lang(bn)]:max-w-[24ch]">
          “{tm.quote}”
        </blockquote>
        <figcaption className="mt-10 flex flex-wrap items-end justify-between gap-8">
          <span className="grid gap-0.5">
            <span className="text-[18px] font-bold">{tm.name}</span>
            <span className={`text-[14.5px] [&:lang(bn)]:text-[15.5px] ${MUTED.deep}`}>{tm.area}</span>
          </span>
          <StickyNote title={tm.label} tilt={4} className="w-[220px] max-sm:hidden [&_strong]:text-[24px]">
            <p>{tm.persona}</p>
          </StickyNote>
        </figcaption>
        <p className="mt-6 inline-flex rounded-full border border-paper/30 px-3 py-1 text-[13px] font-semibold text-mist sm:hidden">
          {tm.label} · {tm.persona}
        </p>
      </figure>
    </section>
  )
}
