// Every screen reads data through these getters. On Dec 11 they become API calls.
import type { Worker } from '@/types/domain'
import { listWorkers } from './workers'

export function getWorkers(): Worker[] {
  return listWorkers()
}
export function getWorker(id: string): Worker | undefined {
  return listWorkers().find((w) => w.id === id)
}
export function getDemoWorkerId(): 'w-rehana' {
  return 'w-rehana'
}

export { DEMO_REQUEST, estimateFairWage, parseRequest } from './requests'
export { getMatches, RANKER_WEIGHTS } from './matches'
export { DURATIONS, getPlans } from './plans'
export { checkVitals, getAlerts, getCareLog, getCareSummary } from './care'
export { getEarnings, getJobs } from './jobs'
export { getBusinessMetrics, getImpactMetrics } from './metrics'
export { getVerificationQueue } from './verification'
export { getAiBreakdown } from './ai'
export type * from '@/types/domain'
