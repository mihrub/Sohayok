import { classify, type DistressResult } from './distress.js'

// The support assistant's intent detection (Guide Step 10). Quick replies need no
// parsing; free text is matched to an intent, and any sign of distress hands the chat
// to a person at once.

export type Intent = 'booking' | 'wage' | 'verify' | 'extra' | 'notPaid' | 'human' | 'replacement' | 'safety' | 'unknown'

const INTENTS: { intent: Exclude<Intent, 'unknown' | 'safety'>; patterns: RegExp[] }[] = [
  { intent: 'human', patterns: [/মানুষ/, /কারো\s*সঙ্গে\s*কথা/, /এজেন্ট/, /\b(human|person|agent|someone|talk\s+to)\b/i] },
  { intent: 'extra', patterns: [/বেশি\s*কাজ/, /অতিরিক্ত/, /বাড়তি\s*(কাজ|সময়)/, /\b(extra\s+hours?|overtime)\b/i] },
  { intent: 'notPaid', patterns: [/টাকা\s*পাইনি/, /বেতন\s*পাইনি/, /মজুরি\s*পাইনি/, /\b(not\s+paid|unpaid|no\s+pay)\b/i] },
  { intent: 'wage', patterns: [/বেতন/, /মজুরি/, /টাকা/, /পেমেন্ট/, /\b(wage|salary|pay(ment|out)?|money)\b/i] },
  { intent: 'booking', patterns: [/শিফট/, /সময়সূচি/, /বুক/, /কাজের\s*সময়/, /কবে/, /\b(shift|book(ing)?|hire|schedule|when|today|tomorrow)\b/i] },
  { intent: 'verify', patterns: [/যাচাই/, /এনআইডি/, /ব্যাজ/, /\b(verif(y|ication)|nid|badge|id\s+check)\b/i] },
  { intent: 'replacement', patterns: [/বদলি/, /অন্য\s*কর্মী/, /\b(replace(ment)?|another\s+(worker|helper))\b/i] },
]

export type IntentResult = { intent: Intent; tone: DistressResult }

export function detectIntent(text: string): IntentResult {
  const tone = classify(text)
  if (tone.distress === 'high') return { intent: 'safety', tone }
  for (const { intent, patterns } of INTENTS) if (patterns.some((p) => p.test(text))) return { intent, tone }
  return { intent: tone.handoff ? 'human' : 'unknown', tone }
}
