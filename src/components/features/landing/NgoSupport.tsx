'use client'

import { BookOpenCheck, HeartPulse, Landmark, Scale, Sprout, type LucideIcon } from 'lucide-react'
import { useLang } from '@/i18n/LanguageProvider'
import { Band, Headline, MUTED, Rows, gutter } from '@/components/features/marketing/ui'
import { Tag } from './parts'

const ICONS: Record<string, LucideIcon> = { legal: Scale, skills: BookOpenCheck, health: HeartPulse, women: Sprout, labour: Landmark }

/** The kinds of organisations Shohayok plans to work with: a plan, named as one, with no partner claimed. */
export function NgoSupport() {
  const { t } = useLang()
  const n = t.landing.ngos

  return (
    <Band tone="paper" aria-labelledby="ngos-title">
      <div className={`${gutter} grid gap-x-[13%] gap-y-12 lg:grid-cols-[0.95fr_1.05fr]`}>
        <div className="grid content-start justify-items-start gap-6">
          <Headline id="ngos-title" text={n.title} tone="paper" className="max-w-[13ch] [&:lang(bn)]:max-w-[14ch]" />
          <p className={`max-w-[34rem] text-[clamp(17px,1.4vw,20px)] leading-[1.55] ${MUTED.paper}`}>{n.lede}</p>
          <Tag>{n.tag}</Tag>
        </div>

        <Rows
          tone="paper"
          className="lg:mt-[68px]"
          items={n.items.map((item) => ({ icon: ICONS[item.code], title: item.name, body: item.focus }))}
        />
      </div>
    </Band>
  )
}
