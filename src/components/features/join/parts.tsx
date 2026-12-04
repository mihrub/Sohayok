'use client'

import { Check, type LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'

type ChoiceProps = {
  type: 'radio' | 'checkbox'
  name?: string
  checked: boolean
  onChange: () => void
  icon?: LucideIcon
  disabled?: boolean
  /** `sm` keeps short labels on one line where four choices share a row pair. */
  size?: 'md' | 'sm'
  children: ReactNode
}

/** A big tappable choice: a native radio or checkbox inside its label, painted green when chosen. */
export function Choice({ type, name, checked, onChange, icon: Icon, disabled, size = 'md', children }: ChoiceProps) {
  return (
    <label
      className={
        'press flex cursor-pointer items-center rounded-xl border-2 leading-snug font-semibold select-none ' +
        (size === 'sm'
          ? 'min-h-11 gap-2 px-2.5 py-1.5 text-[15px] [&:lang(bn)]:text-[15.5px] '
          : 'min-h-12 gap-2.5 px-3 py-2 text-[15.5px] [&:lang(bn)]:text-[16.5px] ') +
        // Chosen colours follow the `checked` prop, not `:has(:checked)`, so the
        // radio that was just unchecked always drops its colour (older Safari kept it).
        (checked ? 'border-green-700 bg-green-700 text-tin ' : 'border-tin-300 bg-tin-50 text-ink hover:border-green-700/60 ') +
        'has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-ink ' +
        'has-[:disabled]:cursor-not-allowed has-[:disabled]:opacity-55'
      }
    >
      <input type={type} name={name} checked={checked} disabled={disabled} onChange={onChange} className="sr-only" />
      <span
        aria-hidden
        className={`inline-flex size-5 shrink-0 items-center justify-center border-2 ${type === 'radio' ? 'rounded-full' : 'rounded-[5px]'} ${
          checked ? 'border-marigold bg-marigold text-ink' : 'border-ink-muted/60 bg-tin-50'
        }`}
      >
        {checked ? <Check className="size-3.5" strokeWidth={3.5} /> : null}
      </span>
      {Icon ? <Icon aria-hidden className={`size-5 shrink-0 ${checked ? 'text-marigold' : 'text-green-700'}`} /> : null}
      <span className="min-w-0">{children}</span>
    </label>
  )
}

export function Waveform() {
  const heights = [0.45, 0.8, 1, 0.6, 0.9, 0.5, 0.75, 0.4, 0.65]
  return (
    <span aria-hidden className="flex h-8 items-center gap-[3px]">
      {heights.map((h, i) => (
        <span
          key={i}
          className="voice-bar w-[4px] rounded-full bg-marigold"
          style={{ height: `${h * 100}%`, animationDelay: `${i * 70}ms` }}
        />
      ))}
    </span>
  )
}
