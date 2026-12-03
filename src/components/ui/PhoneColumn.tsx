'use client'

import { createContext, useContext } from 'react'

/**
 * True inside the phone-column shells (household and worker apps). Overlays
 * that portal to <body>, such as Sheet, use it to line up with the column
 * through the --phone-* variables in globals.css.
 */
export const PhoneColumnContext = createContext(false)

export function useInPhoneColumn(): boolean {
  return useContext(PhoneColumnContext)
}
