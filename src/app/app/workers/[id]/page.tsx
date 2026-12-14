import { WorkerProfile } from '@/components/features/match/WorkerProfile'
import type { Worker } from '@/data'
import { apiGet } from '@/lib/server-api'

type Props = { params: Promise<{ id: string }>; searchParams: Promise<{ booking?: string | string[] }> }

export default async function Page({ params, searchParams }: Props) {
  const [{ id }, { booking }] = await Promise.all([params, searchParams])
  const worker = await apiGet<Worker>(`/workers/${encodeURIComponent(id)}`)
  return <WorkerProfile worker={worker} bookingId={typeof booking === 'string' ? booking : null} />
}
