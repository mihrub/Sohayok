'use client'

import { BookOpen, Briefcase, HandCoins, HeartPulse, Scale, ShieldCheck, Users, type LucideIcon } from 'lucide-react'
import { useLang } from '@/i18n/LanguageProvider'
import { Headline, MUTED, Rows, gutter, type Tone } from '@/components/features/marketing/ui'
import { Tag } from './parts'

const GOALS = [1, 3, 4, 5, 8, 10, 16] as const
const ICONS: LucideIcon[] = [HandCoins, HeartPulse, BookOpen, Users, Briefcase, Scale, ShieldCheck]

/** The seven SDGs as ruled rows in two columns, each a door into the public dashboard. */
export function ImpactStrip({ tone = 'deep' }: { tone?: Extract<Tone, 'deep' | 'teal'> } = {}) {
  const { t, fmt } = useLang()
  const s = t.landing.impact
  const rows = GOALS.map((goal, i) => ({
    icon: ICONS[i],
    title: (
      <>
        <span className="tabular mr-2 text-lime">
          {s.sdg} {fmt.num(goal)}
        </span>
        {s.goals[i]}
      </>
    ),
    href: '/impact',
  }))
  const half = Math.ceil(rows.length / 2)

  return (
    <section aria-labelledby="impact-title" className={`${gutter} mt-24 grid gap-x-[13%] gap-y-10 md:mt-32 lg:grid-cols-[0.95fr_1.05fr]`}>
      <div className="grid content-start justify-items-start gap-5">
        <Headline id="impact-title" text={s.title} tone={tone} size="small" className="max-w-[14ch]" />
        <p className={`max-w-[30rem] text-[17px] leading-[1.55] ${MUTED[tone]}`}>{s.lede}</p>
        <Tag tone="dark">{t.landing.demoData}</Tag>
      </div>
      <div className="grid gap-x-8 sm:grid-cols-2">
        <Rows tone={tone} items={rows.slice(0, half)} />
        <Rows tone={tone} items={rows.slice(half)} className="max-sm:border-t-0" />
      </div>
    </section>
  )
}
