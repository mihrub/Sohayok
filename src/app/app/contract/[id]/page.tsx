import { StubPage } from '@/components/shell/StubPage'
import { getWorkers } from '@/data'

export const dynamicParams = false

export function generateStaticParams() {
  return getWorkers().map((w) => ({ id: w.id }))
}

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  await params
  return <StubPage page="contract" />
}
