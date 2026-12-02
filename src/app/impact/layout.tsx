import { PublicShell } from '@/components/shell/PublicShell'

export default function Layout({ children }: { children: React.ReactNode }) {
  return <PublicShell>{children}</PublicShell>
}
