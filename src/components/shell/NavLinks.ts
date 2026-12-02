import type { LucideIcon } from 'lucide-react'
import type { Messages } from '@/i18n/types'

export type NavItem = {
  href: string
  label: (t: Messages) => string
  icon: LucideIcon
  /** Path prefixes that keep this item active. `exact` items match only their own path. */
  prefixes: string[]
  exact?: boolean
}

export function isActive(pathname: string, item: NavItem): boolean {
  const path = pathname.length > 1 ? pathname.replace(/\/$/, '') : pathname
  if (item.exact) return path === item.href
  return item.prefixes.some((p) => path === p || path.startsWith(`${p}/`))
}
