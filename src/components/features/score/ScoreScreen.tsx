'use client'

import { useState } from 'react'
import { Gift } from 'lucide-react'
import { ActionDock, Col, screenRoot } from '@/components/features/booking/parts'
import { Button } from '@/components/ui/Button'
import { getDemoWorkerId, getScore, getTraining, getWorker, type Lesson } from '@/data'
import { useLang } from '@/i18n/LanguageProvider'
import { TIER3_LESSON } from './parts'
import { QuizSheet } from './QuizSheet'
import { Reviews } from './Reviews'
import { ScoreBreakdown } from './ScoreBreakdown'
import { ScoreHero } from './ScoreHero'
import { TierLadder } from './TierLadder'
import { Training } from './Training'

const worker = getWorker(getDemoWorkerId())!
const score = getScore(worker.id)
const LESSONS = getTraining()

const reducedMotion = () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches

/** The worker's Trust Score: the plate, the career ladder, how the score is made, reviews and training. */
export function ScoreScreen() {
  const { t, pick } = useLang()
  const [appealed, setAppealed] = useState(false)
  const [passed, setPassed] = useState<Partial<Record<Lesson['id'], number>>>({})
  const [quizFor, setQuizFor] = useState<Lesson['id'] | null>(null)
  const [quizOpen, setQuizOpen] = useState(false)

  const lessons: Lesson[] = LESSONS.map((l) =>
    passed[l.id] !== undefined && !l.completed
      ? // A certificate just earned is named from the lesson ("<lesson> certificate")
        { ...l, completed: true, score: passed[l.id]!, certificate: null }
      : l,
  )
  const courseDone = lessons.find((l) => l.id === TIER3_LESSON)?.completed ?? false

  const goToCourse = () => {
    const row = document.getElementById(`lesson-${TIER3_LESSON}`)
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
      <Reviews worker={worker} reviews={score.reviews} flagged={score.flaggedReview} appealed={appealed} onAppealed={() => setAppealed(true)} />
      <Training
        lessons={lessons}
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
        onPassed={(id, s) => setPassed((p) => ({ ...p, [id]: s }))}
        worker={pick(worker.name)}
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
