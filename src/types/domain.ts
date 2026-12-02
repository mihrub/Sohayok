import type { Localized } from '@/i18n/types'

export type { Localized }

export type Trade = 'caregiver' | 'patient-attendant' | 'nanny' | 'live-in-helper' | 'cleaner' | 'cook'
export type SkillLevel = 'bronze' | 'silver' | 'gold'
export type FeatureKey = 'distance' | 'skill' | 'rating' | 'reliability' | 'language' | 'availability'

export type Review = { author: Localized; rating: number; text: Localized; date: string }

export type Worker = {
  id: string
  name: Localized
  initials: string
  gender: 'female' | 'male'
  area: Localized
  district: Localized
  plateId: Localized
  trades: Trade[]
  skillLevel: SkillLevel
  yearsExperience: number
  languages: Localized[]
  rating: number // 0-5
  reviewCount: number
  trustScore: number // 0-100
  /** ISO date of each completed check, or null if not done yet. */
  verification: {
    nid: string | null
    faceMatch: string | null
    police: string | null
    references: string | null
  }
  reviews: Review[]
  monthlyRate: number // Tk
  availability: Localized
  /** ISO date from which the worker can start a new placement. */
  availableFrom: string
}

export type ParsedRequest = {
  serviceType: 'care' | 'on-demand'
  trade: Trade
  hoursPerDay: number
  shift: 'day' | 'night' | 'live-in'
  patientCondition: Localized | null
  area: Localized
  startDate: string // ISO
  genderPreference: 'female' | 'male' | 'any'
  forWhom: Localized
}

export type ParseResult =
  | { ok: true; request: ParsedRequest; confidence: number }
  | { ok: false; followUp: Localized }

export type FairWage = {
  low: number
  high: number
  floor: number
  breakdown: { label: Localized; amount: number }[]
}

export type MatchReason = { feature: FeatureKey; label: Localized; contribution: number }
export type Match = { worker: Worker; score: number; distanceKm: number; reasons: MatchReason[] }

export type Plan = {
  id: 'care-basic' | 'care-plus'
  name: Localized
  monthlyPrice: number
  features: Localized[]
}
export type DurationId = 'one-off' | 'monthly' | '3m' | '6m' | '12m'
export type Duration = { id: DurationId; months: number; discount: number; label: Localized }

export type CareLogEntry = {
  id: string
  time: string // HH:mm
  kind: 'meal' | 'medicine' | 'vitals' | 'mood' | 'note' | 'photo' | 'checkin'
  title: Localized
  detail: Localized
  status?: 'given' | 'missed' | 'ok' | 'alert'
  vitals?: { systolic?: number; diastolic?: number; sugarMmol?: number }
}

export type Alert = {
  id: string
  severity: 'high' | 'medium'
  title: Localized
  detail: Localized
  time: string
  notified: Localized[]
}

export type JobOffer = {
  id: string
  title: Localized
  area: Localized
  distanceKm: number
  shift: Localized
  pay: number
  payUnit: 'month' | 'job'
  expiresInMin: number
  family: Localized
}

export type Earnings = {
  daily: { date: string; amount: number }[]
  monthly: { month: string; amount: number }[]
  digitalIncomeMonths: number
  payoutMethod: 'bkash' | 'nagad'
}

export type MetricSeries = { value: number; history: number[] }
export type ImpactMetrics = {
  workersVerified: MetricSeries
  womenShare: MetricSeries // fraction 0-1
  avgHourlyBefore: MetricSeries // Tk
  avgHourlyAfter: MetricSeries // Tk
  jobsCompleted: MetricSeries
  workers3mDigitalIncome: MetricSeries
}
export type BusinessMetrics = {
  gmv: MetricSeries // Tk
  bookings: MetricSeries
  repeatRate: MetricSeries // fraction
  takeRate: MetricSeries // fraction
  replacementRate: MetricSeries // fraction
}

export type OcrField = { field: Localized; value: Localized; confidence: number }

export type VerificationCase = {
  id: string
  workerName: Localized
  trade: Trade
  submittedAt: string // ISO datetime
  status: 'auto-approved' | 'needs-review' | 'rejected'
  ocr: OcrField[]
  faceMatch: number // 0-1
  flags: Localized[]
}

export type AiBreakdown = {
  ocr: OcrField[]
  faceMatch: { score: number; threshold: 0.8 }
  liveness: { blinks: number; passed: boolean }
  duplicates: { nearestDistances: number[]; workersSearched: number }
  trust: {
    components: { key: string; label: Localized; weight: number; value: number }[]
    total: number
  }
  ranker: { feature: FeatureKey; label: Localized; contribution: number }[]
}
