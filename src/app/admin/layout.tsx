import { notFound } from 'next/navigation'
import { AdminShell } from '@/components/shell/AdminShell'
import { getSession } from '@/lib/server-api'

export default async function Layout({ children }: { children: React.ReactNode }) {
  // src/proxy.ts already answers 404; this keeps the console hidden even if a request skips it.
  const session = await getSession()
  if (session?.user.role !== 'admin' || session.next !== 'home') notFound()
  return <AdminShell>{children}</AdminShell>
}
