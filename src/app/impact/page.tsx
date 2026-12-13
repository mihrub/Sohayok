import { ImpactScreen, type ImpactData } from '@/components/features/impact/ImpactScreen'
import { apiGet } from '@/lib/server-api'

export default async function Page() {
  return <ImpactScreen data={await apiGet<ImpactData>('/impact')} />
}
