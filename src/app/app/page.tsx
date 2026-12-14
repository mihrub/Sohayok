import { HomeScreen } from '@/components/features/booking/HomeScreen'
import { apiGet } from '@/lib/server-api'
import type { ContractView, HouseholdAttendance, HouseholdMe } from '@/types/api'

export default async function Page() {
  const [me, attendance] = await Promise.all([apiGet<HouseholdMe>('/household/me'), apiGet<HouseholdAttendance>('/household/attendance')])
  // A signed contract that has not started: show who it is waiting for.
  const pending = !attendance.contract && me.activeContract?.status === 'signed' ? await apiGet<ContractView>(`/contracts/${me.activeContract.key}`) : null
  return <HomeScreen me={me} attendance={attendance} pending={pending} />
}
