import { WorkerHome } from '@/components/features/shift/WorkerHome'
import { apiGet, apiGetOptional } from '@/lib/server-api'
import { getWorkerMe } from '@/lib/worker'
import type { ContractView, WorkerToday, WorkerWallet } from '@/types/api'

type Benefit = { id: string; status: 'active' | 'eligible' | 'coming-next' }

export default async function Page() {
  const me = await getWorkerMe()
  const [today, offers, wallet, benefits] = await Promise.all([
    apiGet<WorkerToday>('/worker/today'),
    apiGet<ContractView[]>('/worker/offers'),
    apiGet<WorkerWallet>('/worker/wallet'),
    apiGet<Benefit[]>('/worker/benefits'),
  ])
  // Duties and wage come from the contract behind today's shift, or the next one.
  const key = today.shifts[0]?.contract.key ?? today.next?.contractId
  const contract = key ? await apiGetOptional<ContractView>(`/contracts/${encodeURIComponent(key)}`) : null
  return (
    <WorkerHome
      me={me}
      today={today}
      offers={offers}
      wallet={wallet}
      contract={contract}
      benefits={{ insured: benefits.some((b) => b.id === 'insurance' && b.status === 'active'), eligible: benefits.filter((b) => b.status === 'eligible').length }}
    />
  )
}
