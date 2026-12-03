'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { DEMO_TODAY, dateLabel } from '@/components/features/booking/parts'
import { clock, fill } from '@/components/features/landing/parts'
import { getCases, getDemoWorkerId, getShifts, getSupportThread, getVerificationQueue, getWallet, type Localized } from '@/data'
import { formatPercent, formatTaka } from '@/i18n/format'
import { bn } from '@/i18n/messages/bn'
import { en } from '@/i18n/messages/en'
import type { Lang } from '@/i18n/types'

const M = { bn, en }
const THREAD = getSupportThread()
const SHIFTS = getShifts()
const WALLET = getWallet(getDemoWorkerId())
/** Rehana's own verification row in the queue. */
const MINE = getVerificationQueue().find((c) => c.workerName.en === 'Rehana Akter')!
/** The support person who answers: the owner of the hotline case. */
export const AGENT: Localized = getCases()[0].owner

const both = (f: (lang: Lang) => string): Localized => ({ bn: f('bn'), en: f('en') })

/** Answers built from the demo data, in both languages. */
const ANSWERS = {
  booking: both((l) => {
    const today = SHIFTS.find((s) => s.date === DEMO_TODAY)!
    const next = SHIFTS.find((s) => s.date > DEMO_TODAY)!
    return fill(M[l].support.chat.answers.booking, {
      day: dateLabel(DEMO_TODAY, l, { weekday: true, year: false }),
      start: clock(today.start, l),
      end: clock(today.end, l),
      in: clock(today.checkIn!.time, l),
      confirmed: clock(today.confirmation!.time, l),
      next: clock(next.start, l),
    })
  }),
  wage: both((l) => {
    const last = WALLET.payouts[0]
    return fill(M[l].support.chat.answers.wage, { amount: formatTaka(last.amount, l), date: dateLabel(last.date, l, { year: false }) })
  }),
  verify: both((l) => fill(M[l].support.chat.answers.verify, { face: formatPercent(MINE.faceMatch, l) })),
  notPaid: both((l) => M[l].support.chat.answers.notPaid),
  joining: both((l) => fill(M[l].support.chat.answers.joining, { name: AGENT[l] })),
}

export type Chip = 'booking' | 'wage' | 'verify' | 'extra' | 'notPaid' | 'talkAgent' | 'human' | 'openForm'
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
  talkAgent: THREAD[4].options![0],
  human: THREAD[0].options![3],
  openForm: both((l) => M[l].support.chat.openForm),
}

/** Pause before each scripted reply, so it reads as a reply. */
const BEAT = 650

/**
 * The scripted assistant. Quick replies drive every turn; a person (the case
 * owner) can be brought in at any point, after which the topics stay open.
 */
export function useSupportChat({ onOpenForm }: { onOpenForm: () => void }) {
  const [turns, setTurns] = useState<Turn[]>([{ id: 0, from: 'bot', text: THREAD[0].text }])
  const [chips, setChips] = useState<Chip[]>([...TOPICS, 'human'])
  const [typing, setTyping] = useState<Turn['from'] | null>(null)
  const [joined, setJoined] = useState(false)
  const nextId = useRef(1)
  const timers = useRef<ReturnType<typeof setTimeout>[]>([])

  useEffect(() => () => timers.current.forEach(clearTimeout), [])

  const play = useCallback((said: Localized, replies: Omit<Turn, 'id'>[], then: Chip[]) => {
    timers.current.forEach(clearTimeout)
    timers.current = []
    setTurns((ts) => [...ts, { id: nextId.current++, from: 'user', text: said }])
    setChips([])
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
  }, [])

  const bringPerson = useCallback(
    (said: Localized) => {
      setJoined(true)
      play(
        said,
        [
          { from: 'system', text: ANSWERS.joining },
          { from: 'agent', text: THREAD[5].text },
        ],
        TOPICS,
      )
    },
    [play],
  )

  const tap = useCallback(
    (chip: Chip) => {
      const said = CHIP_TEXT[chip]
      const after: Chip[] = joined ? TOPICS : [...TOPICS, 'human']
      switch (chip) {
        case 'booking':
          return play(said, [{ from: 'bot', text: ANSWERS.booking }], after)
        case 'verify':
          return play(said, [{ from: 'bot', text: ANSWERS.verify }], after)
        case 'wage':
          return play(
            said,
            [
              { from: 'bot', text: ANSWERS.wage },
              { from: 'bot', text: THREAD[2].text },
            ],
            joined ? ['extra', 'notPaid'] : ['extra', 'notPaid', 'human'],
          )
        case 'extra':
          return play(said, [{ from: 'bot', text: THREAD[4].text }], joined ? TOPICS : ['talkAgent', ...TOPICS])
        case 'notPaid':
          return play(said, [{ from: 'bot', text: ANSWERS.notPaid }], ['openForm', ...after])
        case 'openForm':
          return onOpenForm()
        case 'talkAgent':
        case 'human':
          return joined ? undefined : bringPerson(said)
      }
    },
    [bringPerson, joined, onOpenForm, play],
  )

  /** The always-visible "Talk to a person": brings someone in once. */
  const human = useCallback(() => {
    if (!joined) bringPerson(CHIP_TEXT.human)
  }, [bringPerson, joined])

  return { turns, chips, typing, joined, tap, human }
}
