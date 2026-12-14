import { ContractFlow } from '@/components/features/contract/ContractFlow'
import { apiGet } from '@/lib/server-api'
import type { ContractView } from '@/types/api'

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const contract = await apiGet<ContractView>(`/contracts/${encodeURIComponent(id)}`)
  return <ContractFlow key={`${contract.key}:${contract.status}`} initial={contract} />
}
