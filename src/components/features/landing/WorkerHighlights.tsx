'use client'

import Image from 'next/image'
import { useLang } from '@/i18n/LanguageProvider'
import { Band, Headline, MUTED, gutter } from '@/components/features/marketing/ui'
import { Tag } from './parts'

const SHOTS = [
  '/images/highlights/step-1-arrival.jpg',
  '/images/highlights/step-2-cleaning.jpg',
  '/images/highlights/step-3-cooking.jpg',
  '/images/highlights/step-4-baby-care.jpg',
  '/images/highlights/step-5-elderly-care.jpg',
  '/images/highlights/step-6-payment.jpg',
] as const

// Two rows of 5 + 4 + 3 and 3 + 4 + 5 columns: the day opens wide and closes wide
const SPANS = ['lg:col-span-5', 'lg:col-span-4', 'lg:col-span-3', 'lg:col-span-3', 'lg:col-span-4', 'lg:col-span-5']

/**
 * A worker's day as a picture sequence, read left to right like the pages of
 * a book: each plate has its step, a bold line and one sentence underneath.
 * The first and last plates are wider, opening and closing the day.
 */
export function WorkerHighlights() {
  const { t, fmt } = useLang()
  const h = t.landing.highlights

  return (
    <Band tone="light" aria-labelledby="highlights-title">
      <div className={gutter}>
        <div className="grid items-end gap-x-[13%] gap-y-6 lg:grid-cols-[0.95fr_1.05fr]">
          <Headline id="highlights-title" text={h.title} tone="light" className="max-w-[13ch] [&:lang(bn)]:max-w-[15ch]" />
          <div className="grid justify-items-start gap-4">
            <p className={`max-w-[34rem] text-[clamp(17px,1.4vw,20px)] leading-[1.55] ${MUTED.light}`}>{h.lede}</p>
            <Tag>{h.aiNote}</Tag>
          </div>
        </div>

        <ol className="mt-14 grid gap-x-6 gap-y-12 sm:grid-cols-2 lg:mt-20 lg:grid-cols-12">
          {SHOTS.map((src, i) => {
            const item = h.items[i]
            return (
              <li key={src} className={`group grid content-start gap-4 ${SPANS[i]}`}>
                <div className="relative aspect-[4/3] overflow-hidden rounded-[6px] bg-paper-deep shadow-card">
                  <Image
                    src={src}
                    alt={item.alt}
                    fill
                    unoptimized
                    sizes="(max-width: 639px) 100vw, (max-width: 1023px) 50vw, 40vw"
                    className="object-cover transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.03]"
                  />
                </div>
                <div className="grid gap-1 border-t border-ink/15 pt-3">
                  <h3 className="text-[19px] leading-snug font-bold tracking-[-0.01em] [&:lang(bn)]:text-[20px]">
                    <span className="tabular mr-1.5 text-rust">{fmt.num(i + 1)}.</span>
                    {item.title}
                  </h3>
                  <p className={`max-w-[42ch] text-[15px] leading-[1.5] [&:lang(bn)]:text-[16px] ${MUTED.light}`}>{item.body}</p>
                </div>
              </li>
            )
          })}
        </ol>
      </div>
    </Band>
  )
}
