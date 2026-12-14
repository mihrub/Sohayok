import { type PipeTransform } from '@nestjs/common'
import { z } from 'zod'
import { badRequest } from './errors.js'

/** Validates and strips input with a strict Zod schema. Unknown keys are an error, not ignored. */
export class ZodPipe<S extends z.ZodType> implements PipeTransform {
  constructor(private readonly schema: S) {}
  transform(value: unknown): z.infer<S> {
    const res = this.schema.safeParse(value ?? {})
    if (!res.success) {
      // Report where and what kind of problem, never the submitted value itself.
      const issues = res.error.issues.slice(0, 20).map((i) => ({ path: i.path.join('.'), code: i.code, message: i.message }))
      throw badRequest('validation_failed', 'Some fields are missing or not valid.', issues)
    }
    return res.data
  }
}

/** Ids from the URL: cuid() values or seeded slugs such as "w-rehana". */
export const IdSchema = z.string().regex(/^[a-z0-9][a-z0-9-]{1,39}$/i, 'Not a valid id')
export const IdPipe = new ZodPipe(IdSchema)
