import type { Localized } from '@/i18n/types'

export type { Localized }

export type ServiceId = 'part-time' | 'daily-cook' | 'japa' | 'elderly-care' | 'instant'
export type AreaId = 'gulshan' | 'banani' | 'dhanmondi' | 'uttara' | 'mirpur' | 'mohammadpur'
export type FlatSize = '1bhk' | '2bhk' | '3bhk' | '4bhk'
export type TaskId = 'sweep-mop' | 'dishes' | 'laundry' | 'cooking' | 'baby-care' | 'elderly-care'
export type Schedule = 'part-time' | 'full-time' | 'live-in' | 'instant'
export type Badge = 'bronze' | 'silver' | 'gold'
export type Tier = 1 | 2 | 3
export type FeatureKey = 'distance' | 'skill' | 'rating' | 'reliability' | 'language' | 'availability'

export type Service = { id: ServiceId; name: Localized; tasks: Localized; icon: string }

export type Review = { author: Localized; rating: number; text: Localized; date: string }

export type Worker = {
  id: string
  name: Localized
  initials: string
  gender: 'female' | 'male'
  /** Null when the worker chose not to show it to households. */
  age: number | null
  area: Localized
  areaId: AreaId
  district: Localized
  plateId: Localized
  services: ServiceId[]
  /** Null until verification gives one. */
  badge: Badge | null
  tier: Tier
  yearsExperience: number
  languages: Localized[]
  rating: number // 0-5
  reviewCount: number
  confirmedShifts: number
  trustScore: number // 0-100
  certificates: Localized[]
  /** Details the worker chose to show to households. */
  visibleFields: ('phone' | 'address' | 'age' | 'photo')[]
  /** ISO date of each completed check, or null if not done yet. */
  verification: {
    nid: string | null
    faceMatch: string | null
    police: string | null
    references: string | null
  }
  reviews: Review[]
  /** Expected monthly wage in Tk for a part-time placement. */
  monthlyRate: number
  availability: Localized
  /** ISO date from which the worker can start a new placement. */
  availableFrom: string
}

export type BookingRequest = {
  /** One or more services, in the order of the service list. */
  services: ServiceId[]
  schedule: Schedule
  area: AreaId
  flat: FlatSize
  tasks: TaskId[]
  hoursPerDay: number
  startTime: string
  specialNeeds: Localized | null
  language: 'bn' | 'en' | 'any'
  genderPreference: 'female' | 'male' | 'any'
}

export type HouseholdInput = { area: AreaId; flat: FlatSize; tasks: TaskId[]; hoursPerDay: number }
export type HouseholdEstimate = {
  salary: { low: number; mid: number; high: number }
  floor: number
  subscriptionPerQuarter: 1800
  subscriptionPerMonthEquivalent: 600
  welfareFundPerQuarter: 450
}

export type MatchReason = { feature: FeatureKey; label: Localized; contribution: number }
export type Match = { worker: Worker; score: number; distanceKm: number; expectedWage: number; eligible: boolean; reasons: MatchReason[] }

export type PlanAddOn = { id: 'stepney' | 'instant-hourly' | 'elderly-package'; name: Localized; price: number; perMonth: boolean; comingNext: boolean }
export type Plan = {
  id: 'quarterly'
  name: Localized
  pricePerQuarter: 1800
  perMonthEquivalent: 600
  welfareFundPerQuarter: 450
  commissionPct: 0
  features: Localized[]
  addOns: PlanAddOn[]
}

export type Contract = {
  id: string
  worker: Worker
  household: { name: Localized; area: Localized }
  wage: number
  hours: { start: string; end: string }
  duties: Localized[]
  leave: Localized
  notice: Localized
  trialDay: boolean
  replacementGuarantee: boolean
  stepneyAddOn: { price: number; perMonth: boolean; comingNext: boolean }
}

export type CheckEvent = { time: string; method: 'qr' | 'otp' | 'missed-call' }
export type Shift = {
  date: string // ISO date
  start: string
  end: string
  checkIn?: CheckEvent
  checkOut?: CheckEvent
  confirmation?: { channel: 'app' | 'hotline'; result: 'green' | 'yellow'; time: string }
  overtimeAlert?: boolean
}

export type IvrLine = {
  speaker: 'ivr' | 'worker' | 'agent' | 'system'
  text: Localized
  key?: '1' | '2' | '9'
  sentiment?: { label: Localized; distress: 'low' | 'medium' | 'high'; topics: Localized[] }
}
export type IvrScenario = { id: 'confirm' | 'problem' | 'checkin' | 'sos'; title: Localized; lines: IvrLine[]; outcome: Localized }

export type HotlineLog = {
  time: string
  worker: Localized
  key: '1' | '2' | '9' | 'voice' | 'missed'
  transcript?: Localized
  sentiment?: 'calm' | 'distress'
  handoff: boolean
  outcome: Localized
}

export type ScoreComponent = { key: string; label: Localized; weight: number; value: number }
export type TierInfo = { tier: Tier; name: Localized; rule: Localized; projectedPay: { low: number; high: number } }
export type FlaggedReview = { author: Localized; rating: number; text: Localized; date: string; reason: Localized; status: 'under-review' }
export type Score = {
  before: number
  after: number
  components: ScoreComponent[]
  tier: Tier
  tiers: TierInfo[]
  nextStep: Localized
  reviews: Review[]
  flaggedReview: FlaggedReview
  appealable: boolean
}

export type Lesson = {
  id: 'hygiene' | 'cooking' | 'childcare' | 'elder-care' | 'first-aid'
  title: Localized
  minutes: number
  completed: boolean
  score: number | null
  certificate: Localized | null
}

export type Wallet = {
  balance: number
  savings: number
  payouts: { date: string; amount: number; channel: 'bkash' | 'nagad' | 'dbbl'; status: 'paid' | 'pending' }[]
  payslips: { month: string; gross: number; deductions: 0; net: number; voiceReceipt: Localized }[]
  advance: { eligible: boolean; limit: number }
  loan: { eligible: boolean; limit: number; interest: 0 }
}

export type Benefit = {
  id: 'insurance' | 'education' | 'loans' | 'hygiene' | 'medicine' | 'career' | 'protections'
  title: Localized
  summary: Localized
  points: Localized[]
  status: 'active' | 'eligible' | 'coming-next'
  unlockRule?: Localized
}

export type SupportTurn = { id: string; from: 'user' | 'bot' | 'agent'; text: Localized; options?: Localized[] }
export type GrievanceCase = {
  id: string
  type: Localized
  owner: Localized
  status: 'open' | 'in-progress' | 'resolved'
  deadline: string
  /** The hotline call that opened this case, if one did. */
  ivrScenario?: 'confirm' | 'problem' | 'checkin' | 'sos'
}

export type OcrField = { field: Localized; value: Localized; confidence: number }

export type VerificationCase = {
  id: string
  workerName: Localized
  service: ServiceId
  submittedAt: string // ISO datetime
  /** AI never rejects: it clears, flags for review, or blocks pending a person. */
  status: 'auto-approved' | 'needs-review' | 'blocked-review'
  ocr: OcrField[]
  faceMatch: number // 0-1
  tamper: 'clear' | 'suspicious'
  /** Whether the NID matches another profile. */
  duplicate: 'none' | 'possible'
  age: number
  flags: Localized[]
}

export type AdminOverview = {
  queue: { pending: number; autoCleared: number; needsReview: number }
  liveBookings: number
  activeShifts: number
  sos: { id: string; worker: Localized; area: Localized; time: string; status: 'open' | 'handled' }[]
  complaints: { id: string; type: Localized; status: 'open' | 'in-progress' | 'resolved'; ageHours: number }[]
  fraudFlags: { id: string; kind: Localized; detail: Localized; severity: 'high' | 'medium' }[]
  revenue: {
    subscriptions: number
    quarterRevenue: number
    welfareFund: number
    welfareUsed: { insurance: number; kits: number; loans: number; education: number }
  }
}

export type MetricSeries = { value: number; history: number[] }
export type ImpactMetric = { label: Localized; value: number; unit?: '%' | '৳' | ''; history: number[] }
export type SdgGoal = '1-3' | 4 | 5 | 8 | 10 | 16
export type SdgBlock = { goal: SdgGoal; title: Localized; metrics: ImpactMetric[] }
export type BusinessMetrics = {
  subscriptions: MetricSeries
  quarterRevenue: MetricSeries // Tk
  welfareFund: MetricSeries // Tk
  commissionPct: MetricSeries
  repeatRatePct: MetricSeries
  replacementRatePct: MetricSeries
}
export type Impact = { sdgs: SdgBlock[]; business: BusinessMetrics }
