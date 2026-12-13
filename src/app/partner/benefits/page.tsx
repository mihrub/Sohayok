import { BenefitsScreen } from '@/components/features/benefits/BenefitsScreen'
import { apiGet } from '@/lib/server-api'
import { getWorkerMe } from '@/lib/worker'
import type { WorkerScore } from '@/types/api'
import type { Benefit } from '@/types/domain'

export default async function Page() {
  const me = await getWorkerMe()
  const [benefits, score] = await Promise.all([apiGet<Benefit[]>('/worker/benefits'), apiGet<WorkerScore>('/worker/score')])
  return <BenefitsScreen me={me} benefits={benefits} tiers={score.tiers} confirmedShifts={score.confirmedShifts} />
}
