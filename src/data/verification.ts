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

const QUEUE: VerificationCase[] = [
  { id: 'v1', workerName: loc('রেহানা আক্তার', 'Rehana Akter'), trade: 'patient-attendant', submittedAt: '2026-12-02T08:10:00', status: 'auto-approved', ocr: ocrFields('রেহানা আক্তার', 'Rehana Akter', '1997 4821 06', '1997-03-14', 'আব্দুল জব্বার', 'Abdul Jabbar', [0.98, 0.99, 0.97, 0.95]), faceMatch: 0.94, flags: [] },
  { id: 'v2', workerName: loc('শিউলি বেগম', 'Shiuli Begum'), trade: 'cleaner', submittedAt: '2026-12-02T08:42:00', status: 'auto-approved', ocr: ocrFields('শিউলি বেগম', 'Shiuli Begum', '1994 7310 52', '1994-08-22', 'মো. হাশেম', 'Md. Hashem', [0.97, 0.98, 0.96, 0.94]), faceMatch: 0.91, flags: [] },
  { id: 'v3', workerName: loc('আয়েশা সিদ্দিকা', 'Ayesha Siddika'), trade: 'nanny', submittedAt: '2026-12-02T09:05:00', status: 'needs-review', ocr: ocrFields('আয়েশা সিদ্দিকা', 'Ayesha Siddika', '1999 2264 18', '1999-11-05', 'মো. শহিদুল', 'Md. Shahidul', [0.93, 0.71, 0.9, 0.62]), faceMatch: 0.86, flags: [loc('এনআইডি নম্বরে আবছা অক্ষর, নিশ্চিত করা দরকার', 'NID number is blurry and needs confirming')] },
  { id: 'v4', workerName: loc('মো. রুবেল মিয়া', 'Md. Rubel Mia'), trade: 'caregiver', submittedAt: '2026-12-02T09:31:00', status: 'needs-review', ocr: ocrFields('মো. রুবেল মিয়া', 'Md. Rubel Mia', '1992 5538 77', '1992-01-30', 'মো. সাত্তার', 'Md. Sattar', [0.95, 0.97, 0.94, 0.92]), faceMatch: 0.79, flags: [loc('ফেস ম্যাচ ০.৮০-এর নিচে', 'Face match below 0.80'), loc('সেলফির আলো কম', 'Selfie is poorly lit')] },
  { id: 'v5', workerName: loc('ফারজানা ইয়াসমিন', 'Farzana Yasmin'), trade: 'cook', submittedAt: '2026-12-02T09:58:00', status: 'auto-approved', ocr: ocrFields('ফারজানা ইয়াসমিন', 'Farzana Yasmin', '1990 6642 31', '1990-06-09', 'মো. ইয়াসিন', 'Md. Yasin', [0.99, 0.98, 0.98, 0.96]), faceMatch: 0.95, flags: [] },
  { id: 'v6', workerName: loc('নূর জাহান', 'Nur Jahan'), trade: 'live-in-helper', submittedAt: '2026-12-02T10:20:00', status: 'rejected', ocr: ocrFields('নূর জাহান', 'Nur Jahan', '1995 1187 43', '1995-12-18', 'মো. আলাউদ্দিন', 'Md. Alauddin', [0.96, 0.98, 0.95, 0.93]), faceMatch: 0.88, flags: [loc('এই এনআইডি আগের একটি প্রোফাইলের সঙ্গে মিলে গেছে (সম্ভাব্য ডুপ্লিকেট)', 'This NID matches an earlier profile (possible duplicate)'), loc('জীবন্ততা পরীক্ষা অসম্পূর্ণ', 'Liveness check incomplete')] },
  { id: 'v7', workerName: loc('মো. সোহেল রানা', 'Md. Sohel Rana'), trade: 'cleaner', submittedAt: '2026-12-02T10:47:00', status: 'auto-approved', ocr: ocrFields('মো. সোহেল রানা', 'Md. Sohel Rana', '1998 3359 24', '1998-04-27', 'মো. মোতালেব', 'Md. Motaleb', [0.96, 0.97, 0.95, 0.93]), faceMatch: 0.9, flags: [] },
]

export function getVerificationQueue(): VerificationCase[] {
  return QUEUE
}
