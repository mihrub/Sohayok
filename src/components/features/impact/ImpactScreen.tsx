'use client'

import { DisplayText } from '@/components/brand/DisplayText'
import { PanelBorder } from '@/components/brand/PanelBorder'
import { ArrowDown } from 'lucide-react'
import { PillDock } from '@/components/features/admin/parts'
import { Tag } from '@/components/features/landing/parts'
import { Button } from '@/components/ui/Button'
import { getPlans, type Impact, type SdgBlock, type SdgGoal } from '@/data'
import { useLang } from '@/i18n/LanguageProvider'
import { BusinessStrip } from './BusinessStrip'
import { ModelExplainer } from './ModelExplainer'
import { SdgGroup } from './SdgGroup'

const PLAN = getPlans()[0]

/** Decent work leads; the wide groups (four and three numbers) span the full row. */
const ORDER: SdgGoal[] = [8, 5, 4, '1-3', 10, 16]
const WIDE: SdgGoal[] = [8, '1-3']

/** The public SDG dashboard: a painted header, the business numbers, six goal groups, and how the subscription pays for it. */
/** The live numbers, and whether any of them come from the labelled synthetic seed. */
export type ImpactData = Impact & { synthetic: boolean; households: number }

export function ImpactScreen({ data }: { data: ImpactData }) {
  const { t, lang } = useLang()
  const i = t.impact
  const cut = i.title.indexOf(' (')
  // "(demo data)" is said only while seeded rows are counted.
  const [main, note] = cut > 0 ? [i.title.slice(0, cut), data.synthetic ? i.title.slice(cut + 1) : ''] : [i.title, '']
  const groups = ORDER.map((g) => data.sdgs.find((s) => s.goal === g)).filter((s): s is SdgBlock => Boolean(s))

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-10 md:gap-12">
      <PanelBorder tone="green">
        <div className="grid gap-3">
          <h1 className="text-marigold">
            <DisplayText className={`block ${lang === 'bn' ? 'text-[2.5rem] md:text-[3.3rem]' : 'text-[2.15rem] md:text-[3rem]'}`}>
              {main}
            </DisplayText>{' '}
            <span className="mt-1 block text-[1.05rem] leading-snug font-semibold text-tin/90 md:text-[1.2rem]">{note}</span>
          </h1>
          <p className="max-w-[60ch] text-[16px] leading-relaxed text-tin/90 md:text-[17px] [&:lang(bn)]:text-[17px] md:[&:lang(bn)]:text-[18px]">
            {data.synthetic ? i.lede : i.ledeLive}
          </p>
          <p className="flex items-center gap-2 text-[14px] font-semibold text-tin/85 [&:lang(bn)]:text-[15px]">
            <span aria-hidden className="size-2 rounded-full bg-marigold" />
            {i.updated}
          </p>
        </div>
      </PanelBorder>

      <BusinessStrip business={data.business} />

      <section aria-labelledby="groups-title" className="grid gap-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 id="groups-title" className="text-[1.3rem] leading-snug font-bold [&:lang(bn)]:text-[1.4rem]">
            {i.groupsTitle}
          </h2>
          {data.synthetic ? <Tag>{t.landing.demoData}</Tag> : null}
        </div>
        <div className="grid gap-4 md:grid-cols-2">
          {groups.map((g) => (
            <SdgGroup key={String(g.goal)} block={g} wide={WIDE.includes(g.goal)} />
          ))}
        </div>
      </section>

      <ModelExplainer plan={PLAN} />

      <PillDock>
        <Button href="#model-title" variant="secondary" className="w-full">
          <ArrowDown aria-hidden />
          {i.dock}
        </Button>
      </PillDock>
    </div>
  )
}
