import { FaqSection } from '@/components/features/landing/FaqSection'
import { Hero } from '@/components/features/landing/Hero'
import { ImpactStrip } from '@/components/features/landing/ImpactStrip'
import { LandingFooter } from '@/components/features/landing/LandingFooter'
import { LandingNav } from '@/components/features/landing/LandingNav'
import { NgoSupport } from '@/components/features/landing/NgoSupport'
import { ServiceCards } from '@/components/features/landing/ServiceCards'
import { Statement } from '@/components/features/landing/Statement'
import { TrustTestimonials } from '@/components/features/landing/TrustTestimonials'
import { WorkerHighlights } from '@/components/features/landing/WorkerHighlights'

/** Landing (Persuade): a storybook spread in colour bands, with the real app on the table. */
export default function Home() {
  return (
    <>
      <LandingNav />
      <main id="content">
        <Hero />
        <ServiceCards showPromises={false} />
        <Statement />
        <WorkerHighlights />
        <div className="surface-dark bg-teal-deep py-20 text-paper md:py-28 lg:py-32">
          <TrustTestimonials />
          <ImpactStrip />
        </div>
        <NgoSupport />
        <FaqSection />
      </main>
      <LandingFooter />
    </>
  )
}
