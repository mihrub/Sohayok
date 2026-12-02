'use client'

import { HeartPulse, House, MessageSquarePlus, UserRound } from 'lucide-react'
import { PhoneShell } from './PhoneShell'
import type { NavItem } from './NavLinks'

const tabs: NavItem[] = [
  { href: '/app', label: (t) => t.common.nav.home, icon: House, prefixes: ['/app'], exact: true },
  {
    href: '/app/request',
    label: (t) => t.common.nav.request,
    icon: MessageSquarePlus,
    prefixes: ['/app/request', '/app/matches', '/app/workers', '/app/book'],
  },
  { href: '/app/care', label: (t) => t.common.nav.care, icon: HeartPulse, prefixes: ['/app/care'] },
  { href: '/app/profile', label: (t) => t.common.nav.profile, icon: UserRound, prefixes: ['/app/profile'] },
]

/** Customer app frame: Home / Request / Care / Profile. */
export function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <PhoneShell area="customerArea" tabs={tabs}>
      {children}
    </PhoneShell>
  )
}
