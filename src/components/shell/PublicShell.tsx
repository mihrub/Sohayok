'use client'

import { LandingNav } from '@/components/features/landing/LandingNav'
import { SyntheticNote } from './SyntheticNote'

/** Simple public frame for pages outside the apps (the SDG impact dashboard). */
export function PublicShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col bg-tin">
      <LandingNav />
      <main id="content" className="mx-auto w-full max-w-5xl flex-1 px-4 py-6 md:px-8 md:py-10">
        {children}
      </main>
      <footer className="border-t border-tin-300 px-4 pt-4 pb-32 md:px-8 md:pb-4">
        <div className="mx-auto w-full max-w-5xl">
          <SyntheticNote />
        </div>
      </footer>
    </div>
  )
}
