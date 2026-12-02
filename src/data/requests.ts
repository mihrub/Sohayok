// SYNTHETIC DEMO DATA: generated for the Round 1 mockup; not real people.
import { deepFreeze } from './freeze'
import type { FairWage, ParseResult, ParsedRequest, Trade } from '@/types/domain'

/** The parse of the demo sentence. Screens fall back to it when no request is stored. */
const DEMO_REQUEST_DATA: ParsedRequest = {
  serviceType: 'care',
  trade: 'patient-attendant',
  hoursPerDay: 12,
  shift: 'day',
  patientCondition: { bn: 'স্ট্রোকের পরের রোগী', en: 'Stroke patient' },
  area: { bn: 'ধানমন্ডি', en: 'Dhanmondi' },
  startDate: '2026-12-14',
  genderPreference: 'any',
  forWhom: { bn: 'আব্বা (৭২ বছর)', en: 'Father (72)' },
}

export const DEMO_REQUEST = deepFreeze(DEMO_REQUEST_DATA)

// Canned, keyword-based mock of the request parser (no AI call before Dec 11).
const CARE_KEYWORDS = /আয়া|অ্যাটেনডেন্ট|স্ট্রোক|caregiver|attendant|stroke|elderly|father|আব্বা/i

export function parseRequest(text: string): ParseResult {
  if (text.trim() && CARE_KEYWORDS.test(text)) {
    return { ok: true, request: DEMO_REQUEST, confidence: 0.93 }
  }
  return {
    ok: false,
    followUp: {
      bn: 'কার জন্য এবং কী ধরনের সহায়তা দরকার? যেমন: “আব্বার জন্য দিনে ১২ ঘণ্টার আয়া”।',
      en: 'Who is it for, and what kind of help do you need? For example: “a 12-hour day attendant for my father”.',
    },
  }
}

const BASE: Record<Trade, number> = {
  'patient-attendant': 10000,
  caregiver: 10000,
  nanny: 9000,
  'live-in-helper': 8000,
  cleaner: 6000,
  cook: 7000,
}
const SHIFT_ADD = { day: 1500, night: 3000, 'live-in': 5000 } as const
const roundTo500 = (n: number) => Math.round(n / 500) * 500

/** Monthly fair-wage range in Tk. For the demo request: 14,000 to 18,000 with a 12,000 floor. */
export function estimateFairWage(r: ParsedRequest): FairWage {
  const hoursFactor = Math.min(Math.max(r.hoursPerDay, 6), 12) / 12
  const base = roundTo500(BASE[r.trade] * hoursFactor)
  const condition = r.patientCondition ? 2500 : 0
  const shift = SHIFT_ADD[r.shift]
  const breakdown = [
    { label: { bn: 'মূল বেতন (দক্ষ অ্যাটেনডেন্ট)', en: 'Base pay (skilled attendant)' }, amount: base },
    ...(condition ? [{ label: { bn: 'স্ট্রোক রোগীর বিশেষ যত্ন', en: 'Stroke-recovery care' }, amount: condition }] : []),
    {
      label:
        r.shift === 'day'
          ? { bn: 'দিনের শিফট', en: 'Day shift' }
          : r.shift === 'night'
            ? { bn: 'রাতের শিফট', en: 'Night shift' }
            : { bn: 'থাকা-খাওয়াসহ শিফট', en: 'Live-in shift' },
      amount: shift,
    },
  ]
  const low = breakdown.reduce((s, b) => s + b.amount, 0)
  return { low, high: roundTo500(low * 1.28), floor: roundTo500(low * 0.85), breakdown }
}
