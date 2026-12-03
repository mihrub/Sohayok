'use client'

import { cloneElement, isValidElement, useId, type ReactElement, type ReactNode } from 'react'

/** Shared look for text inputs, selects and textareas placed inside a Field. */
export const inputClass =
  'block w-full min-h-11 rounded-[10px] border border-tin-300 bg-tin-50 px-3.5 py-2.5 text-base leading-normal text-ink ' +
  'shadow-[inset_0_1px_2px_color-mix(in_srgb,var(--color-ink)_6%,transparent)] transition-[border-color,box-shadow] duration-150 ease-out ' +
  'placeholder:text-ink-muted hover:border-ink-muted/60 ' +
  'focus-visible:border-green-700 focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-green-700/35 ' +
  'aria-invalid:border-alert disabled:cursor-not-allowed disabled:bg-tin-200 disabled:text-ink-muted'

type FieldProps = {
  label: ReactNode
  hint?: ReactNode
  /** Shown instead of the hint and marks the control invalid. */
  error?: ReactNode
  className?: string
  children: ReactNode
}

type ControlProps = { id?: string; 'aria-describedby'?: string; 'aria-invalid'?: boolean }

export function Field({ label, hint, error, className = '', children }: FieldProps) {
  const autoId = useId()
  const child = isValidElement<ControlProps>(children) ? (children as ReactElement<ControlProps>) : null
  const controlId = child?.props.id ?? `${autoId}-control`
  const noteId = `${autoId}-note`
  const note = error ?? hint

  const control = child
    ? cloneElement(child, {
        id: controlId,
        'aria-describedby':
          [child.props['aria-describedby'], note ? noteId : null].filter(Boolean).join(' ') || undefined,
        'aria-invalid': error ? true : child.props['aria-invalid'],
      })
    : children

  return (
    <div className={`grid gap-1.5 ${className}`.trim()}>
      <label htmlFor={child ? controlId : undefined} className="text-[15px] font-semibold leading-snug text-ink">
        {label}
      </label>
      {control}
      {note ? (
        <p id={noteId} role={error ? 'alert' : undefined} className={`text-sm leading-snug ${error ? 'font-medium text-alert-700' : 'text-ink-muted'}`}>
          {note}
        </p>
      ) : null}
    </div>
  )
}
