import { Injectable, Logger } from '@nestjs/common'
import { Inject } from '@nestjs/common'
import { AuditService } from '../common/audit.service.js'
import { Clock } from '../common/clock.js'
import { nextNumber } from '../common/counters.js'
import { CryptoService } from '../common/crypto.service.js'
import { PrismaService } from '../common/prisma.service.js'
import { SMS_PROVIDER, type SmsProvider } from '../auth/sms.provider.js'
import { SupportService } from './support.service.js'

@Injectable()
export class SosService {
  private readonly log = new Logger('SOS')
  constructor(
    private readonly prisma: PrismaService,
    private readonly support: SupportService,
    private readonly crypto: CryptoService,
    private readonly audit: AuditService,
    private readonly clock: Clock,
    @Inject(SMS_PROVIDER) private readonly sms: SmsProvider,
  ) {}

  async raise(i: { workerId: string; source: 'app' | 'ivr'; shiftId: string | null; location: { lat: number; lng: number } | null; actorUserId: string | null }) {
    const now = this.clock.now()
    const w = await this.prisma.worker.findUniqueOrThrow({ where: { id: i.workerId }, select: { id: true, nameEn: true, areaId: true, emergencyContactEnc: true } })
    const { alert, opened } = await this.prisma.$transaction(async (tx) => {
      const n = await nextNumber(tx, 'sos', 15)
      const alert = await tx.sosAlert.create({ data: { code: `sos-${n}`, workerId: w.id, source: i.source, shiftId: i.shiftId, areaId: w.areaId, lat: i.location?.lat ?? null, lng: i.location?.lng ?? null, createdAt: now } })
      const opened = await this.support.open({ type: 'safety', description: null, openedById: i.actorUserId, workerId: w.id, source: 'sos', ivrScenario: i.source === 'ivr' ? 'sos' : null }, tx)
      await this.audit.record({ actorId: i.actorUserId, action: 'sos.raised', targetType: 'sos', targetId: alert.id, meta: { source: i.source } }, tx)
      return { alert, opened }
    })
    if (w.emergencyContactEnc) {
      const contact = this.crypto.decryptJson<{ phone?: string }>(w.emergencyContactEnc, 'worker.emergencyContact')
      if (contact.phone) {
        await this.sms.send(contact.phone, `Shohayok SOS: ${w.nameEn} asked for help. Our safety desk is calling her now. / শোহায়ক: জরুরি সাহায্য চাওয়া হয়েছে।`)
        await this.prisma.sosAlert.update({ where: { id: alert.id }, data: { emergencyContactNotifiedAt: this.clock.now() } })
      }
    }
    this.log.warn(`SOS ${alert.code} raised (${i.source})`)
    return { id: alert.code, status: 'open', case: opened, contactNotified: !!w.emergencyContactEnc }
  }
}
