import { L, type Localized } from '../common/localized.js'

// Identity verification decision rules (Guide Step 3). The AI never rejects anyone:
// it clears a clean case, flags a doubtful one for a person, or blocks pending a person.

export const FACE_THRESHOLD = 0.8
export const OCR_REVIEW_BELOW = 0.9
export const MIN_AGE = 18

export type OcrFieldId = 'name' | 'nid' | 'dob' | 'father'
export type OcrRead = { field: OcrFieldId; value: string; confidence: number }

export type VerificationFacts = {
  ocr: OcrRead[]
  faceMatch: number
  liveness: boolean
  tamper: 'clear' | 'suspicious'
  registry: 'match' | 'mismatch' | 'unavailable'
  age: number
  duplicate: boolean
}

export type VerificationDecision = { status: 'auto_approved' | 'needs_review' | 'blocked_review'; flags: Localized[] }

const FIELD_FLAG: Record<OcrFieldId, Localized> = {
  name: L('নাম আবছা, নিশ্চিত করা দরকার', 'The name is blurry and needs confirming'),
  nid: L('এনআইডি নম্বরে আবছা অক্ষর, নিশ্চিত করা দরকার', 'NID number is blurry and needs confirming'),
  dob: L('জন্ম তারিখ আবছা, নিশ্চিত করা দরকার', 'The date of birth is blurry and needs confirming'),
  father: L('পিতার নাম আবছা, নিশ্চিত করা দরকার', 'The father’s name is blurry and needs confirming'),
}

export function decide(f: VerificationFacts): VerificationDecision {
  const flags: Localized[] = []
  if (f.age < MIN_AGE) {
    flags.push(L('বয়স ১৮-র নিচে: স্বয়ংক্রিয়ভাবে আটকে মানুষের পর্যালোচনায় পাঠানো হয়েছে', 'Under 18: blocked automatically and sent to human review'))
    return { status: 'blocked_review', flags }
  }
  for (const r of f.ocr) if (r.confidence < OCR_REVIEW_BELOW) flags.push(FIELD_FLAG[r.field])
  if (f.faceMatch < FACE_THRESHOLD) flags.push(L('ফেস ম্যাচ ০.৮০-এর নিচে', 'Face match below 0.80'))
  if (!f.liveness) flags.push(L('জীবন্ততা পরীক্ষা অসম্পূর্ণ', 'Liveness check incomplete'))
  if (f.tamper === 'suspicious') flags.push(L('এনআইডির ছবির চারপাশে সম্ভাব্য সম্পাদনার চিহ্ন, মানুষ দেখবেন', 'Possible editing marks around the NID photo; a person will check'))
  if (f.duplicate) flags.push(L('এই এনআইডি আগের একটি প্রোফাইলের সঙ্গে মিলে গেছে (সম্ভাব্য ডুপ্লিকেট)', 'This NID matches an earlier profile (possible duplicate)'))
  if (f.registry === 'mismatch') flags.push(L('এনআইডি নম্বর আর জন্ম তারিখ মেলে না', 'The NID number and date of birth do not agree'))
  if (f.registry === 'unavailable') flags.push(L('এনআইডি তথ্যভান্ডারে যাচাই করা যায়নি', 'The NID registry could not be checked'))
  return { status: flags.length === 0 ? 'auto_approved' : 'needs_review', flags }
}

/** Bangladesh NIDs: 10 digits (smart card), 13 or 17 digits (older cards). */
export function normalizeNid(input: string): string {
  return input.replace(/[০-৯]/g, (d) => String('০১২৩৪৫৬৭৮৯'.indexOf(d))).replace(/[\s-]/g, '')
}
export function isValidNid(nid: string): boolean {
  return /^(\d{10}|\d{13}|\d{17})$/.test(nid)
}

/**
 * Offline consistency check standing in for the Election Commission registry,
 * which needs a partner agreement: 17-digit numbers begin with the birth year.
 */
export function registryCheck(nid: string, dob: string): 'match' | 'mismatch' {
  if (!isValidNid(nid)) return 'mismatch'
  if (nid.length === 17 && nid.slice(0, 4) !== dob.slice(0, 4)) return 'mismatch'
  return 'match'
}
