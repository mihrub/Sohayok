import { Overview } from '@/components/features/admin/Overview'
import { apiGet } from '@/lib/server-api'
import type { AdminCall, AdminCallback, AdminFinanceRequest, AdminReview } from '@/types/api'
import type { AdminOverview } from '@/types/domain'

export default async function Page() {
  const [data, calls, reviews, requests, callbacks] = await Promise.all([
    apiGet<AdminOverview>('/admin/overview'),
    apiGet<AdminCall[]>('/admin/hotline'),
    apiGet<AdminReview[]>('/admin/reviews'),
    apiGet<AdminFinanceRequest[]>('/admin/finance'),
    apiGet<AdminCallback[]>('/admin/callbacks'),
  ])
  return <Overview data={data} calls={calls} reviews={reviews} requests={requests} callbacks={callbacks} now={new Date().toISOString()} />
}
