'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { ArrowRight, HeartHandshake, Wallet } from 'lucide-react'
import { ActionDock, ScreenHeading, SectionTitle, screenRoot, smallText, tierLabel } from '@/components/features/booking/parts'
import { fill } from '@/components/features/landing/parts'
import { Button } from '@/components/ui/Button'
import { useLang } from '@/i18n/LanguageProvider'
import { api } from '@/lib/api'
import { errorText } from '@/lib/errors'
import type { WorkerMe } from '@/types/api'
import type { Benefit, TierInfo } from '@/types/domain'
import { CareerCard, ClaimButton, FeatureCard, ProtectionsCard, StandardCard } from './BenefitCards'
import type { Status } from './parts'

type Props = {
  me: WorkerMe
  benefits: Benefit[]
  tiers: TierInfo[]
  /** From her score: the same counts the benefit rules used. */
  confirmedShifts: number
}

const GROUPS: Status[] = ['active', 'eligible', 'coming-next']
/** Kits sit side by side as two smaller cards. */
const KITS: Benefit['id'][] = ['hygiene', 'medicine']

/**
 * Worker benefits, grouped by status: what is on (given the most room), what
 * she can claim (standard cards, kits as a pair), and what is coming (quiet).
 */
export function BenefitsScreen({ me, benefits, tiers, confirmedShifts }: Props) {
  const { t, lang, pick, fmt } = useLang()
  const b = t.benefits
  const router = useRouter()
  const [claimed, setClaimed] = useState<Benefit['id'][]>([])
  const [claiming, setClaiming] = useState<Benefit['id'] | null>(null)
  const [failed, setFailed] = useState<{ id: Benefit['id']; text: string } | null>(null)

  const claim = async (id: Benefit['id']) => {
    setClaiming(id)
    setFailed(null)
    try {
      await api.post(`/worker/benefits/${encodeURIComponent(id)}/claim`)
      setClaimed((c) => (c.includes(id) ? c : [...c, id]))
      router.refresh()
    } catch (err) {
      setFailed({ id, text: errorText(err, t, lang) })
    } finally {
      setClaiming(null)
    }
  }

  /** Proof from her own record that she meets the rule. */
  const met: Partial<Record<Benefit['id'], string>> = {
    insurance: fill(b.yours, { n: fmt.num(confirmedShifts) }),
    education: fill(b.yoursTier, { tier: tierLabel(me, t, pick, fmt.num) }),
    loans: fill(b.yoursScore, { n: fmt.num(me.trustScore) }),
  }

  const render = (x: Benefit) => {
    if (x.id === 'career') return <CareerCard key={x.id} benefit={x} tiers={tiers} current={me.tier} />
    if (x.id === 'protections') return <ProtectionsCard key={x.id} benefit={x} />
    if (x.status === 'active') return <FeatureCard key={x.id} benefit={x} met={met[x.id]} />
    const action =
      x.status !== 'eligible' ? undefined : x.id === 'loans' ? (
        <Button href="/partner/wallet" variant="secondary" className="w-full">
          <Wallet aria-hidden />
          {b.seeWallet}
        </Button>
      ) : (
        <ClaimButton
          label={KITS.includes(x.id) ? b.kit : b.apply}
          sent={claimed.includes(x.id)}
          busy={claiming === x.id}
          error={failed?.id === x.id ? failed.text : null}
          onClaim={() => void claim(x.id)}
        />
      )
    return <StandardCard key={x.id} benefit={x} met={met[x.id]} action={action} compact={KITS.includes(x.id)} />
  }

  return (
    <div className={`${screenRoot} gap-6`}>
      <ScreenHeading title={b.title} lede={b.lede} />

      <div className="grid gap-6 lg:grid-cols-2 lg:items-start lg:gap-x-10 lg:gap-y-8">
      {GROUPS.map((g) => {
        const items = benefits.filter((x) => x.status === g)
        if (items.length === 0) return null
        const kits = items.filter((x) => KITS.includes(x.id))
        const rest = items.filter((x) => !KITS.includes(x.id))
        return (
          <section key={g} aria-labelledby={`group-${g}`} className="grid gap-3">
            <div className="flex items-center justify-between gap-3">
              <SectionTitle id={`group-${g}`}>{b.groups[g]}</SectionTitle>
              <span className="tabular shrink-0 text-[15px] font-semibold text-ink-muted [&:lang(bn)]:text-[16px]">{fill(b.count, { n: fmt.num(items.length) })}</span>
            </div>
            {rest.map(render)}
            {kits.length > 0 ? <div className="grid grid-cols-2 gap-3">{kits.map(render)}</div> : null}
          </section>
        )
      })}

      </div>

      <p className={`${smallText} flex items-start gap-2 text-ink-muted`}>
        <HeartHandshake aria-hidden className="mt-0.5 size-[18px] shrink-0 text-pink-700" />
        {b.fund}
      </p>

      <ActionDock>
        <Button href="/partner/wallet" size="lg" className="w-full">
          {b.dock}
          <ArrowRight aria-hidden />
        </Button>
      </ActionDock>
    </div>
  )
}
