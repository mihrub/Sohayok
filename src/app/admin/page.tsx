import { Overview } from '@/components/features/admin/Overview'
import { apiGet } from '@/lib/server-api'
import type { AdminCall, AdminCallback, AdminFinanceRequest, AdminPayment, AdminReview } from '@/types/api'
import type { AdminOverview } from '@/types/domain'

export default async function Page() {
  const [data, calls, reviews, requests, callbacks, payments] = await Promise.all([
    apiGet<AdminOverview>('/admin/overview'),
    apiGet<AdminCall[]>('/admin/hotline'),
    apiGet<AdminReview[]>('/admin/reviews'),
    apiGet<AdminFinanceRequest[]>('/admin/finance'),
    apiGet<AdminCallback[]>('/admin/callbacks'),
    apiGet<AdminPayment[]>('/admin/payments'),
  ])
  return <Overview data={data} calls={calls} reviews={reviews} requests={requests} callbacks={callbacks} payments={payments} now={new Date().toISOString()} />
}
