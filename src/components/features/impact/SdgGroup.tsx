'use client'

import { Tag, fill } from '@/components/features/landing/parts'
import { Stat } from '@/components/ui/Stat'
import type { ImpactMetric, SdgBlock, SdgGoal } from '@/data'
import { useLang } from '@/i18n/LanguageProvider'

/** One goal: the goal plate, its name, and each number with its last eight weeks. */
export function SdgGroup({ block, wide }: { block: SdgBlock; wide: boolean }) {
  const { pick } = useLang()
  const id = `sdg-${String(block.goal)}`
  const n = block.metrics.length
  const cols = wide ? (n >= 4 ? 'sm:grid-cols-2 lg:grid-cols-4' : 'sm:grid-cols-3') : n > 1 ? 'sm:grid-cols-2' : ''

  return (
    <section
      aria-labelledby={id}
      data-testid="sdg-group"
      className={`grid content-start gap-5 rounded-2xl border border-tin-300 bg-tin-50 p-4 shadow-card sm:p-5 ${wide ? 'md:col-span-2' : ''}`}
    >
      <div className="flex items-center gap-3.5">
        <SdgPlate goal={block.goal} />
        <h3 id={id} className="min-w-0 text-[17px] leading-snug font-bold [&:lang(bn)]:text-[18px]">
          {pick(block.title)}
        </h3>
      </div>
      <div className={`grid gap-x-6 gap-y-5 ${cols}`}>
        {block.metrics.map((m) => (
          <Metric key={m.label.en} m={m} />
        ))}
      </div>
    </section>
  )
}

function Metric({ m }: { m: ImpactMetric }) {
  const { t, pick, fmt } = useLang()
  const i = t.impact
  const pct = m.unit === '%'
  const value = pct ? `${fmt.num(m.value)}%` : fmt.num(m.value)
  const prev = m.history[m.history.length - 2]
  const flat = m.history.every((x) => x === m.value)

  if (flat) {
    // Zero commission: nothing to chart, so say how long it has held
    return (
      <div className="grid content-start gap-1 rounded-xl bg-marigold/18 p-3 ring-1 ring-marigold-600/50 ring-inset">
        <Stat label={pick(m.label)} value={value} />
        <p className="text-[14px] font-semibold text-ink [&:lang(bn)]:text-[15px]">{i.zero}</p>
      </div>
    )
  }
  return (
    <div className="grid content-start gap-1.5">
      <Stat
        label={pick(m.label)}
        value={value}
        delta={pct ? undefined : fill(i.week, { n: fmt.num(m.value - prev) })}
        history={m.history}
      />
      {pct ? <Tag className="justify-self-start">{i.target}</Tag> : null}
    </div>
  )
}

/**
 * The goal number on a small plate: the same tin plate and ink rule as the
 * Trust plate, with "SDG" on a green band. Our own drawing, not the UN tiles.
 */
export function SdgPlate({ goal }: { goal: SdgGoal }) {
  const { t, fmt } = useLang()
  const label = goal === '1-3' ? fill(t.impact.pair, { a: fmt.num(1), b: fmt.num(3) }) : fmt.num(goal)
  return (
    <span className="tabular inline-flex shrink-0 rounded-[6px] border-2 border-ink bg-[linear-gradient(180deg,var(--color-tin-50),var(--color-tin)_60%,var(--color-tin-200))] p-[2px] text-ink shadow-plate">
      <span className="flex min-w-[3.4rem] flex-col items-stretch overflow-hidden rounded-[3px] border border-ink">
        <span className="border-b border-ink bg-green-700 px-1.5 text-center text-[11px] leading-[1.6] font-bold tracking-[0.08em] text-tin-50 uppercase">
          {t.impact.sdg}
        </span>{' '}
        <span className={`px-2 text-center leading-[1.35] font-bold whitespace-nowrap ${goal === '1-3' ? 'text-[18px]' : 'text-[23px]'}`}>
          {label}
        </span>
      </span>
    </span>
  )
}
