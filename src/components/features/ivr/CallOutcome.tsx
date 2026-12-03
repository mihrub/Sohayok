'use client'

import type { CSSProperties, Ref } from 'react'
import { ArrowRight, CircleCheck, ClipboardCheck, PhoneCall, Siren, type LucideIcon } from 'lucide-react'
import { Rosette } from '@/components/brand/Ornament'
import { CHECKIN_TIME, TODAY } from '@/components/features/shift/today'
import { Tag, clock, digits, fill } from '@/components/features/landing/parts'
import { bodyText } from '@/components/features/verify/parts'
import { Button } from '@/components/ui/Button'
import { useLang } from '@/i18n/LanguageProvider'
import { CASE_ID, scenarioOutcome, type Outcome } from './call'

/** The hotline confirmation shown on the household's dashboard: 11:32 AM today. */
const VERIFIED_AT = TODAY.confirmation?.time ?? '11:32'

const TONES = {
  ok: { box: 'border-ok/45 bg-ok/10', disc: 'bg-ok text-tin-50', title: 'text-ok-700' },
  gold: { box: 'border-marigold-700 bg-marigold/30', disc: 'bg-ink text-marigold', title: 'text-ink' },
  case: { box: 'border-green-700/40 bg-tin-50', disc: 'bg-green-700 text-marigold', title: 'text-ink' },
  alert: { box: 'border-alert/45 bg-alert/8', disc: 'bg-alert text-tin-50', title: 'text-alert-700' },
}

type Props = { outcome: Outcome; headingRef?: Ref<HTMLHeadingElement>; cardRef?: Ref<HTMLElement> }

/** How the call ended: verified, sent to a person, a case, a check-in or an SOS, with where to see it. */
export function CallOutcome({ outcome, headingRef, cardRef }: Props) {
  const { t, lang, pick } = useLang()
  const o = t.ivr.outcome

  const view: { tone: keyof typeof TONES; icon: LucideIcon; title: string; body: string; href: string; link: string; demo?: string } = (() => {
    switch (outcome) {
      case 'confirmed':
        return {
          tone: 'ok',
          icon: CircleCheck,
          title: fill(t.attendance.table.verified, { time: clock(VERIFIED_AT, lang) }),
          body: pick(scenarioOutcome('confirm')),
          href: '/app/attendance',
          link: o.confirmed.link,
        }
      case 'flagged':
        return { tone: 'gold', icon: PhoneCall, title: t.shift.done.yellow.title, body: t.shift.done.yellow.body, href: '/support', link: o.flagged.link }
      case 'handoff':
        return {
          tone: 'case',
          icon: ClipboardCheck,
          title: fill(o.handoff.title, { id: digits(CASE_ID, lang) }),
          body: pick(scenarioOutcome('problem')),
          href: `/support?case=${CASE_ID}`,
          link: o.handoff.link,
        }
      case 'checkin':
        return {
          tone: 'ok',
          icon: CircleCheck,
          title: fill(o.checkin.title, { time: clock(CHECKIN_TIME, lang) }),
          body: pick(scenarioOutcome('checkin')),
          href: '/partner',
          link: o.checkin.link,
        }
      case 'sos':
        return {
          tone: 'alert',
          icon: Siren,
          title: o.sos.title,
          body: pick(scenarioOutcome('sos')),
          href: '/support',
          link: o.sos.link,
          demo: t.shift.sos.demo,
        }
    }
  })()
  const tone = TONES[view.tone]
  const Icon = view.icon

  return (
    <section
      ref={cardRef}
      aria-labelledby="outcome-title"
      data-reveal
      data-outcome={outcome}
      className={`line-in relative grid scroll-mt-36 scroll-mb-36 gap-3 overflow-hidden rounded-2xl border-2 p-4 ${tone.box}`}
    >
      <div className="flex items-start gap-3.5">
        <span
          aria-hidden
          data-reveal
          className={`badge-pop relative inline-flex size-12 shrink-0 items-center justify-center rounded-full shadow-[0_2px_0_color-mix(in_srgb,var(--color-ink)_30%,transparent)] ${tone.disc}`}
          style={{ '--reveal-delay': '60ms' } as CSSProperties}
        >
          {view.tone === 'ok' ? <Rosette tone="tin" className="absolute -top-2.5 -right-2.5 size-6" /> : null}
          <Icon className="size-6" strokeWidth={2.4} />
        </span>
        <h2
          id="outcome-title"
          ref={headingRef}
          tabIndex={-1}
          className={`tabular pt-1.5 text-[1.25rem] leading-snug font-bold outline-none [&:lang(bn)]:text-[1.35rem] ${tone.title}`}
        >
          {view.title}
        </h2>
      </div>
      <p className={`${bodyText} text-ink`}>{view.body}</p>
      {view.demo ? <Tag className="w-fit">{view.demo}</Tag> : null}
      <Button href={view.href} variant="secondary" className="w-full sm:w-fit">
        {view.link}
        <ArrowRight aria-hidden />
      </Button>
    </section>
  )
}
