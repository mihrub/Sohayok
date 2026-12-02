// SYNTHETIC DEMO DATA: generated for the Round 1 mockup; not real people.
import type { MetricSeries } from '@/types/domain'

export const series = (history: number[]): MetricSeries => ({ value: history[history.length - 1], history })
