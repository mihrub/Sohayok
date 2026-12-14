import { ScoreScreen } from '@/components/features/score/ScoreScreen'
import { apiGet } from '@/lib/server-api'
import { getWorkerMe } from '@/lib/worker'
import type { WorkerScore } from '@/types/api'
import type { Lesson } from '@/types/domain'

export default async function Page() {
  const me = await getWorkerMe()
  const [score, lessons] = await Promise.all([apiGet<WorkerScore>('/worker/score'), apiGet<Lesson[]>('/worker/training')])
  return <ScoreScreen me={me} score={score} lessons={lessons} />
}
