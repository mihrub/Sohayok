'use client'

import Link from 'next/link'
import { ArrowUpRight } from 'lucide-react'
import { DisplayText } from '@/components/brand/DisplayText'
import { useLang } from '@/i18n/LanguageProvider'
import { Tag, wrap } from './parts'

const GOALS = [1, 3, 4, 5, 8, 10, 16] as const

export function ImpactStrip() {
  const { t, lang, fmt } = useLang()
  const s = t.landing.impact
  return (
    <section aria-labelledby="impact-title" className={`${wrap} mt-20 grid gap-8 md:mt-24 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-16`}>
      <div className="grid content-start gap-3">
        <DisplayText
          as="h2"
          id="impact-title"
          className={`${lang === 'bn' ? 'text-[2.3rem] md:text-[2.8rem]' : 'text-[2rem] md:text-[2.5rem]'} text-marigold`}
        >
          {s.title}
        </DisplayText>
        <p className="max-w-[44ch] text-[1.05rem] leading-relaxed font-medium text-tin/85 md:text-lg">{s.lede}</p>
        <Tag tone="dark" className="justify-self-start">
          {t.landing.demoData}
        </Tag>
      </div>
      <ul className="grid grid-cols-2 content-start gap-2.5 sm:flex sm:flex-wrap sm:gap-3">
        {GOALS.map((goal, i) => (
          <li key={goal}>
            <Link
              href="/impact"
              className="press group flex h-full min-h-14 items-center gap-2.5 rounded-[28px] border-2 border-tin/20 bg-green-800 py-1.5 pr-3 pl-1.5 sm:inline-flex sm:gap-3 sm:pr-5 no-underline transition-[transform,border-color] duration-200 ease-out hover:-translate-y-0.5 hover:border-marigold"
            >
              <span
                aria-hidden
                className="tabular inline-flex size-10 shrink-0 sm:size-11 items-center justify-center rounded-full bg-marigold text-[17px] font-bold text-ink shadow-[inset_0_0_0_2px_var(--color-green-800),inset_0_0_0_3.5px_var(--color-ink)]"
              >
                {fmt.num(goal)}
              </span>
              <span className="min-w-0 text-[15px] leading-snug font-semibold text-tin sm:text-[16px]">
                <span className="sr-only">
                  {s.sdg} {fmt.num(goal)}:{' '}
                </span>
                {s.goals[i]}
              </span>
              <ArrowUpRight
                aria-hidden
                className="hidden size-4 shrink-0 text-tin/50 sm:block transition-[transform,color] duration-200 ease-out group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-marigold"
              />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}
