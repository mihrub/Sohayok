import { PhoneShell } from '@/components/shell/PhoneShell'

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <PhoneShell area="supportArea" tabs={[]}>
      {children}
    </PhoneShell>
  )
}
