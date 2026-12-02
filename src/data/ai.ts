// SYNTHETIC DEMO DATA: generated for the Round 1 mockup; not real people.
import type { AiBreakdown, Localized } from '@/types/domain'
import { DEMO_REQUEST } from './requests'
import { scoreWorker } from './matches'
import { ocrFields } from './verification'
import { listWorkers } from './workers'

const loc = (bn: string, en: string): Localized => ({ bn, en })

/** Trust-score components. Weights sum to 1; total is the weighted sum. */
const TRUST = [
  { key: 'identity', label: loc('পরিচয় যাচাই', 'Identity checks'), weight: 0.3, offset: 5 },
  { key: 'skill', label: loc('দক্ষতা মূল্যায়ন', 'Skill assessment'), weight: 0.2, offset: -2 },
  { key: 'reviews', label: loc('পরিবারের রিভিউ', 'Family reviews'), weight: 0.2, offset: 3 },
  { key: 'reliability', label: loc('নির্ভরযোগ্যতা', 'Reliability'), weight: 0.2, offset: -4 },
  { key: 'experience', label: loc('অভিজ্ঞতা', 'Experience'), weight: 0.1, offset: -8 },
]

const clamp = (n: number) => Math.max(0, Math.min(100, Math.round(n)))

/** Per-worker details that are not on the Worker record: NID, birth date, father's name, face score. */
const IDENTITY: Record<string, { nid: string; dob: string; fatherBn: string; fatherEn: string; face: number; searched: number; dist: number[] }> = {
  'w-rehana': { nid: '1997 4821 06', dob: '1997-03-14', fatherBn: 'আব্দুল জব্বার', fatherEn: 'Abdul Jabbar', face: 0.94, searched: 512, dist: [0.58, 0.61, 0.66] },
  'w-shirin': { nid: '1988 3052 19', dob: '1988-05-02', fatherBn: 'মো. সুলতান', fatherEn: 'Md. Sultan', face: 0.97, searched: 187, dist: [0.64, 0.67, 0.7] },
  'w-nasima': { nid: '1993 7741 28', dob: '1993-10-11', fatherBn: 'মো. আজিজুল', fatherEn: 'Md. Azizul', face: 0.9, searched: 301, dist: [0.55, 0.6, 0.63] },
  'w-kamal': { nid: '1999 2246 80', dob: '1999-02-25', fatherBn: 'মো. নজরুল', fatherEn: 'Md. Nazrul', face: 0.88, searched: 468, dist: [0.52, 0.57, 0.62] },
  'w-rokeya': { nid: '1996 5513 47', dob: '1996-07-08', fatherBn: 'মো. আব্দুল মালেক', fatherEn: 'Md. Abdul Malek', face: 0.93, searched: 233, dist: [0.6, 0.65, 0.68] },
  'w-salma': { nid: '1998 6190 35', dob: '1998-12-01', fatherBn: 'মো. রফিক', fatherEn: 'Md. Rafiq', face: 0.92, searched: 249, dist: [0.57, 0.62, 0.64] },
  'w-jahanara': { nid: '1989 4408 72', dob: '1989-09-17', fatherBn: 'মো. আব্দুল হক', fatherEn: 'Md. Abdul Haque', face: 0.96, searched: 96, dist: [0.66, 0.69, 0.72] },
  'w-karim': { nid: '2000 1375 91', dob: '2000-06-23', fatherBn: 'মো. ইব্রাহিম', fatherEn: 'Md. Ibrahim', face: 0.86, searched: 487, dist: [0.5, 0.56, 0.59] },
  'w-mizanur': { nid: '1991 8826 14', dob: '1991-04-04', fatherBn: 'মো. জালাল', fatherEn: 'Md. Jalal', face: 0.91, searched: 142, dist: [0.61, 0.64, 0.69] },
}

export function getAiBreakdown(workerId: string): AiBreakdown {
  const w = listWorkers().find((x) => x.id === workerId)
  const id = IDENTITY[workerId]
  if (!w || !id) throw new Error(`Unknown worker: ${workerId}`)

  const values = TRUST.map((c) => clamp(w.trustScore + c.offset))
  // Nudge the reliability component so the weighted sum rounds to the worker's trust score.
  const sum = () => TRUST.reduce((s, c, i) => s + c.weight * values[i], 0)
  const rel = TRUST.findIndex((c) => c.key === 'reliability')
  for (let guard = 0; Math.round(sum()) !== w.trustScore && guard < 20; guard++) {
    values[rel] = clamp(values[rel] + (sum() < w.trustScore ? 1 : -1))
  }

  return {
    ocr: ocrFields(w.name.bn, w.name.en, id.nid, id.dob, id.fatherBn, id.fatherEn, [0.97, 0.98, 0.96, 0.94]),
    faceMatch: { score: id.face, threshold: 0.8 },
    liveness: { blinks: 3, passed: true },
    duplicates: { nearestDistances: id.dist, workersSearched: id.searched },
    trust: {
      components: TRUST.map((c, i) => ({ key: c.key, label: c.label, weight: c.weight, value: values[i] })),
      total: w.trustScore,
    },
    ranker: scoreWorker(w, DEMO_REQUEST).reasons,
  }
}
