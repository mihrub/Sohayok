import { Injectable } from '@nestjs/common'
import type { SupportCase } from '../../generated/prisma/client.js'
import { Clock } from '../common/clock.js'
import { nextNumber } from '../common/counters.js'
import { CryptoService } from '../common/crypto.service.js'
import { L, type Localized } from '../common/localized.js'
import { PrismaService, type Tx } from '../common/prisma.service.js'
import { dhakaDate } from '../common/time.js'
import { CASE_TYPES, OWNERS, type CaseTypeId } from '../domain/roster.js'

export type CaseView = {
  id: string
  type: Localized
  owner: Localized
  status: 'open' | 'in-progress' | 'resolved'
  deadline: string
  ivrScenario?: 'confirm' | 'problem' | 'checkin' | 'sos'
  anonymous: boolean
  legalAidReferred: boolean
  createdAt: string
}

export function caseView(c: SupportCase): CaseView {
  const t = CASE_TYPES[c.type as CaseTypeId]
  return {
    id: c.code,
    type: t?.label ?? L(c.type, c.type),
    owner: L(c.ownerBn, c.ownerEn),
    status: c.status === 'in_progress' ? 'in-progress' : c.status,
    deadline: dhakaDate(c.deadline),
    ...(c.ivrScenario ? { ivrScenario: c.ivrScenario as CaseView['ivrScenario'] } : {}),
    anonymous: c.anonymous,
    legalAidReferred: c.legalAidReferred,
    createdAt: c.createdAt.toISOString(),
  }
}

export type OpenCase = {
  type: CaseTypeId
  description: string | null
  openedById: string | null
  workerId?: string | null
  householdId?: string | null
  contractId?: string | null
  source: 'app' | 'ivr' | 'chat' | 'sos' | 'review'
  ivrScenario?: string | null
  anonymous?: boolean
}

/** Grievances (Guide Step 10): every case gets an owner and a deadline the moment it opens. */
@Injectable()
export class SupportService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly crypto: CryptoService,
    private readonly clock: Clock,
  ) {}

  async open(input: OpenCase, db?: Tx): Promise<CaseView> {
    const run = async (tx: Tx) => {
      const t = CASE_TYPES[input.type] ?? CASE_TYPES.other
      const owner = OWNERS[t.owner]
      const now = this.clock.now()
      const n = await nextNumber(tx, 'case', 1043)
      const row = await tx.supportCase.create({
        data: {
          code: `C-${n}`,
          openedById: input.openedById,
          workerId: input.workerId ?? null,
          householdId: input.householdId ?? null,
          contractId: input.contractId ?? null,
          type: input.type,
          descriptionEnc: input.description ? this.crypto.encrypt(input.description.slice(0, 2000), 'case.description') : null,
          ownerBn: owner.bn,
          ownerEn: owner.en,
          priority: t.priority,
          deadline: new Date(now.getTime() + t.hours * 3_600_000),
          source: input.source,
          ivrScenario: input.ivrScenario ?? null,
          anonymous: input.anonymous ?? false,
          legalAidReferred: input.type === 'abuse' || input.type === 'unsafe' || input.type === 'safety',
          createdAt: now,
        },
      })
      return caseView(row)
    }
    return db ? run(db) : this.prisma.$transaction(run)
  }
}
