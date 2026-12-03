'use client'

import Link from 'next/link'
import type { CSSProperties } from 'react'
import { ArrowRight } from 'lucide-react'
import { DisplayText } from '@/components/brand/DisplayText'
import { PanelBorder } from '@/components/brand/PanelBorder'
import { TrustPlate } from '@/components/brand/TrustPlate'
import { getDemoWorkerId, getWorker } from '@/data'
import { useLang } from '@/i18n/LanguageProvider'
import { Painted, wrap } from './parts'

const WORKER = getWorker(getDemoWorkerId())!

const delay = (ms: number) => ({ '--reveal-delay': `${ms}ms` }) as CSSProperties

// Both doors share one shape: a painted double rule inside a big tile, an arrow that steps on hover.
const door =
  'press group relative flex min-h-14 w-full items-center justify-center gap-3 rounded-[14px] border-2 px-6 py-3 ' +
  'text-[1.15rem] leading-snug font-bold no-underline shadow-[0_2px_0_color-mix(in_srgb,var(--color-ink)_25%,transparent),0_12px_24px_-12px_color-mix(in_srgb,var(--color-ink)_60%,transparent)] ' +
  'before:pointer-events-none before:absolute before:inset-[5px] before:rounded-[9px] before:border-[1.5px] ' +
  'sm:min-h-16 sm:text-[1.25rem]'

export function Hero() {
  const { t, lang, pick } = useLang()
  const h = t.landing.hero
  // Plate text arrives as one string, e.g. "Dhaka Metro-S 12-345"; the plate shows district and ID apart.
  const plate = pick(WORKER.plateId)
  const cut = plate.lastIndexOf(' ')
  const titleSize =
    lang === 'bn'
      ? 'max-w-[19ch] text-[2.2rem] sm:text-[3.4rem] lg:text-[4.1rem]'
      : 'max-w-[26ch] text-[1.75rem] sm:text-[2.8rem] lg:text-[3.2rem]'

  return (
    <section aria-labelledby="hero-title" className="surface-dark relative bg-green-900 pt-4 pb-10 sm:pt-8 md:pb-12">
      <div className={wrap}>
        <div data-reveal className="reveal-panel">
          {/* Below sm the panel ends 24px above the screen's bottom, so the plate starts under the Demo pill band */}
          <PanelBorder tone="green" className="mx-auto max-w-5xl max-sm:min-h-[calc(100svh-104px)]">
            <div className="mx-auto grid max-w-[54rem] justify-items-center gap-4 pb-10 text-center sm:gap-6 sm:pb-12">
              <DisplayText
                as="h1"
                id="hero-title"
                data-reveal
                style={delay(80)}
                className={`reveal ${titleSize} text-tin`}
              >
                <Painted text={h.title} className="text-marigold" />
              </DisplayText>
              <p data-reveal style={delay(160)} className="reveal max-w-[46ch] text-[16.5px] leading-relaxed font-medium text-tin/90 sm:text-[18px]">
                {h.sub}
              </p>
              <p
                data-reveal
                style={delay(230)}
                className="reveal max-w-[52ch] rounded-xl border border-tin/20 bg-green-800/70 px-3.5 py-2 text-[15px] leading-relaxed font-medium text-tin/90 sm:px-4 sm:py-2.5 sm:text-[17px]"
              >
                <Painted text={h.fact} className="font-bold text-marigold" />{' '}
                <span className="whitespace-nowrap text-tin/65">{h.source}</span>
              </p>

              <div data-reveal style={delay(300)} className="reveal grid w-full max-w-2xl gap-x-4 lg:max-w-3xl gap-y-3.5 sm:mt-2 sm:grid-cols-2 sm:gap-y-5">
                <div className="grid content-start justify-items-center gap-1.5 sm:gap-2">
                  <Link
                    href="/login?role=household"
                    className={`${door} border-marigold-600 bg-marigold text-ink before:border-ink/30 hover:bg-marigold-600`}
                  >
                    {h.needHelp}
                    <ArrowRight aria-hidden className="size-5 shrink-0 transition-transform duration-200 ease-out group-hover:translate-x-1" />
                  </Link>
                  <p className="max-w-[34ch] text-[14px] [&:lang(bn)]:text-[15px] leading-snug font-medium text-tin/85 sm:max-w-[42ch]">{h.needNote}</p>
                </div>
                <div className="grid content-start justify-items-center gap-1.5 sm:gap-2">
                  <Link
                    href="/partner/join"
                    className={`${door} border-tin bg-tin text-green-900 before:border-pink hover:bg-tin-50`}
                  >
                    {h.wantWork}
                    <ArrowRight aria-hidden className="size-5 shrink-0 transition-transform duration-200 ease-out group-hover:translate-x-1" />
                  </Link>
                  <p className="max-w-[34ch] text-[14px] [&:lang(bn)]:text-[15px] leading-snug font-medium text-tin/85 sm:max-w-[42ch]">{h.workNote}</p>
                </div>
              </div>
            </div>
          </PanelBorder>
        </div>

        {/* The licence plate hangs under the painted panel, as on a rickshaw's back */}
        <div className="relative z-10 -mt-12 grid justify-items-center gap-2.5 sm:-mt-14">
          <div data-reveal style={delay(520)} className="reveal-drop relative">
            <TrustPlate district={plate.slice(0, cut)} plateId={plate.slice(cut + 1)} score={WORKER.trustScore} size="lg" />
          </div>
          <p data-reveal style={delay(620)} className="reveal text-[13.5px] [&:lang(bn)]:text-[14.5px] leading-snug text-tin/80">
            {pick(WORKER.name)}, {h.plateNote} · {t.landing.demoData}
          </p>
        </div>
      </div>
    </section>
  )
}
