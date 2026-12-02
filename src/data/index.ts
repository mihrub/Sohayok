// Every screen reads data through these getters. On Dec 11 they become API calls.
// Getters return deep copies so a screen can sort or edit its result without
// corrupting the shared fixtures. Exported constants are deep-frozen instead.
import type { Alert, BusinessMetrics, CareLogEntry, Earnings, FairWage, ImpactMetrics, JobOffer, Localized, Match, ParseResult, ParsedRequest, Plan, VerificationCase, AiBreakdown, Worker } from '@/types/domain'
import * as ai from './ai'
import * as care from './care'
import * as jobs from './jobs'
import * as matches from './matches'
import * as metrics from './metrics'
import * as plans from './plans'
import * as requests from './requests'
import * as verification from './verification'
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

export const DEMO_REQUEST = requests.DEMO_REQUEST
export const DURATIONS = plans.DURATIONS
export { RANKER_WEIGHTS } from './matches'

export function parseRequest(text: string): ParseResult {
  return copy(requests.parseRequest(text))
}
export function estimateFairWage(r: ParsedRequest): FairWage {
  return copy(requests.estimateFairWage(r))
}
export function getMatches(r: ParsedRequest, excludeIds?: string[]): Match[] {
  return copy(matches.getMatches(r, excludeIds))
}
export function getPlans(): Plan[] {
  return copy(plans.getPlans())
}
export function getCareLog(): CareLogEntry[] {
  return copy(care.getCareLog())
}
export function getCareSummary(): Localized {
  return copy(care.getCareSummary())
}
export function getAlerts(): Alert[] {
  return copy(care.getAlerts())
}
export function checkVitals(e: { systolic: number; diastolic: number } | { sugarMmol: number }, time?: string): Alert | null {
  return copy(care.checkVitals(e, time))
}
export function getJobs(): JobOffer[] {
  return copy(jobs.getJobs())
}
export function getEarnings(): Earnings {
  return copy(jobs.getEarnings())
}
export function getImpactMetrics(): ImpactMetrics {
  return copy(metrics.getImpactMetrics())
}
export function getBusinessMetrics(): BusinessMetrics {
  return copy(metrics.getBusinessMetrics())
}
export function getVerificationQueue(): VerificationCase[] {
  return copy(verification.getVerificationQueue())
}
export function getAiBreakdown(workerId: string): AiBreakdown {
  return copy(ai.getAiBreakdown(workerId))
}
export type * from '@/types/domain'
