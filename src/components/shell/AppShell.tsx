'use client'

import { CalendarCheck, House, NotebookPen, UserRound } from 'lucide-react'
import { PhoneShell } from './PhoneShell'
import type { NavItem } from './NavLinks'

const tabs: NavItem[] = [
  { href: '/app', label: (t) => t.common.nav.home, icon: House, prefixes: ['/app'], exact: true },
  {
    href: '/app/book',
    label: (t) => t.common.nav.book,
    icon: NotebookPen,
    prefixes: ['/app/book', '/app/matches', '/app/workers', '/app/contract'],
  },
  { href: '/app/attendance', label: (t) => t.common.nav.attendance, icon: CalendarCheck, prefixes: ['/app/attendance'] },
  { href: '/app/profile', label: (t) => t.common.nav.account, icon: UserRound, prefixes: ['/app/profile'] },
]

/** Household app frame: Home / Book / Attendance / Account. */
export function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <PhoneShell area="customerArea" tabs={tabs}>
      {children}
    </PhoneShell>
  )
}
