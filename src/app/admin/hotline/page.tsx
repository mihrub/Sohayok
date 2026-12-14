import { HotlineLog } from '@/components/features/admin/HotlineLog'
import { apiGet } from '@/lib/server-api'
import type { AdminCall } from '@/types/api'

export default async function Page() {
  return <HotlineLog calls={await apiGet<AdminCall[]>('/admin/hotline')} />
}
