import { JoinForm } from '@/components/features/join/JoinForm'
import { apiGetUnless, getSession } from '@/lib/server-api'
import type { WorkerMe } from '@/types/api'

export default async function Page() {
  // Someone who already joined edits the same profile; a new worker starts empty.
  const existing = await apiGetUnless<WorkerMe>('/worker/me', 'profile_required')
  // The voice on this form is a demo that fills in a sample answer: real workers never see it.
  const session = await getSession()
  return <JoinForm existing={existing} demo={session?.demoMode === true} />
}
