'use client'

import type { ReactNode } from 'react'
import { Check, Eye } from 'lucide-react'
import { Rosette } from '@/components/brand/Ornament'
import type { Badge } from '@/data'
import type { CheckState } from './parts'

/*
 * Illustrated stand-ins for the camera: no camera is opened and no photo is
 * used. Drawn in the closed palette, with Rehana as a simple painted figure
 * (bronze skin, ink hair, a pink orna).
 */

/** Rehana's face, drawn in a 120×140 box. */
export function Face({ eyesClosed = false, className = '' }: { eyesClosed?: boolean; className?: string }) {
  const eye = {
    transformBox: 'fill-box' as const,
    transformOrigin: 'center',
    transform: eyesClosed ? 'scaleY(0.12)' : 'scaleY(1)',
    transition: 'transform 90ms ease-out',
  }
  return (
    <svg viewBox="0 0 120 140" aria-hidden focusable="false" className={className}>
      {/* hair behind the face */}
      <path d="M31 64c-3-26 10-42 29-42s32 16 29 42c2 18 0 36-7 48H38c-7-12-9-30-7-48Z" fill="var(--color-ink)" />
      <rect x="52" y="82" width="16" height="20" rx="6" fill="var(--color-bronze)" />
      <ellipse cx="60" cy="60" rx="24" ry="29" fill="var(--color-bronze)" />
      {/* parting and fringe */}
      <path d="M35 57c1-20 12-30 25-30s24 10 25 30c-6-9-14-14-25-14S41 48 35 57Z" fill="var(--color-ink)" />
      <path d="M46.5 53.5c2.2-1.4 4.8-1.6 7-.6M66.5 52.9c2.2-1 4.8-.8 7 .6" stroke="var(--color-ink)" strokeWidth="2" strokeLinecap="round" fill="none" />
      <ellipse cx="51" cy="61" rx="3" ry="3.6" fill="var(--color-ink)" style={eye} />
      <ellipse cx="69" cy="61" rx="3" ry="3.6" fill="var(--color-ink)" style={eye} />
      <path d="M60 64v7" stroke="color-mix(in srgb, var(--color-ink) 35%, transparent)" strokeWidth="2" strokeLinecap="round" />
      <path d="M52.5 77.5c4.6 3.6 10.4 3.6 15 0" stroke="var(--color-ink)" strokeWidth="2.2" strokeLinecap="round" fill="none" />
      {/* orna over the shoulders */}
      <path d="M8 140c3-26 22-38 52-38s49 12 52 38Z" fill="var(--color-pink)" />
      <path d="M30 116c10 6 20 9 30 9s20-3 30-9" stroke="var(--color-marigold)" strokeWidth="3" strokeLinecap="round" fill="none" />
    </svg>
  )
}

/** A dark camera viewfinder with marigold corner brackets. */
export function Viewfinder({ children, footer }: { children: ReactNode; footer?: ReactNode }) {
  const corner = 'pointer-events-none absolute size-6 border-marigold'
  return (
    <div className="surface-dark relative rounded-2xl bg-ink px-5 py-4 shadow-raised">
      <span aria-hidden className={`${corner} top-2.5 left-2.5 rounded-tl-md border-t-[3px] border-l-[3px]`} />
      <span aria-hidden className={`${corner} top-2.5 right-2.5 rounded-tr-md border-t-[3px] border-r-[3px]`} />
      <span aria-hidden className={`${corner} bottom-2.5 left-2.5 rounded-bl-md border-b-[3px] border-l-[3px]`} />
      <span aria-hidden className={`${corner} right-2.5 bottom-2.5 rounded-br-md border-r-[3px] border-b-[3px]`} />
      {children}
      {footer ? <div className="mt-3.5 flex justify-center">{footer}</div> : null}
    </div>
  )
}

/** The front of an ID card in the frame; a scanning line sweeps it while the photo is taken. */
export function IdCardCapture({ state }: { state: CheckState | 'idle' }) {
  const read = state === 'done'
  const value = read ? 'var(--color-green-700)' : 'color-mix(in srgb, var(--color-ink) 42%, transparent)'
  const rows = [
    { y: 54, w: 132 },
    { y: 72, w: 104 },
    { y: 90, w: 150 },
    { y: 108, w: 84 },
    { y: 126, w: 120 },
  ]
  return (
    <div className="relative mx-auto w-full max-w-[268px]">
      <svg viewBox="0 0 300 190" aria-hidden focusable="false" className="block w-full drop-shadow-[0_6px_10px_color-mix(in_srgb,var(--color-ink)_35%,transparent)]">
        <rect x="0.5" y="0.5" width="299" height="189" rx="12" fill="var(--color-tin-50)" stroke="color-mix(in srgb, var(--color-ink) 25%, transparent)" />
        <path d="M12.5.5h275a12 12 0 0 1 12 12V36H.5V12.5a12 12 0 0 1 12-12Z" fill="var(--color-green-700)" />
        <rect x="16" y="11" width="128" height="6" rx="3" fill="var(--color-tin)" opacity="0.85" />
        <rect x="16" y="22" width="84" height="4.5" rx="2.25" fill="var(--color-tin)" opacity="0.55" />
        <circle cx="276" cy="18" r="9" fill="none" stroke="var(--color-marigold)" strokeWidth="3" />
        <rect x="16" y="46" width="74" height="92" rx="6" fill="var(--color-tin-200)" stroke="color-mix(in srgb, var(--color-ink) 15%, transparent)" />
        <svg x="16" y="50" width="74" height="88" viewBox="0 0 120 140" preserveAspectRatio="xMidYMax meet">
          <Face />
        </svg>
        {rows.map((r) => (
          <g key={r.y}>
            <rect x="104" y={r.y - 8} width="34" height="4" rx="2" fill="color-mix(in srgb, var(--color-ink) 22%, transparent)" />
            <rect x="104" y={r.y} width={r.w} height="6.5" rx="3.25" fill={value} style={{ transition: 'fill 200ms ease-out' }} />
          </g>
        ))}
        <rect x="16" y="148" width="34" height="26" rx="4" fill="var(--color-marigold)" stroke="var(--color-marigold-600)" />
        <path d="M16 161h34M33 148v26M24 148v8M42 166v8" stroke="var(--color-marigold-600)" strokeWidth="1.5" />
        {[152, 163, 174].map((y, i) => (
          <rect key={y} x="64" y={y} width={[214, 196, 168][i]} height="4" rx="2" fill="color-mix(in srgb, var(--color-ink) 20%, transparent)" />
        ))}
      </svg>
      {state === 'running' ? (
        <span
          aria-hidden
          className="scan-line absolute inset-x-1 h-[3px] rounded-full bg-marigold shadow-[0_0_14px_3px_color-mix(in_srgb,var(--color-marigold)_65%,transparent)]"
        />
      ) : null}
      {read ? (
        <span
          aria-hidden
          data-reveal
          className="badge-pop absolute -top-2.5 -right-2.5 inline-flex size-9 items-center justify-center rounded-full border-2 border-ink bg-ok text-tin-50"
        >
          <Check className="size-5" strokeWidth={3} />
        </span>
      ) : null}
    </div>
  )
}

/** The selfie frame: a face inside an oval guide, with the blink counter under it. */
export function SelfieCapture({
  state,
  eyesClosed,
  counter,
}: {
  state: CheckState | 'idle'
  eyesClosed: boolean
  counter: string
}) {
  const ring =
    state === 'done' ? 'var(--color-ok)' : state === 'running' ? 'var(--color-marigold)' : 'color-mix(in srgb, var(--color-tin) 55%, transparent)'
  return (
    <Viewfinder
      footer={
        <span
          className={`tabular inline-flex min-h-9 items-center gap-2 rounded-full px-3.5 text-[15px] font-bold [&:lang(bn)]:text-[16px] ${
            state === 'done' ? 'bg-ok text-tin-50' : 'bg-tin/12 text-tin'
          }`}
        >
          <Eye aria-hidden className="size-[18px]" />
          {counter}
        </span>
      }
    >
      <div className="relative mx-auto aspect-[5/6] w-full max-w-[220px]">
        <svg viewBox="0 0 200 240" aria-hidden focusable="false" className="absolute inset-0 size-full">
          <defs>
            <clipPath id="selfie-oval">
              <ellipse cx="100" cy="116" rx="78" ry="104" />
            </clipPath>
          </defs>
          <ellipse cx="100" cy="116" rx="78" ry="104" fill="color-mix(in srgb, var(--color-tin) 8%, transparent)" />
          <g clipPath="url(#selfie-oval)">
            <svg x="16" y="38" width="168" height="196" viewBox="0 0 120 140">
              <Face eyesClosed={eyesClosed} />
            </svg>
          </g>
          <ellipse
            cx="100"
            cy="116"
            rx="78"
            ry="104"
            fill="none"
            stroke={ring}
            strokeWidth="4"
            strokeDasharray={state === 'done' ? undefined : '10 8'}
            style={{ transition: 'stroke 200ms ease-out' }}
          />
        </svg>
      </div>
    </Viewfinder>
  )
}

/** A small framed portrait for the face-match comparison. */
export function Portrait({ label, kind }: { label: string; kind: 'card' | 'selfie' }) {
  return (
    <figure className="grid justify-items-center gap-1.5">
      <div
        className={`overflow-hidden border-2 border-ink/80 bg-tin-200 ${
          kind === 'card' ? 'h-[92px] w-[76px] rounded-[8px]' : 'size-[92px] rounded-full bg-ink'
        }`}
      >
        <Face className={kind === 'card' ? 'mt-1 h-full w-full' : 'mt-2 h-full w-full'} />
      </div>
      <figcaption className="text-[14px] leading-tight font-semibold text-ink-muted [&:lang(bn)]:text-[15px]">{label}</figcaption>
    </figure>
  )
}

const METAL: Record<Badge, string> = {
  bronze: 'bg-bronze',
  silver: 'bg-[radial-gradient(circle_at_35%_28%,var(--color-tin-50),var(--color-silver)_55%,var(--color-tin-300))]',
  gold: 'bg-marigold',
}

/** An enamel medal: a metal disc with the rosette at its heart, on pink and sky ribbons. */
export function Medal({ badge, size = 'lg' }: { badge: Badge; size?: 'lg' | 'sm' }) {
  const lg = size === 'lg'
  return (
    <span aria-hidden className={`relative inline-flex shrink-0 justify-center ${lg ? 'h-[128px] w-[112px]' : 'h-12 w-10'}`}>
      <svg viewBox="0 0 112 128" className="absolute inset-0 size-full" focusable="false">
        <path d="M30 60 14 122l20-10 12 16 14-58Z" fill="var(--color-pink)" />
        <path d="M82 60l16 62-20-10-12 16-14-58Z" fill="var(--color-sky)" />
        <path d="M30 60 14 122l20-10" fill="none" stroke="var(--color-ink)" strokeOpacity="0.25" strokeWidth="1.5" />
      </svg>
      <span
        className={`relative inline-flex items-center justify-center rounded-full border-ink ${METAL[badge]} ${
          lg ? 'mt-0 size-[96px] border-[3px] shadow-[0_3px_0_color-mix(in_srgb,var(--color-ink)_35%,transparent)]' : 'size-9 border-2'
        }`}
      >
        <span className={`absolute rounded-full border border-ink/25 ${lg ? 'inset-[7px]' : 'inset-[3px]'}`} />
        <Rosette tone="tin" className={lg ? 'size-14' : 'size-6'} />
      </span>
    </span>
  )
}
