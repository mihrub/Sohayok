import { VerifyFlow } from '@/components/features/verify/VerifyFlow'
import { DEMO } from '@/lib/config'
import { apiGet, getSession } from '@/lib/server-api'
import { getWorkerMe } from '@/lib/worker'
import type { VerificationStatus } from '@/types/api'

export default async function Page() {
  const me = await getWorkerMe()
  const [status, session] = await Promise.all([apiGet<VerificationStatus>('/worker/verification'), getSession()])
  // Sample photos only when both the site and the API run as a demo.
  return <VerifyFlow me={me} status={status} demo={DEMO && session?.demoMode === true} />
}
