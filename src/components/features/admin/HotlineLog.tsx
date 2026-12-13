'use client'

import { Fragment, useState, type ReactNode } from 'react'
import { ChevronDown, ChevronRight, Quote, UserRound } from 'lucide-react'
import { clock, fill } from '@/components/features/landing/parts'
import { Badge } from '@/components/ui/Badge'
import { useLang } from '@/i18n/LanguageProvider'
import { Button } from '@/components/ui/Button'
import type { AdminCall } from '@/types/api'
import { AdminHeader, KeyChip, PillDock, td, th } from './parts'

/** Today's hotline calls: one row per call, and a details row with the IVR steps and what the caller said. */
export function HotlineLog({ calls }: { calls: AdminCall[] }) {
  const { t, lang, pick, fmt } = useLang()
  const h = t.admin.hotline
  const [open, setOpen] = useState<string[]>([])
  const toggle = (id: string) => setOpen((o) => (o.includes(id) ? o.filter((x) => x !== id) : [...o, id]))

  // The latest SOS call, for the dock.
  const sos = calls.findLast((c) => c.key === '9')
  const showSos = () => {
    if (!sos) return
    setOpen((o) => (o.includes(sos.id) ? o : [...o, sos.id]))
    requestAnimationFrame(() => document.getElementById(`row-${sos.id}`)?.scrollIntoView({ block: 'center' }))
  }

  const handoffs = calls.filter((c) => c.handoff).length
  const distress = calls.filter((c) => c.sentiment === 'distress').length

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-5">
      <AdminHeader title={h.title} lede={fill(h.lede, { n: t.ivr.number })} />

      <ul className="flex flex-wrap gap-2">
        <Summary>{fill(h.summary.calls, { n: fmt.num(calls.length) })}</Summary>
        <Summary dot="bg-sky-700">{fill(h.summary.handoff, { n: fmt.num(handoffs) })}</Summary>
        <Summary dot="bg-alert">{fill(h.summary.distress, { n: fmt.num(distress) })}</Summary>
      </ul>

      <div role="region" aria-label={h.tableLabel} tabIndex={0} className="overflow-x-auto rounded-2xl border border-tin-300 bg-tin-50 shadow-card">
        <table className="w-full min-w-[900px] border-collapse">
          <thead className="bg-tin-200/60">
            <tr>
              <th scope="col" className={`${th} w-12`}>
                <span className="sr-only">{h.cols.details}</span>
              </th>
              <th scope="col" className={th}>{h.cols.time}</th>
              <th scope="col" className={th}>{h.cols.worker}</th>
              <th scope="col" className={th}>{h.cols.key}</th>
              <th scope="col" className={th}>{h.cols.sentiment}</th>
              <th scope="col" className={th}>{h.cols.handoff}</th>
              <th scope="col" className={th}>{h.cols.outcome}</th>
            </tr>
          </thead>
          <tbody>
            {calls.length === 0 ? (
              <tr>
                <td colSpan={7} className={`${td} py-8 text-center text-ink-muted`}>
                  {h.empty}
                </td>
              </tr>
            ) : null}
            {calls.map((c) => {
              const expanded = open.includes(c.id)
              const panelId = `call-${c.id}`
              const flow = c.key === 'pending' ? [] : h.flows[c.key]
              return (
                <Fragment key={c.id}>
                  <tr
                    id={`row-${c.id}`}
                    data-testid="call-row"
                    onClick={() => toggle(c.id)}
                    className={`cursor-pointer border-t border-tin-300 transition-colors duration-150 ease-out hover:bg-tin ${expanded ? 'bg-tin' : ''}`}
                  >
                    <td className={`${td} pr-0`}>
                      <button
                        type="button"
                        aria-expanded={expanded}
                        aria-controls={panelId}
                        aria-label={fill(h.expand, { name: pick(c.worker), time: clock(c.time, lang) })}
                        onClick={(e) => {
                          e.stopPropagation()
                          toggle(c.id)
                        }}
                        className="press -my-2.5 -ml-1 inline-flex size-11 items-center justify-center rounded-lg border border-tin-300 bg-tin-50 text-ink-muted hover:border-ink/30 hover:text-ink"
                      >
                        <ChevronRight
                          aria-hidden
                          className={`size-[18px] transition-transform duration-200 ease-out ${expanded ? 'rotate-90' : ''}`}
                        />
                      </button>
                    </td>
                    <td className={`${td} tabular whitespace-nowrap text-ink-muted`}>{clock(c.time, lang)}</td>
                    <td className={`${td} font-semibold whitespace-nowrap`}>{pick(c.worker)}</td>
                    <td className={td}>
                      <KeyChip k={c.key} />
                    </td>
                    <td className={td}>
                      {c.sentiment === 'distress' ? (
                        <Badge tone="alert">{h.sentiment.distress}</Badge>
                      ) : c.sentiment === 'calm' ? (
                        <Badge tone="ok">{h.sentiment.calm}</Badge>
                      ) : (
                        <span className="text-ink-muted">{h.sentiment.none}</span>
                      )}
                    </td>
                    <td className={td}>
                      {c.handoff ? (
                        <span className="inline-flex items-center gap-1.5 font-semibold whitespace-nowrap text-sky-700">
                          <UserRound aria-hidden className="size-4" />
                          {h.handoff.yes}
                        </span>
                      ) : (
                        <span className="text-ink-muted">{h.handoff.no}</span>
                      )}
                    </td>
                    <td className={`${td} min-w-[16rem]`}>{pick(c.outcome)}</td>
                  </tr>
                  <tr id={panelId} hidden={!expanded} className="bg-tin">
                    <td />
                    <td colSpan={6} className="px-4 pt-1 pb-4">
                      <div className="sticky left-4 grid max-w-[calc(100vw-6rem)] gap-3 md:static md:max-w-none md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] md:gap-6">
                        <div className="grid content-start gap-2">
                          <p className="text-[13px] font-semibold text-ink-muted [&:lang(bn)]:text-[14px]">{h.ivr}</p>
                          <ol className="flex flex-wrap items-center gap-x-1.5 gap-y-2">
                            {flow.map((step, i) => (
                              <li key={step} className="flex items-center gap-1.5">
                                {i > 0 ? <ChevronDown aria-hidden className="size-4 -rotate-90 text-ink-muted" /> : null}
                                <span className="rounded-lg border border-tin-300 bg-tin-50 px-2.5 py-1 text-[14px] leading-snug [&:lang(bn)]:text-[15px]">
                                  {step}
                                </span>
                              </li>
                            ))}
                          </ol>
                        </div>
                        {c.transcript ? (
                          <figure className="grid content-start gap-2">
                            <figcaption className="text-[13px] font-semibold text-ink-muted [&:lang(bn)]:text-[14px]">{h.transcript}</figcaption>
                            <blockquote className="flex items-start gap-2 rounded-xl border border-tin-300 bg-tin-50 px-3.5 py-2.5 text-[15px] leading-snug [&:lang(bn)]:text-[16px]">
                              <Quote aria-hidden className="mt-0.5 size-4 shrink-0 text-marigold-700" />
                              {pick(c.transcript)}
                            </blockquote>
                          </figure>
                        ) : null}
                      </div>
                    </td>
                  </tr>
                </Fragment>
              )
            })}
          </tbody>
        </table>
      </div>

      {sos ? (
        <PillDock>
          <Button variant="danger" className="w-full" onClick={showSos}>
            {t.admin.dock.sos}
          </Button>
        </PillDock>
      ) : null}
    </div>
  )
}

function Summary({ children, dot }: { children: ReactNode; dot?: string }) {
  return (
    <li className="tabular inline-flex min-h-9 items-center gap-2 rounded-full border border-tin-300 bg-tin-50 px-3.5 text-[14px] font-semibold [&:lang(bn)]:text-[15px]">
      {dot ? <span aria-hidden className={`size-2 rounded-full ${dot}`} /> : null}
      {children}
    </li>
  )
}
