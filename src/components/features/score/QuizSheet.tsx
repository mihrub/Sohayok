'use client'

import { useState, type CSSProperties } from 'react'
import { ArrowRight, Award, CircleCheck, CircleX, RotateCcw } from 'lucide-react'
import { DEMO_TODAY, bodyText, dateLabel, smallText } from '@/components/features/booking/parts'
import { Tag, fill } from '@/components/features/landing/parts'
import { Button } from '@/components/ui/Button'
import { Sheet } from '@/components/ui/Sheet'
import type { Lesson } from '@/data'
import { useLang } from '@/i18n/LanguageProvider'

export type QuizLesson = Exclude<Lesson['id'], 'hygiene' | 'cooking'>

/** Where the right answer sits for each question, so it is not always first. */
const RIGHT_FIRST = [false, true, false]
const PASS = 2

type Props = {
  lesson: Lesson | null
  open: boolean
  onOpenChange: (open: boolean) => void
  /** Called once, when she closes the sheet after passing, with her score in percent. */
  onPassed: (id: Lesson['id'], score: number) => void
  worker: string
}

/**
 * A three-question quiz with two big answers each. A tap locks the answer and
 * shows right or wrong at once (the right one turns green); two of three
 * right earns the certificate.
 */
export function QuizSheet({ lesson, open, onOpenChange, onPassed, worker }: Props) {
  const { t, pick } = useLang()
  const q = t.score.quiz
  const title = lesson ? pick(lesson.title) : ''

  return (
    <Sheet open={open} onOpenChange={onOpenChange} title={fill(q.title, { lesson: title })} description={q.body}>
      {lesson && lesson.id in q.questions ? (
        // Keyed by lesson: opening another lesson's quiz starts fresh
        <Quiz key={lesson.id} lesson={lesson} title={title} worker={worker} onDone={(score) => {
          if (score !== null) onPassed(lesson.id, score)
          onOpenChange(false)
        }} />
      ) : null}
    </Sheet>
  )
}

function Quiz({ lesson, title, worker, onDone }: { lesson: Lesson; title: string; worker: string; onDone: (score: number | null) => void }) {
  const { t, lang, fmt } = useLang()
  const q = t.score.quiz
  const questions = q.questions[lesson.id as QuizLesson]
  const [index, setIndex] = useState(0)
  const [picks, setPicks] = useState<(boolean | null)[]>(() => questions.map(() => null))
  const finished = index >= questions.length
  const right = picks.filter(Boolean).length
  const passed = right >= PASS
  const percent = Math.round((right / questions.length) * 100)

  if (finished) {
    return (
      <div className="grid gap-4 pt-1 pb-3">
        <p role="status" className="tabular text-center text-[17px] leading-snug font-bold [&:lang(bn)]:text-[18px]">
          {fill(q.result, { n: fmt.num(right), total: fmt.num(questions.length) })} · {fmt.num(percent)}%
        </p>
        {passed ? (
          // The certificate: a painted double rule, the medal settling in on top
          <div className="relative rounded-2xl border-[3px] border-green-700 bg-tin-50 p-1.5 shadow-card">
            <div className="grid justify-items-center gap-1.5 rounded-xl border-[1.5px] border-pink px-4 pt-5 pb-4 text-center">
              <span
                data-reveal
                aria-hidden
                className="badge-pop inline-flex size-16 items-center justify-center rounded-full border-[3px] border-ink bg-marigold text-ink shadow-[0_3px_0_var(--color-marigold-700)]"
                style={{ '--reveal-delay': '40ms' } as CSSProperties}
              >
                <Award className="size-8" strokeWidth={2.3} />
              </span>
              <p className="text-[1.3rem] leading-snug font-bold text-green-700 [&:lang(bn)]:text-[1.4rem]">{q.passTitle}</p>
              <p className={`${bodyText} font-semibold text-ink`}>{fill(t.score.training.certificate, { lesson: title })}</p>
              <p className={`${smallText} tabular text-ink-muted`}>
                {worker} · {dateLabel(DEMO_TODAY, lang)}
              </p>
              <Tag className="mt-1">{q.demo}</Tag>
            </div>
          </div>
        ) : (
          <div className="grid justify-items-center gap-1 rounded-2xl border-2 border-marigold-700 bg-marigold/25 px-4 py-5 text-center">
            <p className="text-[1.3rem] leading-snug font-bold [&:lang(bn)]:text-[1.4rem]">{q.failTitle}</p>
            <p className={`${bodyText} text-ink`}>{q.failBody}</p>
          </div>
        )}
        {passed ? (
          <Button size="lg" className="w-full" onClick={() => onDone(percent)}>
            {q.close}
          </Button>
        ) : (
          <Button
            size="lg"
            className="w-full"
            onClick={() => {
              setPicks(questions.map(() => null))
              setIndex(0)
            }}
          >
            <RotateCcw aria-hidden />
            {q.retry}
          </Button>
        )}
      </div>
    )
  }

  const item = questions[index]
  const picked = picks[index]
  const answered = picked !== null
  const options = RIGHT_FIRST[index % RIGHT_FIRST.length]
    ? [{ text: item.right, right: true }, { text: item.wrong, right: false }]
    : [{ text: item.wrong, right: false }, { text: item.right, right: true }]
  const letters = lang === 'bn' ? ['ক', 'খ'] : ['A', 'B']
  const last = index === questions.length - 1

  const choose = (right: boolean) => {
    if (answered) return
    setPicks((p) => p.map((v, i) => (i === index ? right : v)))
  }

  return (
    <div className="grid gap-4 pb-3">
      {/* Progress: one painted segment per question */}
      <div className="grid gap-1.5">
        <p className={`${smallText} tabular font-semibold text-ink-muted`}>{fill(q.step, { n: fmt.num(index + 1), total: fmt.num(questions.length) })}</p>
        <div aria-hidden className="grid grid-cols-3 gap-1.5">
          {questions.map((_, i) => (
            <span
              key={i}
              className={`h-1.5 rounded-full transition-colors duration-200 ease-out ${
                i < index || (i === index && answered) ? (picks[i] ? 'bg-ok' : 'bg-marigold-600') : i === index ? 'bg-green-700/35' : 'bg-tin-200'
              }`}
            />
          ))}
        </div>
      </div>

      <p id="quiz-question" className="text-[19px] leading-snug font-bold [&:lang(bn)]:text-[20px]">
        {item.q}
      </p>

      <div role="group" aria-labelledby="quiz-question" className="grid gap-2.5">
        {options.map((o, i) => {
          const chosen = answered && (picked === o.right)
          const showRight = answered && o.right
          const showWrong = answered && chosen && !o.right
          const tone = showRight
            ? 'border-ok-700 bg-ok/12 text-ink'
            : showWrong
              ? 'border-alert bg-alert/8 text-ink'
              : answered
                ? 'border-tin-300 bg-tin-50 text-ink-muted'
                : 'border-tin-300 bg-tin-50 text-ink hover:border-green-700/60 hover:bg-tin'
          return (
            <button
              key={o.text}
              type="button"
              data-answer
              {...(o.right ? { 'data-right': true } : {})}
              aria-disabled={answered}
              onClick={() => choose(o.right)}
              className={`press flex min-h-16 w-full items-center gap-3 rounded-2xl border-2 px-3 py-3 text-left aria-disabled:cursor-default ${tone}`}
            >
              <span
                aria-hidden
                className={`inline-flex size-10 shrink-0 items-center justify-center rounded-full text-[17px] font-bold ${
                  showRight ? 'bg-ok-700 text-tin-50' : showWrong ? 'bg-alert text-tin-50' : 'bg-tin-200 text-green-700'
                }`}
              >
                {showRight ? <CircleCheck className="size-6" strokeWidth={2.4} /> : showWrong ? <CircleX className="size-6" strokeWidth={2.4} /> : letters[i]}
              </span>
              <span className="flex-1 text-[17px] leading-snug font-semibold [&:lang(bn)]:text-[18px]">{o.text}</span>
            </button>
          )
        })}
      </div>

      <p role="status" className={`${smallText} min-h-[1.5em] font-semibold ${picked ? 'text-ok-700' : 'text-ink'}`}>
        {answered ? (picked ? q.right : q.wrong) : ''}
      </p>

      <Button size="lg" className="w-full" disabled={!answered} onClick={() => setIndex((n) => n + 1)}>
        {last ? q.finish : q.next}
        <ArrowRight aria-hidden />
      </Button>
    </div>
  )
}
