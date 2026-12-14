'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { dateLabel } from '@/components/features/booking/parts'
import { clock, digits, fill } from '@/components/features/landing/parts'
import { getSupportThread } from '@/data'
import { formatPercent, formatTaka } from '@/i18n/format'
import { useLang } from '@/i18n/LanguageProvider'
import { bn } from '@/i18n/messages/bn'
import { en } from '@/i18n/messages/en'
import type { Lang } from '@/i18n/types'
import type { SupportCase, SupportFacts } from '@/types/api'
import type { Localized } from '@/types/domain'

const M = { bn, en }
/** The assistant's fixed lines: its greeting and the wage question. */
const THREAD = getSupportThread()

const both = (f: (lang: Lang) => string): Localized => ({ bn: f('bn'), en: f('en') })

/** Answers from the caller's own records, in both languages. A household gets the general answer. */
function answersFrom(f: SupportFacts) {
  const worker = f.booking !== null
  return {
    worker,
    booking: both((l) => {
      const a = M[l].support.chat.answers
      if (!f.booking) return a.bookingHousehold
      const { today, next } = f.booking
      const parts: string[] = []
      if (today) {
        parts.push(fill(a.bookingToday, { day: dateLabel(today.date, l, { weekday: true, year: false }), start: clock(today.start, l), end: clock(today.end, l) }))
        if (today.checkIn) parts.push(fill(a.bookingIn, { in: clock(today.checkIn.time, l) }))
        if (today.confirmation) parts.push(fill(a.bookingConfirmed, { confirmed: clock(today.confirmation.time, l) }))
      } else parts.push(a.bookingNone)
      parts.push(next ? fill(a.bookingNext, { date: dateLabel(next.date, l, { weekday: true, year: false }), start: clock(next.start, l) }) : a.bookingNoNext)
      return parts.join(' ')
    }),
    wage: both((l) => {
      const a = M[l].support.chat.answers
      if (!worker) return a.wageHousehold
      return f.wage ? fill(a.wage, { amount: formatTaka(f.wage.amount, l), date: dateLabel(f.wage.date, l, { year: false }) }) : a.wageNone
    }),
    verify: both((l) => {
      const a = M[l].support.chat.answers
      const v = f.verify
      if (!worker) return a.verifyHousehold
      if (!v) return a.verifyNone
      if (v.status === 'approved' || v.status === 'auto_approved') return fill(a.verify, { face: formatPercent(v.faceMatch, l) })
      return v.status === 'rejected' ? a.verifyRejected : a.verifyReview
    }),
    notPaid: both((l) => M[l].support.chat.answers.notPaid),
  }
}

/** The reply once a case is open: its number, its person and the deadline. */
const caseReply = (key: 'extra' | 'person', c: SupportCase) =>
  both((l) => fill(M[l].support.chat.answers[key], { id: digits(c.id, l), owner: c.owner[l], date: dateLabel(c.deadline, l, { year: false }) }))

export type Chip = 'booking' | 'wage' | 'verify' | 'extra' | 'notPaid' | 'human' | 'openForm'
export type Turn = { id: number; from: 'bot' | 'user' | 'agent' | 'system'; text: Localized }

const TOPICS: Chip[] = ['booking', 'wage', 'verify']
const topic = (k: 'booking' | 'wage' | 'verify') => both((l) => M[l].support.chat.topics[k])

/** What each chip says when the user taps it (it becomes their message). */
export const CHIP_TEXT: Record<Chip, Localized> = {
  booking: topic('booking'),
  wage: topic('wage'),
  verify: topic('verify'),
  extra: THREAD[2].options![0],
  notPaid: THREAD[2].options![1],
  human: THREAD[0].options![3],
  openForm: both((l) => M[l].support.chat.openForm),
}

/** Pause before each scripted reply, so it reads as a reply. */
const BEAT = 650

type Options = {
  facts: SupportFacts
  onOpenForm: () => void
  /** Opens a support case and adds it to her list; throws when that fails. */
  openCase: (type: 'unpaid' | 'other', details: string) => Promise<SupportCase>
}

/**
 * The assistant. Quick replies drive every turn and answer from her own
 * records; asking for a person, or reporting unpaid extra hours, opens a real
 * case with a named owner and a deadline.
 */
export function useSupportChat({ facts, onOpenForm, openCase }: Options) {
  const { t } = useLang()
  const answers = useMemo(() => answersFrom(facts), [facts])
  const [turns, setTurns] = useState<Turn[]>([{ id: 0, from: 'bot', text: THREAD[0].text }])
  const [chips, setChips] = useState<Chip[]>([...TOPICS, 'human'])
  const [typing, setTyping] = useState<Turn['from'] | null>(null)
  const [joined, setJoined] = useState(false)
  const nextId = useRef(1)
  const timers = useRef<ReturnType<typeof setTimeout>[]>([])
  const opening = useRef(false)

  useEffect(() => () => timers.current.forEach(clearTimeout), [])

  const say = useCallback((said: Localized) => {
    timers.current.forEach(clearTimeout)
    timers.current = []
    setTurns((ts) => [...ts, { id: nextId.current++, from: 'user', text: said }])
    setChips([])
  }, [])

  const play = useCallback(
    (said: Localized, replies: Omit<Turn, 'id'>[], then: Chip[]) => {
      say(said)
      replies.forEach((r, i) => {
        timers.current.push(
          setTimeout(() => setTyping(r.from === 'system' ? 'agent' : r.from), i === 0 ? 120 : BEAT * i + 120),
          setTimeout(() => {
            setTurns((ts) => [...ts, { id: nextId.current++, ...r }])
            if (i === replies.length - 1) {
              setTyping(null)
              setChips(then)
            }
          }, BEAT * (i + 1)),
        )
      })
    },
    [say],
  )

  /** Opens a case for a person to act on, then says who has it and by when. */
  const escalate = useCallback(
    async (said: Localized, type: 'unpaid' | 'other', reply: 'extra' | 'person') => {
      if (opening.current) return
      opening.current = true
      say(said)
      setTyping(reply === 'person' ? 'agent' : 'bot')
      try {
        const c = await openCase(type, reply === 'person' ? t.support.chat.personDetails : t.support.chat.extraDetails)
        setJoined(true)
        setTurns((ts) => [...ts, { id: nextId.current++, from: reply === 'person' ? 'system' : 'bot', text: caseReply(reply, c) }])
        setChips(TOPICS)
      } catch {
        setTurns((ts) => [...ts, { id: nextId.current++, from: 'bot', text: both((l) => fill(M[l].support.chat.answers.failed, { n: M[l].ivr.number })) }])
        setChips([...TOPICS, 'human'])
      } finally {
        setTyping(null)
        opening.current = false
      }
    },
    [openCase, say, t],
  )

  const tap = useCallback(
    (chip: Chip) => {
      const said = CHIP_TEXT[chip]
      const after: Chip[] = joined ? TOPICS : [...TOPICS, 'human']
      switch (chip) {
        case 'booking':
          return play(said, [{ from: 'bot', text: answers.booking }], after)
        case 'verify':
          return play(said, [{ from: 'bot', text: answers.verify }], after)
        case 'wage':
          // A worker is asked what went wrong; a household gets the answer alone.
          return answers.worker
            ? play(
                said,
                [
                  { from: 'bot', text: answers.wage },
                  { from: 'bot', text: THREAD[2].text },
                ],
                joined ? ['extra', 'notPaid'] : ['extra', 'notPaid', 'human'],
              )
            : play(said, [{ from: 'bot', text: answers.wage }], after)
        case 'extra':
          return void escalate(said, 'unpaid', 'extra')
        case 'notPaid':
          return play(said, [{ from: 'bot', text: answers.notPaid }], ['openForm', ...after])
        case 'openForm':
          return onOpenForm()
        case 'human':
          return joined ? undefined : void escalate(said, 'other', 'person')
      }
    },
    [answers, escalate, joined, onOpenForm, play],
  )

  /** The always-visible "Talk to a person": opens one request, once. */
  const human = useCallback(() => {
    if (!joined) void escalate(CHIP_TEXT.human, 'other', 'person')
  }, [escalate, joined])

  return { turns, chips, typing, joined, tap, human }
}
