import { StubPage } from '@/components/shell/StubPage'
import { getWorkers } from '@/data'

export const dynamicParams = false

export function generateStaticParams() {
  return getWorkers().map((w) => ({ workerId: w.id }))
}

export default async function Page({ params }: { params: Promise<{ workerId: string }> }) {
  await params
  return <StubPage page="adminAi" />
}
