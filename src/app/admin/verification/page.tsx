import { VerificationQueue } from '@/components/features/admin/VerificationQueue'
import { apiGet } from '@/lib/server-api'
import type { AdminVerificationCase } from '@/types/api'

export default async function Page() {
  return <VerificationQueue cases={await apiGet<AdminVerificationCase[]>('/admin/verification')} />
}
