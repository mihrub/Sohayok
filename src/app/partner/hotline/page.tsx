import { HotlineScreen } from '@/components/features/ivr/HotlineScreen'
import { apiGet } from '@/lib/server-api'
import { getWorkerMe } from '@/lib/worker'
import type { WorkerToday } from '@/types/api'

export default async function Page() {
  await getWorkerMe()
  return <HotlineScreen today={await apiGet<WorkerToday>('/worker/today')} />
}
