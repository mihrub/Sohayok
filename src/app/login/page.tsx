import { LoginFlow } from '@/components/features/login/LoginFlow'
import { DEMO } from '@/lib/config'
import { getSession } from '@/lib/server-api'

export default async function Page() {
  // A half-finished sign-up (role, consent or the admin's second factor) resumes where it stopped.
  return <LoginFlow session={await getSession()} demo={DEMO} />
}
