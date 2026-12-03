import { getDemoWorkerId, getVerificationQueue, getWorker, type OcrField } from '@/data'

/**
 * Everything the verification screens show about Rehana, read from the data
 * layer: her worker profile and her case in the verification queue. The
 * address line is derived from her profile, since the queue's OCR stops at
 * the father's name.
 */
const worker = getWorker(getDemoWorkerId())!
const record = getVerificationQueue().find((c) => c.workerName.en === worker.name.en)!

const field = (en: string): OcrField => record.ocr.find((f) => f.field.en === en)!

const address: OcrField = {
  field: { bn: 'ঠিকানা', en: 'Address' },
  value: { bn: `${worker.area.bn}, ${worker.district.bn}`, en: `${worker.area.en}, ${worker.district.en}` },
  confidence: 0.93,
}

export const SUBJECT = {
  worker,
  ocr: [...record.ocr, address],
  name: field('Name').value,
  nid: field('NID number').value,
  dob: field('Date of birth').value,
  father: field('Father’s name').value,
  address: address.value,
  age: record.age,
  faceMatch: record.faceMatch,
  tamper: record.tamper,
}

/** Face-match pass line; below it, AI flags the case for a person. */
export const FACE_THRESHOLD = 0.8
/** A field read with less confidence than this goes to a person. */
export const OCR_REVIEW_BELOW = 0.9
/** Blinks the liveness check asks for. */
export const BLINKS = 2
/** Workers the duplicate check compares against (demo figure). */
export const DUPLICATE_POOL = 512
/** Emergency contact phone, masked in the demo. */
export const CONTACT_PHONE = '017XX-XXXXXX'
