import { SupportScreen } from '@/components/features/support/SupportScreen'
import { apiGet } from '@/lib/server-api'
import type { SupportCase, SupportFacts } from '@/types/api'

export default async function Page() {
  const [facts, cases] = await Promise.all([apiGet<SupportFacts>('/support/facts'), apiGet<SupportCase[]>('/support/cases')])
  return <SupportScreen facts={facts} cases={cases} />
}
