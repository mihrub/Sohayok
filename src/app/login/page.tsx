import { Suspense } from 'react'
import { LoginFlow } from '@/components/features/login/LoginFlow'

export default function Page() {
  return (
    <Suspense fallback={null}>
      <LoginFlow />
    </Suspense>
  )
}
