import { Suspense } from 'react'
import { BookingForm, BookingFormFallback } from '@/components/features/booking/BookingForm'

export default function Page() {
  return (
    <Suspense fallback={<BookingFormFallback />}>
      <BookingForm />
    </Suspense>
  )
}
