'use client'

import Link from 'next/link'
import { ArrowRight, Baby, CookingPot, HeartPulse, House, Zap, type LucideIcon } from 'lucide-react'
import { DisplayText } from '@/components/brand/DisplayText'
import { getServices } from '@/data'
import { useLang } from '@/i18n/LanguageProvider'
import { wrap } from './parts'

const SERVICES = getServices()

const ICONS: Record<string, LucideIcon> = { Home: House, CookingPot, Baby, HeartPulse, Zap }

// Rickshaw paint, one roundel colour per service; icon colours keep 3:1 or better on each.
const PAINT = [
  'bg-marigold text-ink',
  'bg-pink text-tin-50',
  'bg-sky text-ink',
  'bg-green-700 text-tin-50',
  'bg-ink text-marigold',
]

export function ServiceCards() {
  const { t, pick, lang } = useLang()
  const s = t.landing.services
  return (
    <section aria-labelledby="services-title" className="bg-tin py-20 md:py-28">
      <div className={`${wrap} grid gap-10 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-16`}>
        <div className="grid content-start gap-4 lg:sticky lg:top-28">
          <DisplayText
            as="h2"
            id="services-title"
            className={`${lang === 'bn' ? 'text-[2.4rem] md:text-[3rem]' : 'text-[2.1rem] md:text-[2.7rem]'} text-green-700`}
          >
            {s.title}
          </DisplayText>
          <p className="max-w-[42ch] text-[1.05rem] leading-relaxed text-ink-muted md:text-lg">{s.lede}</p>
        </div>

        <ul className="border-t-4 border-double border-green-700/45">
          {SERVICES.map((svc, i) => {
            const Icon = ICONS[svc.icon] ?? House
            return (
              <li key={svc.id} className="border-b-4 border-double border-green-700/45">
                <Link
                  href={`/app/book?service=${svc.id}`}
                  className="press group grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-4 rounded-xl px-2 py-4 no-underline transition-colors duration-200 ease-out hover:bg-tin-200/80 sm:gap-5 sm:px-3 sm:py-5"
                >
                  <span
                    aria-hidden
                    className={`inline-flex size-12 items-center justify-center rounded-full shadow-[inset_0_0_0_2px_rgb(19_32_27/0.12)] sm:size-14 ${PAINT[i % PAINT.length]}`}
                  >
                    <Icon className="size-6 sm:size-7" strokeWidth={1.8} />
                  </span>
                  <span className="grid min-w-0 gap-0.5">
                    <span className="text-[1.1rem] leading-snug font-bold text-ink sm:text-[1.3rem]">{pick(svc.name)}</span>
                    <span className="text-[15px] leading-snug text-ink-muted">{pick(svc.tasks)}</span>
                  </span>
                  <span
                    aria-hidden
                    className="inline-flex size-11 items-center justify-center rounded-full border border-green-700/30 text-green-700 transition-[transform,background-color,color] duration-200 ease-out group-hover:translate-x-1 group-hover:bg-green-700 group-hover:text-tin"
                  >
                    <ArrowRight className="size-5" />
                  </span>
                </Link>
              </li>
            )
          })}
        </ul>
      </div>
    </section>
  )
}
