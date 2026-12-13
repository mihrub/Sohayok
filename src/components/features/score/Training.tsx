'use client'

import { Award, CircleCheck, Clock, Play } from 'lucide-react'
import { SectionTitle, smallText } from '@/components/features/booking/parts'
import { fill } from '@/components/features/landing/parts'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { Progress } from '@/components/ui/Progress'
import { useLang } from '@/i18n/LanguageProvider'
import type { Lesson } from '@/types/domain'
import { LESSON_ICONS } from './parts'

type Props = {
  lessons: Lesson[]
  /** The course that most helps her toward the next tier: marked as the key one. */
  course: Lesson['id'] | null
  onStart: (id: Lesson['id']) => void
}

/** Five lessons: done ones carry their score and certificate; the rest start a short quiz. */
export function Training({ lessons, course, onStart }: Props) {
  const { t, pick, fmt } = useLang()
  const tr = t.score.training
  const done = lessons.filter((l) => l.completed).length

  return (
    <section id="training" aria-labelledby="training-title" className="grid scroll-mt-20 gap-3">
      <SectionTitle id="training-title">{tr.title}</SectionTitle>
      <Card pad="none" className="grid">
        <div className="px-4 pt-4 pb-3">
          <Progress value={done} max={lessons.length} label={tr.progress} />
        </div>
        <ul className="grid">
          {lessons.map((l) => {
            const Icon = LESSON_ICONS[l.id]
            const key = l.id === course && !l.completed
            const title = pick(l.title)
            return (
              <li
                key={l.id}
                id={`lesson-${l.id}`}
                data-testid="lesson"
                className={`grid scroll-mt-24 grid-cols-[auto_minmax(0,1fr)] gap-x-3 gap-y-2 border-t px-4 py-3.5 ${
                  key ? 'border-marigold-600 bg-marigold/12' : 'border-tin-200'
                }`}
              >
                <span
                  aria-hidden
                  className={`inline-flex size-12 items-center justify-center rounded-2xl ${l.completed ? 'bg-green-700 text-marigold' : 'bg-tin-200 text-green-700'}`}
                >
                  <Icon className="size-6" strokeWidth={2.1} />
                </span>
                <div className="grid min-w-0 gap-1">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                    <p className="text-[16.5px] leading-snug font-bold [&:lang(bn)]:text-[17.5px]">{title}</p>
                    {key ? (
                      <span className="inline-flex min-h-6 items-center rounded-full bg-ink px-2 text-[12.5px] leading-tight font-bold text-marigold [&:lang(bn)]:text-[13.5px]">
                        {tr.forTier3}
                      </span>
                    ) : null}
                  </div>
                  <p className={`${smallText} tabular flex flex-wrap items-center gap-x-3 gap-y-0.5`}>
                    <span className="inline-flex items-center gap-1 text-ink-muted">
                      <Clock aria-hidden className="size-4 shrink-0" />
                      {fill(tr.minutes, { n: fmt.num(l.minutes) })}
                    </span>
                    {l.completed ? (
                      <span className="inline-flex items-center gap-1 font-semibold text-ok-700">
                        <CircleCheck aria-hidden className="size-4 shrink-0" strokeWidth={2.4} />
                        {fill(tr.done, { score: fmt.num(l.score ?? 0) })}
                      </span>
                    ) : (
                      <span className="text-ink-muted">{tr.notStarted}</span>
                    )}
                  </p>
                  {l.completed ? (
                    <p className="mt-0.5">
                      <span className="inline-flex min-h-8 items-center gap-1.5 rounded-lg border border-marigold-700/50 bg-marigold/18 px-2.5 text-[14px] leading-tight font-semibold text-ink [&:lang(bn)]:text-[15px]">
                        <Award aria-hidden className="size-4 shrink-0 text-marigold-700" strokeWidth={2.4} />
                        {l.certificate ? pick(l.certificate) : fill(tr.certificate, { lesson: title })}
                      </span>
                    </p>
                  ) : null}
                </div>
                {l.completed ? null : (
                  <Button
                    data-start={l.id}
                    variant={key ? 'primary' : 'secondary'}
                    className={key ? 'col-start-2 w-full' : 'col-start-2 justify-self-start border-green-700! bg-transparent! text-green-700! shadow-none! hover:bg-green-700/8!'}
                    onClick={() => onStart(l.id)}
                    aria-label={`${tr.start}: ${title}`}
                  >
                    <Play aria-hidden />
                    {tr.start}
                  </Button>
                )}
              </li>
            )
          })}
        </ul>
      </Card>
    </section>
  )
}
