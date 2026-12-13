import { Injectable } from '@nestjs/common'
import type { Prisma, Role } from '../../generated/prisma/client.js'
import { PrismaService, type Tx } from './prisma.service.js'

export type AuditEntry = {
  actorId?: string | null
  actorRole?: Role | null
  action: string
  targetType?: string
  targetId?: string
  meta?: Prisma.InputJsonValue
}

@Injectable()
export class AuditService {
  constructor(private readonly prisma: PrismaService) {}
  async record(entry: AuditEntry, tx?: Tx): Promise<void> {
    await (tx ?? this.prisma).auditLog.create({
      data: {
        actorId: entry.actorId ?? null,
        actorRole: entry.actorRole ?? null,
        action: entry.action,
        targetType: entry.targetType ?? null,
        targetId: entry.targetId ?? null,
        meta: entry.meta,
      },
    })
  }
}
