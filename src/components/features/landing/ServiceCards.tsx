'use client'

import { Baby, CookingPot, HandCoins, HeartPulse, House, Repeat, Zap, type LucideIcon } from 'lucide-react'
import { getServices } from '@/data'
import { useLang } from '@/i18n/LanguageProvider'
import { Band, Headline, MUTED, Rows, gutter, type Tone } from '@/components/features/marketing/ui'

const SERVICES = getServices()

const ICONS: Record<string, LucideIcon> = { Home: House, CookingPot, Baby, HeartPulse, Zap }
const PROMISE_ICONS = [Repeat, HandCoins]

/** The five services as hairline rows on a paper band, each row a door into booking. */
export function ServiceCards({ showPromises = true, tone = 'paper' }: { showPromises?: boolean; tone?: Tone } = {}) {
  const { t, pick } = useLang()
  const s = t.landing.services
  return (
    <Band tone={tone} aria-labelledby="services-title">
      <div className={`${gutter} grid gap-x-[13%] gap-y-12 lg:grid-cols-[0.95fr_1.05fr]`}>
        <div className="grid content-start gap-7">
          <Headline id="services-title" text={s.title} tone={tone} className="max-w-[12ch] [&:lang(bn)]:max-w-[14ch]" />
          <p className={`max-w-[34rem] text-[clamp(17px,1.4vw,20px)] leading-[1.55] ${MUTED[tone]}`}>{s.lede}</p>
          {showPromises ? (
            <Rows
              tone={tone}
              className="mt-4"
              items={s.promises.map((p, i) => ({ icon: PROMISE_ICONS[i], title: p.title, body: p.body }))}
            />
          ) : null}
        </div>

        <Rows
          tone={tone}
          className="lg:mt-[68px]"
          items={SERVICES.map((svc) => ({
            icon: ICONS[svc.icon] ?? House,
            title: pick(svc.name),
            body: pick(svc.tasks),
            href: `/app/book?service=${svc.id}`,
          }))}
        />
      </div>
    </Band>
  )
}
