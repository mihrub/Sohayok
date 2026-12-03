import { ContractFlow } from '@/components/features/contract/ContractFlow'
import { getWorkers } from '@/data'

export const dynamicParams = false

export function generateStaticParams() {
  return getWorkers().map((w) => ({ id: w.id }))
}

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  return <ContractFlow workerId={id} />
}
