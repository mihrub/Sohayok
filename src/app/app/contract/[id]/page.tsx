import { ContractFlow } from '@/components/features/contract/ContractFlow'
import { apiGet, getSession } from '@/lib/server-api'
import type { ContractView } from '@/types/api'

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const [contract, session] = await Promise.all([apiGet<ContractView>(`/contracts/${encodeURIComponent(id)}`), getSession()])
  return <ContractFlow key={`${contract.key}:${contract.status}`} initial={contract} sandbox={session?.demoMode === true} />
}
