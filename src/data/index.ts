// Every screen reads data through these getters. On Dec 11 they become API calls.
// Getters return deep copies so a screen can sort or edit its result without
// corrupting the shared fixtures. Exported constants are deep-frozen instead.
import type {
  AdminOverview, Benefit, BookingRequest, Contract, GrievanceCase, HotlineLog, HouseholdEstimate, Impact, IvrScenario,
  Lesson, Localized, Match, Plan, Score, Service, Shift, SupportTurn, VerificationCase, Wallet, Worker, AreaId,
} from '@/types/domain'
import * as admin from './admin'
import * as benefits from './benefits'
import * as booking from './booking'
import * as contract from './contract'
import * as impact from './impact'
import * as ivr from './ivr'
import * as matches from './matches'
import * as plans from './plans'
import * as score from './score'
import * as services from './services'
import * as shifts from './shifts'
import * as support from './support'
import * as verification from './verification'
import * as wallet from './wallet'
import { listWorkers } from './workers'

const copy = <T>(v: T): T => structuredClone(v)

export function getWorkers(): Worker[] {
  return copy(listWorkers())
}
export function getWorker(id: string): Worker | undefined {
  return copy(listWorkers().find((w) => w.id === id))
}
export function getDemoWorkerId(): 'w-rehana' {
  return 'w-rehana'
}

export const DEMO_BOOKING = booking.DEMO_BOOKING
export { AREA_RATES, DAYS_PER_MONTH, FLAT_FACTORS, TASK_PREMIUMS, calculateHousehold } from './calculator'
export { RANKER_WEIGHTS } from './matches'
export { TIERS } from './score'
export { TASK_LABELS } from './services'

export function getServices(): Service[] {
  return copy(services.listServices())
}
export function getAreas(): { id: AreaId; name: Localized }[] {
  return copy(services.AREAS)
}
export function getFairWage(b: BookingRequest): HouseholdEstimate {
  return copy(booking.getFairWage(b))
}
export function getMatches(b: BookingRequest, excludeIds?: string[]): Match[] {
  return copy(matches.getMatches(b, excludeIds))
}
export function getContract(workerId: string, b: BookingRequest): Contract {
  return copy(contract.getContract(workerId, b))
}
export function getPlans(): Plan[] {
  return copy(plans.getPlans())
}
export function getShifts(): Shift[] {
  return copy(shifts.getShifts())
}
export function getIvrScenarios(): IvrScenario[] {
  return copy(ivr.getIvrScenarios())
}
export function getHotlineLogs(): HotlineLog[] {
  return copy(ivr.getHotlineLogs())
}
export function getScore(workerId: string): Score {
  return copy(score.getScore(workerId))
}
export function getTraining(): Lesson[] {
  return copy(score.getTraining())
}
export function getWallet(workerId: string): Wallet {
  return copy(wallet.getWallet(workerId))
}
export function getBenefits(): Benefit[] {
  return copy(benefits.getBenefits())
}
export function getSupportThread(): SupportTurn[] {
  return copy(support.getSupportThread())
}
export function getCases(): GrievanceCase[] {
  return copy(support.getCases())
}
export function getAdminOverview(): AdminOverview {
  return copy(admin.getAdminOverview())
}
export function getVerificationQueue(): VerificationCase[] {
  return copy(verification.getVerificationQueue())
}
export function getImpact(): Impact {
  return copy(impact.getImpact())
}
export type * from '@/types/domain'
