'use client'

import { useId, useState } from 'react'
import { Plus } from 'lucide-react'
import { useLang } from '@/i18n/LanguageProvider'
import { Band, Headline, MUTED, gutter } from '@/components/features/marketing/ui'

/** Questions as ruled rows; the answer opens under its question, left-aligned to read. */
export function FaqSection() {
  const { t } = useLang()
  const f = t.landing.faq
  const [openIndex, setOpenIndex] = useState<number | null>(null)
  const baseId = useId()

  return (
    <Band tone="light" aria-labelledby="faq-title">
      <div className={`${gutter} grid gap-x-[13%] gap-y-12 lg:grid-cols-[0.95fr_1.05fr]`}>
        <div className="grid content-start gap-6 lg:sticky lg:top-32 lg:self-start">
          <Headline id="faq-title" text={f.title} tone="light" className="max-w-[12ch]" />
          <p className={`max-w-[30rem] text-[clamp(17px,1.4vw,20px)] leading-[1.55] ${MUTED.light}`}>{f.lede}</p>
        </div>

        <div className="border-t border-ink/15 lg:mt-[68px]">
          {f.items.map((item, i) => {
            const isOpen = openIndex === i
            const btnId = `${baseId}-btn-${i}`
            const panelId = `${baseId}-panel-${i}`
            return (
              <div key={item.q} className="border-b border-ink/15">
                <h3>
                  <button
                    type="button"
                    id={btnId}
                    aria-expanded={isOpen}
                    aria-controls={panelId}
                    onClick={() => setOpenIndex(isOpen ? null : i)}
                    className="group flex w-full cursor-pointer items-start justify-between gap-6 py-6 text-left text-[18px] leading-snug font-bold tracking-[-0.01em] [&:lang(bn)]:text-[19px]"
                  >
                    <span className="transition-colors duration-200 group-hover:text-rust">{item.q}</span>
                    <span
                      aria-hidden
                      className="mt-0.5 inline-flex size-8 shrink-0 items-center justify-center rounded-full border border-ink/25 transition-[transform,background-color,border-color] duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:border-ink/50 group-aria-expanded:rotate-45 group-aria-expanded:border-transparent group-aria-expanded:bg-lime"
                    >
                      <Plus className="size-4" strokeWidth={2.4} />
                    </span>
                  </button>
                </h3>
                <div
                  id={panelId}
                  role="region"
                  aria-labelledby={btnId}
                  inert={!isOpen}
                  className={`grid transition-[grid-template-rows] duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] ${isOpen ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'}`}
                >
                  <div className="overflow-hidden">
                    <div className={`max-w-[62ch] space-y-2 pr-12 pb-7 text-[16px] leading-[1.6] [&:lang(bn)]:text-[17px] ${MUTED.light}`}>
                      {item.lines.map((line) => (
                        <p key={line}>{line}</p>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      </div>
    </Band>
  )
}
