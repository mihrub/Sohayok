import { Injectable } from '@nestjs/common'
import type { Shift } from '../../generated/prisma/client.js'
import { classify, type DistressResult } from '../ai/distress.js'
import { Clock } from '../common/clock.js'
import { CryptoService } from '../common/crypto.service.js'
import { conflict, notFound } from '../common/errors.js'
import { L, type Localized } from '../common/localized.js'
import { maskPhone } from '../common/phone.js'
import { PrismaService } from '../common/prisma.service.js'
import { dateOnly, dhakaDate, dhakaTime } from '../common/time.js'
import { canConfirm, caseKindFor, ShiftsService, shiftView } from './shifts.service.js'
import { SosService } from './sos.service.js'
import { SupportService, type CaseView } from './support.service.js'

export type IvrScenario = 'confirm' | 'problem' | 'checkin' | 'sos'
export type IvrEvent = {
  workerId: string
  phone: string
  scenario: IvrScenario
  keys: string[]
  transcript?: string
  paid?: boolean
  safe?: boolean
  source: 'simulator' | 'ivr'
  providerCallId?: string
}

/**
 * The button-phone hotline (Guide Step 7): a missed call checks in or out, key 1 confirms
 * the day, key 2 or speech reports a problem to a person, key 9 is an SOS. The simulator
 * and the telephony webhook both end here, so the demo runs the production path.
 */
@Injectable()
export class IvrService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly shifts: ShiftsService,
    private readonly sos: SosService,
    private readonly support: SupportService,
    private readonly crypto: CryptoService,
    private readonly clock: Clock,
  ) {}

  private async todaysShift(workerId: string): Promise<Shift | null> {
    const today = dhakaDate(this.clock.now())
    const rows = await this.prisma.shift.findMany({ where: { workerId, date: dateOnly(today), contract: { status: 'active' } }, orderBy: { start: 'asc' } })
    // The shift in progress first, then the next one not started.
    return rows.find((s) => s.checkInAt && !s.checkOutAt) ?? rows.find((s) => !s.checkInAt) ?? rows.find((s) => !s.confirmationAt) ?? null
  }

  /**
   * Providers retry webhooks, sometimes in parallel. The call id is claimed first (a unique
   * row), so a retry can never repeat a check-in, or turn it into a check-out.
   */
  async handle(e: IvrEvent) {
    let claimId: string | null = null
    if (e.providerCallId) {
      const seen = await this.prisma.hotlineCall.findUnique({ where: { providerCallId: e.providerCallId }, select: { outcome: true } })
      if (seen) return { duplicate: true as const, outcome: seen.outcome }
      try {
        const claim = await this.prisma.hotlineCall.create({
          data: { workerId: e.workerId, callerPhoneMasked: maskPhone(e.phone), source: e.source, scenario: e.scenario, keys: [], key: 'pending', topics: [], handoff: false, outcome: L('চলছে', 'In progress') as never, providerCallId: e.providerCallId, createdAt: this.clock.now() },
          select: { id: true },
        })
        claimId = claim.id
      } catch (err) {
        if ((err as { code?: string }).code !== 'P2002') throw err
        const again = await this.prisma.hotlineCall.findUnique({ where: { providerCallId: e.providerCallId }, select: { outcome: true } })
        return { duplicate: true as const, outcome: again?.outcome ?? null }
      }
    }
    try {
      return await this.process(e, claimId)
    } catch (err) {
      // Nothing happened, so let the provider's next retry try again.
      if (claimId) await this.prisma.hotlineCall.delete({ where: { id: claimId } }).catch(() => undefined)
      throw err
    }
  }

  private async process(e: IvrEvent, claimId: string | null) {
    const now = this.clock.now()
    let outcome: Localized
    let key: string
    let handoff = false
    let tone: DistressResult | null = null
    let opened: CaseView | null = null
    let sosId: string | null = null
    let shift: Shift | null = null
    let result: 'checkin' | 'checkout' | 'confirmed' | 'flagged' | 'sos'

    if (e.scenario === 'sos' || e.keys.includes('9')) {
      key = '9'
      shift = await this.todaysShift(e.workerId)
      const r = await this.sos.raise({ workerId: e.workerId, source: 'ivr', shiftId: shift?.id ?? null, location: null, actorUserId: null })
      sosId = r.id
      opened = r.case
      handoff = true
      if (e.transcript) tone = classify(e.transcript)
      outcome = L('এসওএস: সাপোর্ট ও জরুরি যোগাযোগকে জানানো হয়েছে', 'SOS: support and emergency contact alerted')
      result = 'sos'
    } else if (e.scenario === 'checkin') {
      key = 'missed'
      shift = await this.todaysShift(e.workerId)
      if (!shift) throw notFound('no_shift', 'No shift today.')
      if (!shift.checkInAt) {
        shift = await this.shifts.checkIn(shift, { method: 'missed-call' }, 'ivr')
        outcome = L('মিসড কলে চেক-ইন', 'Checked in by missed call')
        result = 'checkin'
      } else if (!shift.checkOutAt) {
        shift = (await this.shifts.checkOut(shift, { method: 'missed-call' }, 'ivr')).shift
        outcome = L('মিসড কলে চেক-আউট', 'Checked out by missed call')
        result = 'checkout'
      } else throw conflict('already_checked_out', 'Already checked out today.')
    } else if ((e.scenario === 'problem' || e.keys[0] === '2') && !((shift = await this.todaysShift(e.workerId)) && canConfirm(shift, now))) {
      // A problem report is never lost: with no day to mark yellow (none today, not over
      // yet, or already confirmed), it becomes a case on its own.
      key = e.transcript ? 'voice' : '2'
      tone = e.transcript ? classify(e.transcript) : null
      const contract = shift ? { id: shift.contractId } : await this.prisma.contract.findFirst({ where: { workerId: e.workerId, status: 'active' }, orderBy: { activatedAt: 'desc' }, select: { id: true } })
      opened = await this.support.open({
        type: caseKindFor({ safe: e.safe, paid: e.paid, topics: tone?.topics ?? [] }) as never,
        description: e.transcript ?? null,
        openedById: null,
        workerId: e.workerId,
        contractId: contract?.id ?? null,
        source: 'ivr',
        ivrScenario: 'problem',
      })
      handoff = true
      result = 'flagged'
      outcome = L(`কেস ${opened.id} খোলা, ${opened.owner.bn}-কে দেওয়া হয়েছে।`, `Case ${opened.id} opened and assigned to ${opened.owner.en}.`)
    } else {
      shift = await this.todaysShift(e.workerId)
      if (!shift) throw notFound('no_shift', 'No shift today.')
      if (shift.checkInAt && !shift.checkOutAt) shift = (await this.shifts.checkOut(shift, { method: 'missed-call' }, 'ivr')).shift
      const problem = e.scenario === 'problem' || e.keys[0] === '2'
      key = problem ? (e.transcript ? 'voice' : '2') : '1'
      const r = await this.shifts.confirm(shift, { result: problem ? 'yellow' : 'green', paid: e.paid, safe: e.safe, note: e.transcript, channel: 'hotline' }, null)
      shift = await this.prisma.shift.findUniqueOrThrow({ where: { id: shift.id } })
      tone = r.analysis
      opened = r.case
      handoff = !!opened
      result = r.shift.confirmation?.result === 'green' ? 'confirmed' : 'flagged'
      outcome = result === 'confirmed'
        ? L(`কাজ নিশ্চিত: সবুজ, পরিবারের ড্যাশবোর্ডে যাচাই (${dhakaTime(now)})`, `Work confirmed: green, shown on the household dashboard (${dhakaTime(now)})`)
        : L(`কেস ${opened?.id ?? ''} খোলা, ${opened?.owner.bn ?? 'সাপোর্ট'}-কে দেওয়া হয়েছে। শিফট হলুদ।`, `Case ${opened?.id ?? ''} opened and assigned to ${opened?.owner.en ?? 'support'}. Shift marked yellow.`)
    }

    const record = {
        workerId: e.workerId,
        callerPhoneMasked: maskPhone(e.phone),
        source: e.source,
        scenario: e.scenario,
        keys: e.keys.slice(0, 10),
        key,
        transcript: e.transcript ? this.crypto.encrypt(e.transcript.slice(0, 1000), 'hotline.transcript') : null,
        sentiment: tone ? tone.sentiment : null,
        distress: tone?.distress ?? null,
        topics: tone?.topics ?? [],
        handoff,
        welfarePaid: e.paid ?? null,
        welfareSafe: e.safe ?? null,
        outcome: outcome as never,
        shiftId: shift?.id ?? null,
        caseId: opened?.id ?? null,
        createdAt: now,
    }
    if (claimId) await this.prisma.hotlineCall.update({ where: { id: claimId }, data: record })
    else await this.prisma.hotlineCall.create({ data: record })

    return {
      result,
      outcome,
      at: dhakaTime(now),
      shift: shift ? shiftView(shift) : null,
      case: opened,
      sos: sosId,
      handoff,
      analysis: tone ? { label: tone.label, distress: tone.distress, topics: tone.topicLabels, evidence: tone.evidence } : null,
    }
  }
}
