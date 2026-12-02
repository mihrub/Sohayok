import { Hero } from '@/components/features/landing/Hero'
import { HowItWorks } from '@/components/features/landing/HowItWorks'
import { LandingFooter } from '@/components/features/landing/LandingFooter'
import { LandingNav } from '@/components/features/landing/LandingNav'
import { ServiceCards } from '@/components/features/landing/ServiceCards'

/** Landing (Persuade): a painted rickshaw back-panel that works. */
export default function Home() {
  return (
    <>
      <LandingNav />
      <main id="content">
        <Hero />
        <ServiceCards />
        <HowItWorks />
      </main>
      <LandingFooter />
    </>
  )
}
