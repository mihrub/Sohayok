import { redirect } from 'next/navigation'
import { AttendanceScreen } from '@/components/features/attendance/AttendanceScreen'
import { apiGet, getSession } from '@/lib/server-api'
import type { HouseholdAttendance } from '@/types/api'

export default async function Page() {
  const [{ contract, week, today, door, salary, review }, session] = await Promise.all([apiGet<HouseholdAttendance>('/household/attendance'), getSession()])
  // Attendance starts with an active contract; until then the home screen says what is next.
  if (!contract || !week || !salary || !review) redirect('/app')
  return <AttendanceScreen contract={contract} week={week} today={today} door={door} salary={salary} review={review} sandbox={session?.demoMode === true} />
}
