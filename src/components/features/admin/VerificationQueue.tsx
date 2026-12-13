'use client'

import { useRef, useState, type KeyboardEvent, type ReactNode } from 'react'
import { useRouter } from 'next/navigation'
import { Check, TriangleAlert } from 'lucide-react'
import { toast } from 'sonner'
import { fill } from '@/components/features/landing/parts'
import { Badge } from '@/components/ui/Badge'
import { useLang } from '@/i18n/LanguageProvider'
import { Button } from '@/components/ui/Button'
import { api } from '@/lib/api'
import { errorText } from '@/lib/errors'
import type { AdminVerificationCase } from '@/types/api'
import { AdminHeader, HumanBanner, PillDock, td, th, useMinWidth } from './parts'
import { LOW, StatusBadge, aiStatus, ocrLow, serviceName, waiting, whenLabel, type Decision } from './queue'
import { ReviewDrawer } from './ReviewDrawer'

type Filter = 'all' | 'review' | 'cleared' | 'blocked'
const FILTERS: Filter[] = ['all', 'review', 'cleared', 'blocked']
const MATCH: Record<Filter, (c: AdminVerificationCase) => boolean> = {
  all: () => true,
  review: (c) => aiStatus(c) === 'needs-review',
  cleared: (c) => aiStatus(c) === 'auto-approved',
  blocked: (c) => aiStatus(c) === 'blocked-review',
}
/** The API's word for each decision. */
const VERB = { approved: 'approve', info: 'resubmit', declined: 'reject' } as const

/**
 * The verification queue: filter tabs over a standard table of AI results.
 * Tabs filter by what the AI did, so a row stays put after a person decides.
 * A row opens the review drawer; the person approves, asks for more, or declines.
 */
export function VerificationQueue({ cases }: { cases: AdminVerificationCase[] }) {
  const { t, lang, pick, fmt } = useLang()
  const v = t.admin.verification
  const router = useRouter()
  const [filter, setFilter] = useState<Filter>('all')
  const [openId, setOpenId] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([])
  const wide = useMinWidth(768)

  const rows = cases.filter(MATCH[filter])
  /** The next case still waiting for a person, for the dock. */
  const next = cases.find(waiting)
  const current = cases.find((c) => c.id === openId) ?? null
  const open = (id: string | null) => {
    setOpenId(id)
    setError(null)
  }

  const onTabKey = (e: KeyboardEvent<HTMLButtonElement>, i: number) => {
    const step = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0
    if (!step) return
    e.preventDefault()
    const next = (i + step + FILTERS.length) % FILTERS.length
    setFilter(FILTERS[next])
    tabRefs.current[next]?.focus()
  }

  const decide = async (c: AdminVerificationCase, d: Decision, note: string) => {
    setBusy(true)
    setError(null)
    try {
      await api.post(`/admin/verification/${encodeURIComponent(c.id)}/decision`, { decision: VERB[d], note })
      open(null)
      toast.success(fill(v.drawer.done[d], { name: pick(c.workerName) }))
      router.refresh()
    } catch (err) {
      setError(errorText(err, t, lang))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-5">
      <AdminHeader title={v.title} lede={v.lede} />
      <HumanBanner />

      <div className="grid grid-cols-[minmax(0,1fr)] gap-3">
        <div role="tablist" aria-label={v.tabsLabel} className="-mx-1 flex gap-1 overflow-x-auto border-b border-tin-300 px-1">
          {FILTERS.map((f, i) => {
            const selected = filter === f
            return (
              <button
                key={f}
                ref={(el) => {
                  tabRefs.current[i] = el
                }}
                type="button"
                role="tab"
                id={`tab-${f}`}
                aria-selected={selected}
                aria-controls="queue-panel"
                tabIndex={selected ? 0 : -1}
                onClick={() => setFilter(f)}
                onKeyDown={(e) => onTabKey(e, i)}
                className={`relative -mb-px inline-flex min-h-11 shrink-0 items-center gap-2 border-b-[3px] px-3 text-[15px] whitespace-nowrap transition-colors duration-150 ease-out [&:lang(bn)]:text-[16px] ${
                  selected ? 'border-marigold font-bold text-ink' : 'border-transparent font-medium text-ink-muted hover:text-ink'
                }`}
              >
                {v.tabs[f]}
                <span
                  className={`tabular inline-flex min-w-6 justify-center rounded-full px-1.5 text-[12.5px] leading-5 font-bold ${
                    selected ? 'bg-green-700 text-tin-50' : 'bg-tin-200 text-ink-muted'
                  }`}
                >
                  {fmt.num(cases.filter(MATCH[f]).length)}
                </span>
              </button>
            )
          })}
        </div>

        <div id="queue-panel" role="tabpanel" aria-labelledby={`tab-${filter}`}>
          <div
            role="region"
            aria-label={v.tableLabel}
            tabIndex={0}
            className="overflow-x-auto rounded-2xl border border-tin-300 bg-tin-50 shadow-card"
          >
            <table className="w-full min-w-[960px] border-collapse">
              <thead className="bg-tin-200/60">
                <tr>
                  <th scope="col" className={th}>{v.cols.name}</th>
                  <th scope="col" className={th}>{v.cols.submitted}</th>
                  <th scope="col" className={th}>{v.cols.ocr}</th>
                  <th scope="col" className={th}>{v.cols.face}</th>
                  <th scope="col" className={th}>{v.cols.tamper}</th>
                  <th scope="col" className={th}>{v.cols.age}</th>
                  <th scope="col" className={th}>{v.cols.duplicate}</th>
                  <th scope="col" className={th}>{v.cols.status}</th>
                </tr>
              </thead>
              <tbody>
                {rows.length === 0 ? (
                  <tr>
                    <td colSpan={8} className={`${td} py-8 text-center text-ink-muted`}>
                      {v.empty}
                    </td>
                  </tr>
                ) : null}
                {rows.map((c) => {
                  const ocr = ocrLow(c)
                  return (
                    <tr
                      key={c.id}
                      data-testid="queue-row"
                      data-ai={aiStatus(c)}
                      onClick={() => open(c.id)}
                      className={`cursor-pointer border-t border-tin-300 transition-colors duration-150 ease-out hover:bg-tin ${openId === c.id ? 'bg-tin' : ''}`}
                    >
                      <td className={td}>
                        <button
                          type="button"
                          aria-haspopup="dialog"
                          onClick={(e) => {
                            e.stopPropagation()
                            open(c.id)
                          }}
                          className="press -mx-1.5 grid rounded-md px-1.5 py-0.5 text-left"
                        >
                          <span className="font-bold whitespace-nowrap text-ink underline decoration-tin-300 underline-offset-4">{pick(c.workerName)}</span>
                          <span className="text-[13px] whitespace-nowrap text-ink-muted [&:lang(bn)]:text-[14px]">{pick(serviceName(c))}</span>
                        </button>
                      </td>
                      <td className={`${td} tabular whitespace-nowrap text-ink-muted`}>{whenLabel(c.submittedAt, lang)}</td>
                      <td className={td}>
                        <Meter value={ocr} />
                      </td>
                      <td className={td}>
                        <Meter value={c.faceMatch} />
                      </td>
                      <td className={td}>
                        {c.tamper === 'clear' ? <Quiet>{v.tamper.clear}</Quiet> : <Badge tone="warn">{v.tamper.suspicious}</Badge>}
                      </td>
                      <td className={`${td} tabular`}>
                        {c.age < 18 ? (
                          <Badge tone="alert">
                            {fmt.num(c.age)} · {v.under}
                          </Badge>
                        ) : (
                          fmt.num(c.age)
                        )}
                      </td>
                      <td className={td}>
                        {c.duplicate === 'none' ? <Quiet>{v.duplicate.none}</Quiet> : <Badge tone="warn">{v.duplicate.possible}</Badge>}
                      </td>
                      <td className={`${td} min-w-[13rem]`}>
                        <StatusBadge c={c} />
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <PillDock>
        <Button variant="secondary" className="w-full" disabled={!next} onClick={() => next && open(next.id)}>
          {next ? t.admin.dock.next : t.admin.dock.allDone}
        </Button>
      </PillDock>

      <ReviewDrawer
        c={current}
        side={wide ? 'right' : 'bottom'}
        busy={busy}
        error={error}
        onClose={() => open(null)}
        onDecide={(c, d, note) => void decide(c, d, note)}
      />
    </div>
  )
}

/** A confidence as a percentage with a short bar; amber with a warning mark below the review line. */
function Meter({ value }: { value: number }) {
  const { fmt } = useLang()
  const low = value < LOW
  return (
    <span className="inline-flex items-center gap-2 whitespace-nowrap">
      <span className={`tabular w-10 ${low ? 'font-bold text-ink' : 'font-semibold text-ink'}`}>{fmt.pct(value)}</span>
      <span aria-hidden className="h-1.5 w-12 overflow-hidden rounded-full bg-tin-200">
        <span className={`block h-full rounded-full ${low ? 'bg-marigold-600' : 'bg-ok'}`} style={{ width: `${value * 100}%` }} />
      </span>
      {low ? <TriangleAlert aria-hidden className="size-4 shrink-0 text-marigold-700" /> : null}
    </span>
  )
}

function Quiet({ children }: { children: ReactNode }) {
  return (
    <span className="inline-flex items-center gap-1.5 whitespace-nowrap text-ink-muted">
      <Check aria-hidden className="size-4 text-ok-700" strokeWidth={2.5} />
      {children}
    </span>
  )
}
