'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Gift } from 'lucide-react'
import { ActionDock, Col, screenRoot } from '@/components/features/booking/parts'
import { Button } from '@/components/ui/Button'
import { useLang } from '@/i18n/LanguageProvider'
import type { WorkerMe, WorkerScore } from '@/types/api'
import type { Lesson } from '@/types/domain'
import { QuizSheet } from './QuizSheet'
import { Reviews } from './Reviews'
import { ScoreBreakdown } from './ScoreBreakdown'
import { ScoreHero } from './ScoreHero'
import { TierLadder } from './TierLadder'
import { Training } from './Training'

const reducedMotion = () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches

type Props = { me: WorkerMe; score: WorkerScore; lessons: Lesson[] }

/** The worker's Trust Score: the plate, the career ladder, how the score is made, reviews and training. */
export function ScoreScreen({ me, score, lessons }: Props) {
  const { t, pick } = useLang()
  const router = useRouter()
  const [quizFor, setQuizFor] = useState<Lesson['id'] | null>(null)
  const [quizOpen, setQuizOpen] = useState(false)

  // The course the API suggests for her next tier; with none left, the course need is met.
  const course = score.suggestion
  const courseDone = course === null || (lessons.find((l) => l.id === course)?.completed ?? false)
  // The plate shows the tier and rating the score was computed with.
  const worker = { ...me, tier: score.tier, rating: score.rating }

  const goToCourse = () => {
    if (!course) return
    const row = document.getElementById(`lesson-${course}`)
    row?.scrollIntoView({ block: 'center', behavior: reducedMotion() ? 'auto' : 'smooth' })
    row?.querySelector<HTMLButtonElement>('[data-start]')?.focus({ preventScroll: true })
  }

  return (
    <div className={`${screenRoot} gap-6`}>
      <Col>
        <ScoreHero worker={worker} before={score.before} after={score.after} />
        <TierLadder worker={worker} tiers={score.tiers} nextStep={score.nextStep} courseDone={courseDone} onGoToCourse={goToCourse} />
      </Col>

      <Col side>
        <ScoreBreakdown components={score.components} total={score.after} />
        <Reviews worker={worker} reviews={score.reviews} flagged={score.flaggedReview} onAppealed={() => router.refresh()} />
        <Training
          lessons={lessons}
          course={course}
          onStart={(id) => {
            setQuizFor(id)
            setQuizOpen(true)
          }}
        />
      </Col>

      <QuizSheet
        lesson={lessons.find((l) => l.id === quizFor) ?? null}
        open={quizOpen}
        onOpenChange={setQuizOpen}
        onPassed={() => router.refresh()}
        worker={pick(me.name)}
      />

      <ActionDock>
        <Button href="/partner/benefits" size="lg" className="w-full">
          <Gift aria-hidden />
          {t.score.dock}
        </Button>
      </ActionDock>
    </div>
  )
}
