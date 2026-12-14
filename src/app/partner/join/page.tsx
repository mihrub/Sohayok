import { JoinForm } from '@/components/features/join/JoinForm'
import { apiGetUnless } from '@/lib/server-api'
import type { WorkerMe } from '@/types/api'

export default async function Page() {
  // Someone who already joined edits the same profile; a new worker starts empty.
  const existing = await apiGetUnless<WorkerMe>('/worker/me', 'profile_required')
  return <JoinForm existing={existing} />
}
