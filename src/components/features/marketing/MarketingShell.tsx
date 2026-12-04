'use client'

import type { ReactNode } from 'react'
import { LandingFooter } from '@/components/features/landing/LandingFooter'
import { LandingNav } from '@/components/features/landing/LandingNav'

/** Shared public page frame: unified navbar, main landmark, and landing footer. */
export function MarketingShell({ children }: { children: ReactNode }) {
  return (
    <>
      <LandingNav />
      <main id="content">{children}</main>
      <LandingFooter />
    </>
  )
}
