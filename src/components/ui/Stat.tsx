import { ArrowDownRight, ArrowUpRight } from 'lucide-react'
import type { ReactNode } from 'react'

type StatProps = {
  label: ReactNode
  /** Already formatted for the current language (use `fmt`). */
  value: ReactNode
  /** Already formatted change, e.g. "+১২% গত মাস থেকে". */
  delta?: ReactNode
  trend?: 'up' | 'down'
  /** Whether the change is good news. Defaults to `trend === 'up'`. */
  good?: boolean
  /** Recent values, oldest first; drawn as a sparkline ending on the latest. */
  history?: number[]
  className?: string
}

export function Stat({ label, value, delta, trend = 'up', good, history, className = '' }: StatProps) {
  const positive = good ?? trend === 'up'
  const Arrow = trend === 'up' ? ArrowUpRight : ArrowDownRight
  return (
    <div className={`flex min-w-0 flex-col gap-1 ${className}`.trim()}>
      <div className="text-sm font-medium leading-snug text-ink-muted">{label}</div>
      <div className="tabular text-[1.875rem] font-bold leading-[1.15] tracking-[-0.01em] text-ink">{value}</div>
      {delta ? (
        <div
          className={`inline-flex items-center gap-1 text-sm font-semibold leading-snug ${positive ? 'text-ok-700' : 'text-alert-700'}`}
        >
          <Arrow aria-hidden className="size-4 shrink-0" strokeWidth={2.5} />
          <span>{delta}</span>
        </div>
      ) : null}
      {history && history.length > 1 ? <Sparkline data={history} /> : null}
    </div>
  )
}

const W = 120
const H = 36
const PAD = 4

function Sparkline({ data }: { data: number[] }) {
  const min = Math.min(...data)
  const max = Math.max(...data)
  const span = max - min || 1
  const pts = data.map((v, i) => [(i / (data.length - 1)) * W, PAD + (1 - (v - min) / span) * (H - PAD * 2)])
  const line = pts.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`).join('')
  const [lx, ly] = pts[pts.length - 1]
  const dot = `M${lx.toFixed(1)} ${ly.toFixed(1)}h0`
  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      preserveAspectRatio="none"
      className="mt-2 h-9 w-full overflow-visible"
      aria-hidden
      focusable="false"
    >
      <path d={`${line}L${W} ${H}L0 ${H}Z`} className="fill-green-700/10" />
      <path
        d={line}
        fill="none"
        className="stroke-green-700"
        strokeWidth={2}
        strokeLinejoin="round"
        strokeLinecap="round"
        vectorEffect="non-scaling-stroke"
      />
      {/* Latest value: round caps on a zero-length path stay circular under the stretched viewBox */}
      <path d={dot} className="stroke-green-700" strokeWidth={9} strokeLinecap="round" vectorEffect="non-scaling-stroke" />
      <path d={dot} className="stroke-marigold" strokeWidth={5} strokeLinecap="round" vectorEffect="non-scaling-stroke" />
    </svg>
  )
}
