// SYNTHETIC DEMO DATA: generated for the Round 1 mockup; not real people.
import type { BusinessMetrics, ImpactMetrics, MetricSeries } from '@/types/domain'

const series = (history: number[]): MetricSeries => ({ value: history[history.length - 1], history })

/** SDG 8.3 counters for a small synthetic pilot. History is the last 8 weeks. */
export function getImpactMetrics(): ImpactMetrics {
  return {
    workersVerified: series([48, 77, 112, 149, 190, 238, 281, 326]),
    womenShare: series([0.71, 0.72, 0.72, 0.73, 0.74, 0.74, 0.75, 0.75]),
    avgHourlyBefore: series([58, 58, 59, 59, 60, 60, 60, 61]),
    avgHourlyAfter: series([66, 69, 72, 74, 77, 79, 81, 84]),
    jobsCompleted: series([64, 131, 228, 349, 507, 689, 902, 1148]),
    workers3mDigitalIncome: series([0, 6, 15, 29, 47, 68, 92, 119]),
  }
}

/** Business view of the same pilot. GMV in Tk, rates as fractions. */
export function getBusinessMetrics(): BusinessMetrics {
  return {
    gmv: series([310000, 520000, 790000, 1080000, 1420000, 1790000, 2210000, 2680000]),
    bookings: series([41, 79, 124, 171, 226, 284, 347, 412]),
    repeatRate: series([0.18, 0.22, 0.27, 0.31, 0.35, 0.38, 0.41, 0.43]),
    takeRate: series([0.15, 0.15, 0.16, 0.16, 0.16, 0.17, 0.17, 0.17]),
    replacementRate: series([0.12, 0.11, 0.1, 0.09, 0.08, 0.07, 0.07, 0.06]),
  }
}
