import Link from 'next/link'
import type { AnchorHTMLAttributes, ButtonHTMLAttributes, ReactNode } from 'react'

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger'
export type ButtonSize = 'md' | 'lg'

type Common = {
  variant?: ButtonVariant
  size?: ButtonSize
  className?: string
  children?: ReactNode
}

type AsButton = Common & ButtonHTMLAttributes<HTMLButtonElement> & { href?: undefined }
type AsLink = Common & Omit<AnchorHTMLAttributes<HTMLAnchorElement>, 'href'> & { href: string }

export type ButtonProps = AsButton | AsLink

const base =
  'press inline-flex items-center justify-center gap-2 rounded-[10px] border font-semibold leading-tight ' +
  'select-none whitespace-nowrap no-underline ' +
  'disabled:cursor-not-allowed disabled:opacity-45 aria-disabled:cursor-not-allowed aria-disabled:opacity-45 ' +
  '[&_svg]:size-[1.15em] [&_svg]:shrink-0'

const sizes: Record<ButtonSize, string> = {
  md: 'min-h-11 px-4 py-2 text-[15px]',
  lg: 'min-h-13 px-6 py-2.5 text-[17px]',
}

const variants: Record<ButtonVariant, string> = {
  primary:
    'border-marigold-600 bg-marigold text-ink shadow-[0_1px_2px_color-mix(in_srgb,var(--color-ink)_18%,transparent)] hover:bg-marigold-600',
  secondary:
    'border-green-700 bg-green-700 text-tin shadow-[0_1px_2px_color-mix(in_srgb,var(--color-ink)_18%,transparent)] hover:border-green-800 hover:bg-green-800',
  ghost: 'border-transparent bg-transparent text-current hover:bg-current/8',
  danger: 'border-alert bg-alert text-tin shadow-[0_1px_2px_color-mix(in_srgb,var(--color-ink)_18%,transparent)] hover:border-alert-700 hover:bg-alert-700',
}

export function buttonClass(variant: ButtonVariant = 'primary', size: ButtonSize = 'md', className = '') {
  return `${base} ${sizes[size]} ${variants[variant]} ${className}`.trim()
}

export function Button(props: ButtonProps) {
  if (props.href !== undefined) {
    const { variant, size, className, children, href, ...rest } = props
    return (
      <Link href={href} className={buttonClass(variant, size, className)} {...rest}>
        {children}
      </Link>
    )
  }
  const { variant, size, className, children, type = 'button', ...rest } = props
  return (
    <button type={type} className={buttonClass(variant, size, className)} {...rest}>
      {children}
    </button>
  )
}
