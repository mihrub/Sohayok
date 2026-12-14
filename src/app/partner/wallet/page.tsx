import { WalletScreen } from '@/components/features/wallet/WalletScreen'
import { apiGet } from '@/lib/server-api'
import { getWorkerMe } from '@/lib/worker'
import type { WorkerWallet } from '@/types/api'

export default async function Page() {
  const me = await getWorkerMe()
  return <WalletScreen me={me} wallet={await apiGet<WorkerWallet>('/worker/wallet')} />
}
