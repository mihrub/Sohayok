'use client'

import type { Ref } from 'react'
import { AlarmClock, ShieldCheck } from 'lucide-react'
import { useLang } from '@/i18n/LanguageProvider'
import { smallText } from '@/components/features/verify/parts'

/** 20 minutes past the shift's end: the safety desk is told and a person follows up. */
export function OvertimeBanner({ bannerRef }: { bannerRef?: Ref<HTMLDivElement> }) {
  const { t } = useLang()
  const o = t.shift.overtime
  return (
    <div
      ref={bannerRef}
      role="alert"
      data-testid="overtime-banner"
      className="flex scroll-mt-24 items-start gap-3 rounded-2xl border-2 border-alert/55 bg-alert/8 p-4"
    >
      <span aria-hidden className="inline-flex size-11 shrink-0 items-center justify-center rounded-full bg-alert text-tin-50">
        <AlarmClock className="size-6" strokeWidth={2.2} />
      </span>
      <div className="grid min-w-0 gap-1">
        <p className="text-[17px] leading-snug font-bold text-alert-700 [&:lang(bn)]:text-[18px]">{o.title}</p>
        <p className={`${smallText} flex items-start gap-1.5 font-semibold text-ink`}>
          <ShieldCheck aria-hidden className="mt-0.5 size-[18px] shrink-0 text-ok-700" />
          {o.body}
        </p>
      </div>
    </div>
  )
}
