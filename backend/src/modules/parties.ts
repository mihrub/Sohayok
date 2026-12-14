import { Injectable } from '@nestjs/common'
import type { Household, Worker } from '../../generated/prisma/client.js'
import { forbidden, notFound } from '../common/errors.js'
import type { AuthContext } from '../common/http.js'
import { PrismaService } from '../common/prisma.service.js'

/**
 * Resolves the caller's own household or worker record. Every query for user data
 * is scoped through these, so an id in a URL can never reach someone else's records.
 */
@Injectable()
export class Parties {
  constructor(private readonly prisma: PrismaService) {}

  async household(auth: AuthContext): Promise<Household> {
    if (auth.role !== 'HOUSEHOLD') throw forbidden()
    const h = await this.prisma.household.findUnique({ where: { userId: auth.userId } })
    if (!h) throw forbidden('profile_required', 'Set up your household first.')
    return h
  }

  async worker(auth: AuthContext): Promise<Worker> {
    if (auth.role !== 'WORKER') throw forbidden()
    const w = await this.prisma.worker.findUnique({ where: { userId: auth.userId } })
    if (!w) throw forbidden('profile_required', 'Finish joining first.')
    return w
  }

  async workerOrNull(auth: AuthContext): Promise<Worker | null> {
    if (auth.role !== 'WORKER') return null
    return this.prisma.worker.findUnique({ where: { userId: auth.userId } })
  }

  /** A contract the caller is a party to; anything else is "not found". */
  async contract(auth: AuthContext, id: string) {
    const c = await this.prisma.contract.findUnique({ where: { id }, include: { household: true, worker: true, booking: true, subscription: true } })
    if (!c) throw notFound()
    if (auth.role === 'HOUSEHOLD' && c.household.userId === auth.userId) return { contract: c, side: 'household' as const }
    if (auth.role === 'WORKER' && c.worker.userId === auth.userId) return { contract: c, side: 'worker' as const }
    throw notFound()
  }
}
