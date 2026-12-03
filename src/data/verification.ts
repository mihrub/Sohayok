// SYNTHETIC DEMO DATA: generated for the Round 1 mockup; not real people.
import { toBanglaDigits } from '@/i18n/format'
import type { Localized, OcrField, VerificationCase } from '@/types/domain'

const loc = (bn: string, en: string): Localized => ({ bn, en })

/** OCR fields read off a (synthetic) NID card. */
export function ocrFields(nameBn: string, nameEn: string, nid: string, dob: string, fatherBn: string, fatherEn: string, conf: number[]): OcrField[] {
  const dobBn = toBanglaDigits(dob)
  return [
    { field: loc('নাম', 'Name'), value: loc(nameBn, nameEn), confidence: conf[0] },
    { field: loc('এনআইডি নম্বর', 'NID number'), value: loc(toBanglaDigits(nid), nid), confidence: conf[1] },
    { field: loc('জন্ম তারিখ', 'Date of birth'), value: loc(dobBn, dob), confidence: conf[2] },
    { field: loc('পিতার নাম', 'Father’s name'), value: loc(fatherBn, fatherEn), confidence: conf[3] },
  ]
}

const DEMO_TODAY = '2026-12-02'
/** Whole years between a birth date and the demo "today". */
export function ageOn(dob: string, today = DEMO_TODAY): number {
  const [by, bm, bd] = dob.split('-').map(Number)
  const [ty, tm, td] = today.split('-').map(Number)
  return ty - by - (tm < bm || (tm === bm && td < bd) ? 1 : 0)
}

type Row = Omit<VerificationCase, 'age' | 'tamper' | 'duplicate'> & { dob: string; tamper?: 'clear' | 'suspicious'; duplicate?: 'possible' }
const ROWS: Row[] = [
  { id: 'v1', workerName: loc('রেহানা আক্তার', 'Rehana Akter'), service: 'elderly-care', submittedAt: '2026-12-02T08:10:00', status: 'auto-approved', ocr: ocrFields('রেহানা আক্তার', 'Rehana Akter', '1997 4821 06', '1997-03-14', 'আব্দুল জব্বার', 'Abdul Jabbar', [0.98, 0.99, 0.97, 0.95]), dob: '1997-03-14', faceMatch: 0.94, flags: [] },
  { id: 'v2', workerName: loc('শিউলি বেগম', 'Shiuli Begum'), service: 'part-time', submittedAt: '2026-12-02T08:42:00', status: 'auto-approved', ocr: ocrFields('শিউলি বেগম', 'Shiuli Begum', '1994 7310 52', '1994-08-22', 'মো. হাশেম', 'Md. Hashem', [0.97, 0.98, 0.96, 0.94]), dob: '1994-08-22', faceMatch: 0.91, flags: [] },
  { id: 'v3', workerName: loc('আয়েশা সিদ্দিকা', 'Ayesha Siddika'), service: 'japa', submittedAt: '2026-12-02T09:05:00', status: 'needs-review', ocr: ocrFields('আয়েশা সিদ্দিকা', 'Ayesha Siddika', '1999 2264 18', '1999-11-05', 'মো. শহিদুল', 'Md. Shahidul', [0.93, 0.71, 0.9, 0.62]), dob: '1999-11-05', faceMatch: 0.86, flags: [loc('এনআইডি নম্বরে আবছা অক্ষর, নিশ্চিত করা দরকার', 'NID number is blurry and needs confirming')] },
  { id: 'v4', workerName: loc('মো. রুবেল মিয়া', 'Md. Rubel Mia'), service: 'elderly-care', submittedAt: '2026-12-02T09:31:00', status: 'needs-review', ocr: ocrFields('মো. রুবেল মিয়া', 'Md. Rubel Mia', '1992 5538 77', '1992-01-30', 'মো. সাত্তার', 'Md. Sattar', [0.95, 0.97, 0.94, 0.92]), dob: '1992-01-30', faceMatch: 0.79, flags: [loc('ফেস ম্যাচ ০.৮০-এর নিচে', 'Face match below 0.80'), loc('সেলফির আলো কম', 'Selfie is poorly lit')] },
  { id: 'v5', workerName: loc('ফারজানা ইয়াসমিন', 'Farzana Yasmin'), service: 'daily-cook', submittedAt: '2026-12-02T09:58:00', status: 'auto-approved', ocr: ocrFields('ফারজানা ইয়াসমিন', 'Farzana Yasmin', '1990 6642 31', '1990-06-09', 'মো. ইয়াসিন', 'Md. Yasin', [0.99, 0.98, 0.98, 0.96]), dob: '1990-06-09', faceMatch: 0.95, flags: [] },
  { id: 'v6', workerName: loc('নূর জাহান', 'Nur Jahan'), service: 'part-time', submittedAt: '2026-12-02T10:20:00', status: 'needs-review', ocr: ocrFields('নূর জাহান', 'Nur Jahan', '1995 1187 43', '1995-12-18', 'মো. আলাউদ্দিন', 'Md. Alauddin', [0.96, 0.98, 0.95, 0.93]), dob: '1995-12-18', faceMatch: 0.88, duplicate: 'possible', flags: [loc('এই এনআইডি আগের একটি প্রোফাইলের সঙ্গে মিলে গেছে (সম্ভাব্য ডুপ্লিকেট)', 'This NID matches an earlier profile (possible duplicate)'), loc('জীবন্ততা পরীক্ষা অসম্পূর্ণ', 'Liveness check incomplete')] },
  { id: 'v7', workerName: loc('মো. সোহেল রানা', 'Md. Sohel Rana'), service: 'part-time', submittedAt: '2026-12-02T10:47:00', status: 'auto-approved', ocr: ocrFields('মো. সোহেল রানা', 'Md. Sohel Rana', '1998 3359 24', '1998-04-27', 'মো. মোতালেব', 'Md. Motaleb', [0.96, 0.97, 0.95, 0.93]), dob: '1998-04-27', faceMatch: 0.9, flags: [] },
  { id: 'v8', workerName: loc('তাহমিনা আক্তার', 'Tahmina Akter'), service: 'part-time', submittedAt: '2026-12-02T11:12:00', status: 'needs-review', ocr: ocrFields('তাহমিনা আক্তার', 'Tahmina Akter', '1996 9024 65', '1996-02-11', 'মো. বেলাল', 'Md. Belal', [0.94, 0.9, 0.93, 0.91]), dob: '1996-02-11', faceMatch: 0.87, tamper: 'suspicious', flags: [loc('এনআইডির ছবির চারপাশে সম্ভাব্য সম্পাদনার চিহ্ন, মানুষ দেখবেন', 'Possible editing marks around the NID photo; a person will check')] },
  { id: 'v9', workerName: loc('মিম আক্তার', 'Mim Akter'), service: 'part-time', submittedAt: '2026-12-02T11:40:00', status: 'blocked-review', ocr: ocrFields('মিম আক্তার', 'Mim Akter', '2010 4417 09', '2010-08-19', 'মো. শাহজাহান', 'Md. Shahjahan', [0.97, 0.96, 0.98, 0.95]), dob: '2010-08-19', faceMatch: 0.92, flags: [loc('বয়স ১৮-র নিচে: স্বয়ংক্রিয়ভাবে আটকে মানুষের পর্যালোচনায় পাঠানো হয়েছে', 'Under 18: blocked automatically and sent to human review')] },
]

const QUEUE: VerificationCase[] = ROWS.map(({ dob, tamper, duplicate, ...r }) => ({ ...r, age: ageOn(dob), tamper: tamper ?? 'clear', duplicate: duplicate ?? 'none' }))

export function getVerificationQueue(): VerificationCase[] {
  return QUEUE
}
