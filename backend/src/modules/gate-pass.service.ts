import { Inject, Injectable } from '@nestjs/common'
import qrcode from 'qrcode-generator'
import { CONFIG, type AppConfig } from '../config/env.js'
import { Clock } from '../common/clock.js'
import { CryptoService } from '../common/crypto.service.js'
import { L } from '../common/localized.js'
import { PrismaService } from '../common/prisma.service.js'
import { isoDate } from '../common/time.js'
import { plateLabel } from './workers.service.js'

const TTL_MS = 24 * 3_600_000

/** A QR grid as rows of '1' (dark) and '0' (light), for the app to draw. */
export function qrRows(text: string): string[] {
  const qr = qrcode(0, 'M')
  qr.addData(text, 'Byte')
  qr.make()
  const n = qr.getModuleCount()
  return Array.from({ length: n }, (_, r) => Array.from({ length: n }, (_, c) => (qr.isDark(r, c) ? '1' : '0')).join(''))
}

/**
 * The worker's QR gate pass (Guide Step 4): a signed, expiring token. Scanning it
 * shows a guard the photo-free basics: name, badge, plate number, verified date.
 */
@Injectable()
export class GatePassService {
  constructor(
    private readonly crypto: CryptoService,
    private readonly prisma: PrismaService,
    private readonly clock: Clock,
    @Inject(CONFIG) private readonly config: AppConfig,
  ) {}

  issue(workerId: string) {
    const exp = this.clock.now().getTime() + TTL_MS
    const token = this.crypto.sign('gate-pass', { w: workerId, e: Math.floor(exp / 1000) })
    const url = `${this.config.FRONTEND_ORIGIN[0]}/pass?t=${token}`
    return { token, url, expiresAt: new Date(exp).toISOString(), qr: qrRows(url) }
  }

  async verify(token: string) {
    const p = this.crypto.verify<{ w?: unknown; e?: unknown }>('gate-pass', token)
    const invalid = { valid: false as const, reason: L('এই পাসটি বৈধ নয় বা মেয়াদ শেষ', 'This pass is not valid or has expired') }
    if (!p || typeof p.w !== 'string' || typeof p.e !== 'number' || p.e * 1000 < this.clock.now().getTime()) return invalid
    const w = await this.prisma.worker.findUnique({ where: { id: p.w }, select: { nameBn: true, nameEn: true, initials: true, badge: true, plateNo: true, services: true, status: true, verifiedAt: true } })
    if (!w || w.status !== 'ACTIVE' || !w.badge) return invalid
    return {
      valid: true as const,
      worker: { name: L(w.nameBn, w.nameEn), initials: w.initials, badge: w.badge, plateId: plateLabel(w.plateNo), services: w.services, verifiedOn: w.verifiedAt ? isoDate(w.verifiedAt) : null },
      expiresAt: new Date(p.e * 1000).toISOString(),
    }
  }
}
