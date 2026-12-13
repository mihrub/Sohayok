import { AccountScreen } from '@/components/features/account/AccountScreen'
import { apiGet, getSession } from '@/lib/server-api'
import type { ContractView, HouseholdMe } from '@/types/api'

export default async function Page() {
  const [session, me] = await Promise.all([getSession(), apiGet<HouseholdMe>('/household/me')])
  const contract = me.activeContract ? await apiGet<ContractView>(`/contracts/${encodeURIComponent(me.activeContract.key)}`) : null
  return <AccountScreen me={me} phoneMasked={session?.user.phoneMasked ?? ''} contract={contract} />
}
