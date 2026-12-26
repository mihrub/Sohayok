// What the Shohayok API returns. The shapes extend the domain types the screens were built on.
import type { AreaId, Badge, Contract, FlaggedReview, FlatSize, HotlineLog, HouseholdEstimate, Lesson, Localized, Match, Review, Schedule, ScoreComponent, ServiceId, Shift, TaskId, Tier, TierInfo, Worker } from './domain'

export type ContractStatus = 'draft' | 'signed' | 'active' | 'ended' | 'replaced' | 'cancelled'

export type ContractView = Contract & {
  /** The id to call the API with; `id` is the printed contract number. */
  key: string
  status: ContractStatus
  range: { low: number; mid: number; high: number; floor: number }
  startDate: string | null
  acceptance: { household: string | null; worker: string | null }
  subscription: { status: string; startsAt: string | null; endsAt: string | null; pricePerQuarter: number } | null
  bookingId: string
}

export type ShiftView = Shift & { id: string; contractId: string; rating?: number }

export type BookingView = {
  id: string
  status: 'open' | 'contracted' | 'cancelled'
  services: ServiceId[]
  schedule: Schedule
  area: AreaId
  flat: FlatSize
  tasks: TaskId[]
  hoursPerDay: number
  startTime: string
  endTime: string
  specialNeeds: Localized | null
  language: 'bn' | 'en' | 'any'
  genderPreference: 'female' | 'male' | 'any'
  fairWage: HouseholdEstimate
  createdAt: string
}

export type HouseholdMe = {
  name: Localized
  area: { id: AreaId; name: Localized }
  addressOnFile: boolean
  activeContract: { key: string; id: string; status: ContractStatus; workerId: string } | null
  latestBooking: BookingView | null
}

/** The QR (rows of '0' and '1' modules) and four-digit code a worker uses to check in at the door. */
export type DoorPass = { code: string; token: string; qr: string[] }

export type HouseholdAttendance = {
  contract: ContractView | null
  week: { from: string; today: string; shifts: ShiftView[] } | null
  today: ShiftView | null
  door: DoorPass | null
  salary: {
    month: string
    wage: number
    confirmedDays: number
    paid: boolean
    paidAt: string | null
    /** The contract's latest pay slips, newest first. */
    slips: { month: string; gross: number; deductions: number; net: number; confirmedDays: number; paidAt: string; synthetic: boolean }[]
  } | null
  review: { month: string; given: boolean } | null
}

export type PaymentView = {
  id: string
  kind: 'subscription' | 'salary'
  method: 'bkash' | 'nagad' | 'card'
  amount: number
  currency: 'BDT'
  status: 'initiated' | 'succeeded' | 'failed'
  period: string | null
  createdAt: string
  completedAt: string | null
  sandbox: boolean
}

/** Starting the quarterly subscription. Salary checkout returns a PaymentView directly. */
export type CheckoutResult = { status: 'pending' | 'already_active'; subscriptionId: string; payment: PaymentView | null }

/** How one automatic call to a helper stands. `skipped`: she was not called (she did not agree to calls, or has had enough today). */
export type CallStatus = 'queued' | 'calling' | 'available' | 'unavailable' | 'no_answer' | 'failed' | 'skipped'
export type CallsView = { enabled: boolean; simulated: boolean; calls: { workerId: string; status: CallStatus; askedAt: string }[] }

export type MatchList = Match[]

/** The worker's own profile: what households see, plus what only she sees (masked). */
export type WorkerMe = Worker & {
  status: 'DRAFT' | 'PENDING_VERIFICATION' | 'ACTIVE' | 'SUSPENDED'
  phoneMasked: string
  private: {
    emergencyContact: { name: string; relation: string; phoneMasked: string } | null
    payout: { channel: 'bkash' | 'nagad' | 'dbbl'; accountMasked: string | null } | null
    preferredStart: string
    preferredEnd: string
    /** She agreed to automatic calls about new work. */
    acceptsCalls: boolean
  }
}

/** A shift on the worker's day, with where it is. */
export type WorkerShift = ShiftView & {
  contract: { key: string; id: string; wage: number; household: { name: Localized; area: Localized } }
}

export type WorkerToday = { today: string; shifts: WorkerShift[]; next: ShiftView | null }

/** What the hotline (or its on-screen simulator) did with a call. */
export type IvrResult = {
  result: 'checkin' | 'checkout' | 'confirmed' | 'flagged' | 'sos'
  outcome: Localized
  at: string
  shift: ShiftView | null
  case: { id: string; owner: Localized } | null
  sos: string | null
  handoff: boolean
  analysis: { label: Localized; distress: 'low' | 'medium' | 'high'; topics: Localized[]; evidence: string[] } | null
}

/** The worker's money: this month's pay, pay slips, and what she can borrow interest-free. */
/** Where a worker's pay lands. */
export type PayoutChannel = 'bkash' | 'nagad' | 'dbbl'

export type WorkerWallet = {
  /** Paid out to her this month. */
  balance: number
  savings: number
  payouts: { id: string; date: string; amount: number; channel: PayoutChannel; status: 'pending' | 'paid' }[]
  payslips: {
    month: string
    /** The contract the slip is for: its code (SH-…) and the household. */
    contract: { id: string; household: Localized }
    paidAt: string
    /** Where this month's pay landed, when the payout is known. */
    channel: PayoutChannel | null
    /** Seeded demo history, not a payment made in this demo. */
    synthetic: boolean
    gross: number
    deductions: number
    net: number
    confirmedDays: number
    voiceReceipt: Localized
    amountLabel: Localized
  }[]
  advance: { eligible: boolean; limit: number }
  loan: { eligible: boolean; limit: number; interest: number }
  requests: { id: string; kind: 'advance' | 'loan'; amount: number; status: 'pending' | 'approved'; createdAt: string }[]
}

/** One ID check, as the worker sees it. The checks are labelled with the provider that ran them. */
export type VerificationView = {
  id: string
  status: 'auto-approved' | 'needs-review' | 'blocked-review' | 'approved' | 'rejected'
  documentType: 'smart' | 'legacy' | 'birth' | 'passport'
  submittedAt: string
  ocr: { field: Localized; value: Localized; confidence: number }[]
  faceMatch: number
  liveness: boolean
  tamper: 'clear' | 'suspicious'
  registry: 'match' | 'mismatch' | 'unavailable'
  age: number
  duplicate: 'none' | 'possible'
  flags: Localized[]
  police: string | null
  reference: string | null
  provider: string
}

export type VerificationStatus = { badge: Badge | null; tier: number; case: VerificationView | null }

/** A signed, expiring gate pass: the QR opens /pass?t=… for the guard. */
export type GatePassView = { token: string; url: string; expiresAt: string; qr: string[] }

export type PoliceFormView = {
  name: Localized
  father: Localized
  nid: Localized
  age: number
  area: Localized
  services: Localized[]
  emergencyContact: { name: string; relation: string; phoneMasked: string } | null
  badge: Badge | null
  generatedAt: string
}

/** What a guard sees after scanning a gate pass: only what a gate needs. */
export type GatePassCheck =
  | {
      valid: true
      worker: { name: Localized; initials: string; badge: Badge; plateId: Localized; services: ServiceId[]; verifiedOn: string | null }
      expiresAt: string
    }
  | { valid: false; reason: Localized }

/** Her Trust Score, how it is made, the career ladder and her reviews. */
export type WorkerScore = {
  before: number
  after: number
  components: ScoreComponent[]
  tier: Tier
  tiers: TierInfo[]
  nextStep: Localized
  rating: number
  confirmedShifts: number
  reviews: (Review & { id: string })[]
  /** The review a person is checking, if any. */
  flaggedReview: (FlaggedReview & { id: string; appealed: boolean }) | null
  appealable: boolean
  /** The course that most helps her toward the next tier. */
  suggestion: Lesson['id'] | null
}

/** The server's grade for one quiz attempt. */
export type QuizResult = {
  right: number
  total: number
  /** Percent. */
  score: number
  passed: boolean
  certificate: Localized | null
  trustScore: number
  tier: { before: number; after: number }
  badge: Badge | null
}

/** A case in the reviewers' queue: the AI's results, and the decision if a person made one. */
export type AdminVerificationCase = VerificationView & {
  workerName: Localized
  service: ServiceId
  /** "resubmit: …" when a reviewer asked for a new document. */
  decisionNote: string | null
  decidedAt: string | null
}

/** One hotline call today. `pending` while the call is still going. */
export type AdminCall = Omit<HotlineLog, 'key'> & { id: string; key: HotlineLog['key'] | 'pending'; caseId: string | null }

/** A review the AI held back, with the worker's appeal if she sent one. */
export type AdminReview = { id: string; worker: Localized; rating: number; text: Localized; date: string; reasons: Localized[]; appeal: string | null }

/** An advance or loan waiting for a person. */
export type AdminFinanceRequest = { id: string; kind: 'advance' | 'loan'; amount: number; worker: Localized; trustScore: number; createdAt: string; interest: 0 }

/** A payment outside any gateway, waiting for a person to see the money. */
export type AdminPayment = { id: string; kind: 'subscription' | 'salary'; method: 'bkash' | 'nagad' | 'card'; amount: number; household: Localized; phone: string; contract: string | null; createdAt: string }
/** A "call me back" request from the public site, waiting for a person to call. */
export type AdminCallback = { id: string; phone: string; preferredTime: 'morning' | 'afternoon' | 'evening'; createdAt: string }

/** A support case as its owner sees it: a named person and a reply deadline. */
export type SupportCase = {
  id: string
  type: Localized
  owner: Localized
  status: 'open' | 'in-progress' | 'resolved'
  /** Dhaka date the reply is due. */
  deadline: string
  ivrScenario?: 'confirm' | 'problem' | 'checkin' | 'sos'
  anonymous: boolean
  legalAidReferred: boolean
  createdAt: string
}

/** What the support assistant can answer from the caller's own records. Null parts are not a worker's. */
export type SupportFacts = {
  agent: Localized
  booking: { today: Shift | null; next: Shift | null } | null
  wage: { amount: number; date: string } | null
  verify: { status: 'auto_approved' | 'needs_review' | 'blocked_review' | 'approved' | 'rejected'; faceMatch: number } | null
}
