import 'server-only'
import { redirect } from 'next/navigation'
import type { WorkerMe } from '@/types/api'
import { apiGetUnless } from './server-api'

/** The signed-in worker's profile. A worker who has not joined yet goes to the join form. */
export async function getWorkerMe(): Promise<WorkerMe> {
  const me = await apiGetUnless<WorkerMe>('/worker/me', 'profile_required')
  if (!me) redirect('/partner/join')
  return me
}
