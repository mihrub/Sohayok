import { DEMO_BOOKING, getContract, getDemoWorkerId, getShifts } from '@/data'
import type { CheckEvent } from '@/data'
import { DEMO_TODAY } from '@/components/features/booking/parts'

/** Today's shift for Rehana (Wednesday 2 December): 8:00 AM to 12:00 PM. */
export const TODAY = getShifts().find((s) => s.date === DEMO_TODAY)!

/** Where she works: Tanvir Ahmed's home in Dhanmondi, from the demo contract. */
export const CONTRACT = getContract(getDemoWorkerId(), DEMO_BOOKING)

/** The household's phone shows this code at the door; typed in, it checks her in. */
export const CHECKIN_CODE = '4821'

/** The demo clock: she checks in at the data's time and out when the shift ends. */
export const CHECKIN_TIME = TODAY.checkIn?.time ?? TODAY.start
export const CHECKOUT_TIME = TODAY.end

export type Method = CheckEvent['method']
export const METHODS: Method[] = ['qr', 'otp', 'missed-call']
