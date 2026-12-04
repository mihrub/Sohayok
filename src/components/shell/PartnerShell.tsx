'use client'

import { Award, Gift, House, PhoneCall, Wallet } from 'lucide-react'
import { PhoneShell } from './PhoneShell'
import type { NavItem } from './NavLinks'

const tabs: NavItem[] = [
  {
    href: '/partner',
    label: (t) => t.common.nav.home,
    icon: House,
    prefixes: ['/partner', '/partner/join', '/partner/verify'],
    exact: true,
  },
  { href: '/partner/hotline', label: (t) => t.common.nav.hotline, icon: PhoneCall, prefixes: ['/partner/hotline'] },
  { href: '/partner/score', label: (t) => t.common.nav.score, icon: Award, prefixes: ['/partner/score'] },
  { href: '/partner/benefits', label: (t) => t.common.nav.benefits, icon: Gift, prefixes: ['/partner/benefits'] },
  { href: '/partner/wallet', label: (t) => t.common.nav.wallet, icon: Wallet, prefixes: ['/partner/wallet'] },
]

/** Worker app frame: Home / Hotline / Score / Benefits / Wallet. */
export function PartnerShell({ children }: { children: React.ReactNode }) {
  return (
    <PhoneShell area="partnerArea" tabs={tabs}>
      {children}
    </PhoneShell>
  )
}
