import type { Metadata } from 'next'
import { PassCheck } from '@/components/features/verify/PassCheck'
import { apiGetPublic } from '@/lib/server-api'
import type { GatePassCheck } from '@/types/api'

// The pass token is in the address: keep the page out of search engines and out of Referer headers.
export const metadata: Metadata = { title: 'Gate pass check', robots: { index: false, follow: false }, referrer: 'no-referrer' }

/** The shape the API accepts; anything else is not a pass. */
const TOKEN = /^[A-Za-z0-9_.-]{10,1024}$/

export default async function Page({ searchParams }: { searchParams: Promise<{ t?: string | string[] }> }) {
  const raw = (await searchParams).t
  const token = typeof raw === 'string' && TOKEN.test(raw) ? raw : null
  const result = token ? await apiGetPublic<GatePassCheck>(`/gate-pass/${token}`) : null
  return <PassCheck result={result} hasToken={token !== null} />
}
