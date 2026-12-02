import { Calculator } from '@/components/features/landing/Calculator'
import { Hero } from '@/components/features/landing/Hero'
import { Hotline } from '@/components/features/landing/Hotline'
import { HowItWorks } from '@/components/features/landing/HowItWorks'
import { ImpactStrip } from '@/components/features/landing/ImpactStrip'
import { LandingFooter } from '@/components/features/landing/LandingFooter'
import { LandingNav } from '@/components/features/landing/LandingNav'
import { ServiceCards } from '@/components/features/landing/ServiceCards'
import { TrustStrip } from '@/components/features/landing/TrustStrip'

/** Landing (Persuade): a painted rickshaw back-panel that works. */
export default function Home() {
  return (
    <>
      <LandingNav />
      <main id="content">
        <Hero />
        <ServiceCards />
        <HowItWorks />
        <Calculator />
        <div className="surface-dark bg-green-900 py-20 md:py-28">
          <TrustStrip />
          <ImpactStrip />
        </div>
        <Hotline />
      </main>
      <LandingFooter />
    </>
  )
}
