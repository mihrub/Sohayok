import type { en } from './messages/en'

export type Lang = 'bn' | 'en'

/** localStorage key for the chosen language; also read by the pre-paint script in the root layout. */
export const LANG_STORAGE_KEY = 'shohayok.lang'
export type Localized = { bn: string; en: string }

/** Maps every leaf string literal to `string`, recursing into objects. */
export type DeepStringify<T> = T extends string
  ? string
  : T extends readonly unknown[]
    ? { [K in keyof T]: DeepStringify<T[K]> } // keeps tuple length, so bn must match en item for item
    : { -readonly [K in keyof T]: DeepStringify<T[K]> }
export type Messages = DeepStringify<typeof en>
