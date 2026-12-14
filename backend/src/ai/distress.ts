import { L, type Localized } from '../common/localized.js'

// Distress and topic detection for hotline voice notes and chat messages (Guide Step 7).
// A transparent bilingual lexicon, not a black box: every flag lists the words that
// triggered it, and a person always makes the decision.

export type TopicId = 'overtime' | 'unpaid' | 'safety' | 'abuse' | 'harassment' | 'health' | 'no_access' | 'replacement' | 'leave'
export type Distress = 'low' | 'medium' | 'high'

type Rule = { topic: TopicId; weight: number; patterns: RegExp[] }

// Bangla has no \b word boundaries in JS regex, so Bangla patterns match substrings.
const RULES: Rule[] = [
  { topic: 'overtime', weight: 2, patterns: [/বেশি\s*কাজ/, /বাড়তি\s*(কাজ|সময়)/, /অতিরিক্ত\s*(কাজ|সময়|ঘণ্টা)/, /ঘণ্টা\s*বেশি/, /\bextra\s+(hours?|work|time)\b/i, /\bovertime\b/i, /\bworked\s+(late|longer|more)\b/i] },
  { topic: 'unpaid', weight: 2, patterns: [/টাকা\s*(দেয়নি|দেয় নি|পাইনি|পাই নি|পাচ্ছি না|দিচ্ছে না|কম)/, /বেতন\s*(দেয়নি|পাইনি|পাই নি|কম|আটকে)/, /মজুরি\s*(পাইনি|দেয়নি|কম)/, /বাড়তি\s*টাকা/, /\b(not|never|wasn'?t|haven'?t been)\s+paid\b/i, /\bunpaid\b/i, /\bno\s+(pay|salary|wage)\b/i, /\bpaid\s+less\b/i, /\bwithheld\b/i] },
  { topic: 'safety', weight: 5, patterns: [/ভয়/, /বিপদ/, /অচেনা/, /আটকে\s*রেখে/, /বের\s*হতে\s*দিচ্ছে\s*না/, /নিরাপদ\s*না/, /\b(scared|afraid|frightened|unsafe|danger|stranger|locked\s+in|trapped|threat(en)?ed?)\b/i, /\bhelp\s+me\b/i] },
  { topic: 'abuse', weight: 6, patterns: [/মার(ছে|ধর|েছে|লো)/, /গায়ে\s*হাত/, /আঘাত\s*কর/, /গালি/, /\b(hit|beat(en)?|slapped|kicked|hurt\s+me|abus(e|ed|ive)|violen(t|ce))\b/i] },
  { topic: 'harassment', weight: 6, patterns: [/হয়রানি/, /খারাপ\s*(ব্যবহার|প্রস্তাব|ভাবে\s*ছোঁয়)/, /যৌন/, /\b(harass(ed|ment)?|touched\s+me|inappropriate|sexual)\b/i] },
  { topic: 'health', weight: 3, patterns: [/অসুস্থ/, /জ্বর/, /ব্যথা/, /আহত/, /হাসপাতাল/, /\b(sick|ill|fever|injur(ed|y)|pain|hospital)\b/i] },
  { topic: 'no_access', weight: 1, patterns: [/বাসায়\s*(কেউ|লোক)\s*(ছিল\s*না|নেই)/, /ঢুকতে\s*পারিনি/, /দরজা\s*খোলে\s*নি/, /\b(nobody|no\s*one)\s+(was\s+)?(home|there)\b/i, /\bcould\s*n[o']?t\s+get\s+in\b/i, /\blocked\s+out\b/i] },
  { topic: 'replacement', weight: 1, patterns: [/বদলি/, /অন্য\s*(কাজ|বাসা)/, /\b(replace(ment)?|another\s+(job|house(hold)?))\b/i] },
  { topic: 'leave', weight: 1, patterns: [/ছুটি/, /\b(leave|day\s+off|holiday)\b/i] },
]

// Distress intensifiers: urgency and repetition raise the level, never lower it.
const INTENSIFIERS = [/এখনই/, /জরুরি/, /দয়া\s*করে/, /বাঁচান/, /\b(now|urgent|please|immediately|emergency)\b/i, /!{2,}/]

export const TOPIC_LABELS: Record<TopicId, Localized> = {
  overtime: L('বাড়তি কাজ, বাড়তি টাকা নেই', 'Extra unpaid work'),
  unpaid: L('মজুরি নিয়ে বিরোধ', 'Payment dispute'),
  safety: L('নিরাপত্তা নিয়ে ভয়', 'Safety concern'),
  abuse: L('শারীরিক বা মৌখিক নির্যাতন', 'Physical or verbal abuse'),
  harassment: L('হয়রানি', 'Harassment'),
  health: L('অসুস্থতা বা আঘাত', 'Illness or injury'),
  no_access: L('বাসায় ঢুকতে পারেননি', 'Could not get in'),
  replacement: L('বদলি বা অন্য কাজ', 'Replacement or another job'),
  leave: L('ছুটি', 'Leave'),
}

export const DISTRESS_LABELS: Record<Distress, Localized> = {
  low: L('শান্ত, জরুরি কিছু নেই', 'Calm, nothing urgent'),
  medium: L('কথায় চাপ ও হতাশা ধরা পড়েছে', 'Stress and frustration detected in her words'),
  high: L('কথায় ভয় বা বিপদের লক্ষণ, এখনই মানুষ দেখবেন', 'Signs of fear or danger in her words; a person checks now'),
}

export type DistressResult = {
  distress: Distress
  sentiment: 'calm' | 'distress'
  /** -1 (very negative) to 1 (positive), for the Trust Score's sentiment component. */
  polarity: number
  topics: TopicId[]
  topicLabels: Localized[]
  label: Localized
  /** A person should take the call or chat. */
  handoff: boolean
  /** The words that matched, so a reviewer can see why. */
  evidence: string[]
}

const POSITIVE_BN = [/ভালো/, /খুশি/, /ধন্যবাদ/, /সব\s*ঠিক/, /আলহামদুলিল্লাহ/, /চমৎকার/, /যত্ন/, /ঝকঝক/, /ধৈর্য/, /সময়মতো/, /নিখুঁত/, /সুস্বাদু/, /গোছানো/]
const POSITIVE_EN = /\b(good|fine|happy|thank(?:s| you)|great|kind|ok(?:ay)?|wonderful|excellent|careful|caring|patient|spotless|tidy|on\s+time|precise|attentive|tasty|calm|clean)\b/gi

/** Distinct praise words, counted the same way in both languages so neither scores higher. */
function countPositives(input: string): number {
  const en = new Set((input.match(POSITIVE_EN) ?? []).map((w) => w.toLowerCase().replace(/\s+/g, ' ')))
  return POSITIVE_BN.filter((p) => p.test(input)).length + en.size
}
const NEGATION_EN = /\b(not|never|no)\s+(good|fine|happy|ok(ay)?)\b/i
const NEGATION_BN = /(ভালো|ঠিক)\s*(না|নয়|নেই)/

export function classify(text: string): DistressResult {
  const input = text.normalize('NFC').slice(0, 2000)
  let points = 0
  const topics: TopicId[] = []
  const evidence: string[] = []
  for (const rule of RULES) {
    for (const p of rule.patterns) {
      const m = input.match(p)
      if (m) {
        if (!topics.includes(rule.topic)) {
          topics.push(rule.topic)
          points += rule.weight
        }
        evidence.push(m[0])
        break
      }
    }
  }
  const intense = INTENSIFIERS.some((p) => p.test(input))
  if (intense && points > 0) points += 1
  const negated = NEGATION_EN.test(input) || NEGATION_BN.test(input)
  const positives = negated ? 0 : countPositives(input)

  const danger = topics.some((t) => t === 'safety' || t === 'abuse' || t === 'harassment')
  const distress: Distress = danger || points >= 6 ? 'high' : points >= 2 || negated ? 'medium' : 'low'
  const polarity = Math.max(-1, Math.min(1, (positives - points) / Math.max(2, positives + points)))
  return {
    distress,
    sentiment: distress === 'low' ? 'calm' : 'distress',
    polarity: Number(polarity.toFixed(2)),
    topics,
    topicLabels: topics.map((t) => TOPIC_LABELS[t]),
    label: DISTRESS_LABELS[distress],
    handoff: distress !== 'low' || topics.length > 0,
    evidence,
  }
}

/** The case type a topic opens, in the case tracker. */
export function caseTypeFor(topics: TopicId[]): { type: string; label: Localized; owner: 'support' | 'operations' | 'safety' } {
  if (topics.some((t) => t === 'abuse' || t === 'harassment' || t === 'safety')) return { type: 'safety', label: L('নিরাপত্তা ও সুরক্ষা', 'Safety and protection'), owner: 'safety' }
  if (topics.includes('overtime')) return { type: 'overtime', label: L('অতিরিক্ত কাজের মজুরি', 'Unpaid extra hours'), owner: 'support' }
  if (topics.includes('unpaid')) return { type: 'wage', label: L('বিলম্বিত মজুরি', 'Delayed wage'), owner: 'support' }
  if (topics.includes('replacement')) return { type: 'replacement', label: L('বদলির অনুরোধ', 'Replacement request'), owner: 'operations' }
  if (topics.includes('no_access')) return { type: 'access', label: L('বাসায় ঢুকতে পারেননি', 'Could not get in'), owner: 'operations' }
  return { type: 'other', label: L('অন্যান্য সমস্যা', 'Other problem'), owner: 'support' }
}
