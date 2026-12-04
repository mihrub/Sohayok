'use client'

import { useLang } from '@/i18n/LanguageProvider'
import { Band, Headline, gutter } from '@/components/features/marketing/ui'

/** The product promise at full size on a peach band: zero commission, said plainly. */
export function Statement() {
  const { t } = useLang()
  const s = t.landing.statement
  return (
    <Band tone="peach" aria-labelledby="statement-title" pad="py-20 md:py-24 lg:py-[95px]">
      <div className={`${gutter} grid items-center gap-x-[10%] gap-y-10 lg:min-h-[400px] lg:grid-cols-[1fr_0.8fr]`}>
        <Headline id="statement-title" text={s.title} tone="peach" size="statement" className="max-w-[14ch] [&:lang(bn)]:max-w-[16ch]" />
        <div className="max-w-[445px] self-end pb-3.5">
          <p className="text-[clamp(17px,1.4vw,20px)] leading-[1.55]">{s.body}</p>
          <p className="mt-12 flex justify-between gap-3 border-t border-teal-deep/40 pt-4 text-[13px] font-bold uppercase [&:lang(bn)]:text-[14px] [&:lang(bn)]:normal-case">
            <span>{s.left}</span>
            <span className="text-right">{s.right}</span>
          </p>
        </div>
      </div>
    </Band>
  )
}
