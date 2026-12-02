'use client'

import { BriefcaseBusiness, House, ShieldCheck, Wallet } from 'lucide-react'
import { PhoneShell } from './PhoneShell'
import type { NavItem } from './NavLinks'

const tabs: NavItem[] = [
  { href: '/partner', label: (t) => t.common.nav.home, icon: House, prefixes: ['/partner'], exact: true },
  { href: '/partner/jobs', label: (t) => t.common.nav.jobs, icon: BriefcaseBusiness, prefixes: ['/partner/jobs'] },
  { href: '/partner/earnings', label: (t) => t.common.nav.earnings, icon: Wallet, prefixes: ['/partner/earnings'] },
  { href: '/partner/verify', label: (t) => t.common.nav.verify, icon: ShieldCheck, prefixes: ['/partner/verify'] },
]

/** Worker "Partner" app frame: Home / Jobs / Earnings / Verify. */
export function PartnerShell({ children }: { children: React.ReactNode }) {
  return (
    <PhoneShell area="partnerArea" tabs={tabs}>
      {children}
    </PhoneShell>
  )
}
