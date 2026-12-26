import { redirect } from 'next/navigation'
import { MatchesScreen } from '@/components/features/match/MatchesScreen'
import type { Match } from '@/data'
import { apiGet } from '@/lib/server-api'
import type { BookingView, CallsView, HouseholdMe } from '@/types/api'

export default async function Page({ searchParams }: { searchParams: Promise<{ booking?: string | string[] }> }) {
  const param = (await searchParams).booking
  let id = typeof param === 'string' ? param : null
  if (!id) {
    // No booking named: the household's open booking, or the booking form.
    const me = await apiGet<HouseholdMe>('/household/me')
    if (me.latestBooking?.status !== 'open') redirect('/app/book')
    id = me.latestBooking.id
  }
  const path = `/bookings/${encodeURIComponent(id)}`
  const [booking, matches, calls] = await Promise.all([apiGet<BookingView>(path), apiGet<Match[]>(`${path}/matches`), apiGet<CallsView>(`${path}/calls`)])
  return <MatchesScreen key={booking.id} booking={booking} matches={matches} calls={calls} />
}
