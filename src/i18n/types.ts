import type { en } from './messages/en'

export type Lang = 'bn' | 'en'
export type Localized = { bn: string; en: string }

/** Maps every leaf string literal to `string`, recursing into objects. */
export type DeepStringify<T> = T extends string
  ? string
  : T extends readonly (infer U)[]
    ? readonly DeepStringify<U>[]
    : { -readonly [K in keyof T]: DeepStringify<T[K]> }
export type Messages = DeepStringify<typeof en>
