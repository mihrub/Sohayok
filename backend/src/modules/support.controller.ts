import { Body, Controller, Get, HttpCode, Post } from '@nestjs/common'
import { z } from 'zod'
import { detectIntent } from '../ai/chatbot.js'
import { CurrentAuth, SignedIn } from '../auth/access.js'
import { Clock } from '../common/clock.js'
import type { AuthContext } from '../common/http.js'
import { PrismaService } from '../common/prisma.service.js'
import { RateLimit } from '../common/rate-limit.js'
import { dateOnly, dhakaDate, isoDate } from '../common/time.js'
import { ZodPipe } from '../common/zod.pipe.js'
import { OWNERS } from '../domain/roster.js'
import { Parties } from './parties.js'
import { shiftView } from './shifts.service.js'
import { caseView, SupportService } from './support.service.js'

const NewCase = z.object({ type: z.enum(['unpaid', 'abuse', 'unsafe', 'other']), details: z.string().trim().max(1000).default(''), anonymous: z.boolean().default(false) }).strict()
const Chat = z.object({ text: z.string().trim().min(1).max(500) }).strict()

@Controller('support')
@SignedIn()
export class SupportController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly parties: Parties,
    private readonly support: SupportService,
    private readonly clock: Clock,
  ) {}

  /** What the assistant can answer from the caller's own records. */
  @Get('facts')
  async facts(@CurrentAuth() auth: AuthContext) {
    const w = await this.parties.workerOrNull(auth)
    const today = dhakaDate(this.clock.now())
    if (!w) return { agent: OWNERS.support, booking: null, wage: null, verify: null }
    const [todayShift, next, payout, vc] = await Promise.all([
      this.prisma.shift.findFirst({ where: { workerId: w.id, date: dateOnly(today) }, orderBy: { start: 'asc' } }),
      this.prisma.shift.findFirst({ where: { workerId: w.id, date: { gt: dateOnly(today) } }, orderBy: [{ date: 'asc' }, { start: 'asc' }] }),
      this.prisma.payout.findFirst({ where: { workerId: w.id, status: 'paid' }, orderBy: { paidAt: 'desc' } }),
      this.prisma.verificationCase.findFirst({ where: { workerId: w.id }, orderBy: { submittedAt: 'desc' }, select: { status: true, faceMatch: true } }),
    ])
    return {
      agent: OWNERS.support,
      booking: { today: todayShift ? shiftView(todayShift) : null, next: next ? shiftView(next) : null },
      wage: payout ? { amount: payout.amount, date: isoDate(payout.paidAt ?? payout.createdAt) } : null,
      verify: vc ? { status: vc.status, faceMatch: vc.faceMatch } : null,
    }
  }

  /** Free text to the assistant. Danger words skip the bot and open a safety case at once. */
  @Post('chat')
  @HttpCode(200)
  @RateLimit({ name: 'chat', limit: 30, windowSec: 300, by: 'user' })
  async chat(@CurrentAuth() auth: AuthContext, @Body(new ZodPipe(Chat)) body: z.infer<typeof Chat>) {
    const { intent, tone } = detectIntent(body.text)
    let opened = null
    if (intent === 'safety') {
      const w = await this.parties.workerOrNull(auth)
      opened = await this.support.open({ type: 'safety', description: body.text, openedById: auth.userId, workerId: w?.id ?? null, source: 'chat' })
    }
    return { intent, handoff: intent === 'safety' || intent === 'human' || tone.handoff, distress: tone.distress, topics: tone.topicLabels, label: tone.label, case: opened }
  }

  @Get('cases')
  async cases(@CurrentAuth() auth: AuthContext) {
    const w = await this.parties.workerOrNull(auth)
    const rows = await this.prisma.supportCase.findMany({
      where: { OR: [{ openedById: auth.userId }, ...(w ? [{ workerId: w.id }] : [])] },
      orderBy: { createdAt: 'desc' },
      take: 50,
    })
    return rows.map(caseView)
  }

  @Post('cases')
  @RateLimit({ name: 'case-new', limit: 10, windowSec: 3600, by: 'user' })
  async open(@CurrentAuth() auth: AuthContext, @Body(new ZodPipe(NewCase)) body: z.infer<typeof NewCase>) {
    const w = await this.parties.workerOrNull(auth)
    const h = auth.role === 'HOUSEHOLD' ? await this.prisma.household.findUnique({ where: { userId: auth.userId } }) : null
    const contract = w
      ? await this.prisma.contract.findFirst({ where: { workerId: w.id, status: 'active' }, orderBy: { activatedAt: 'desc' }, select: { id: true } })
      : h
        ? await this.prisma.contract.findFirst({ where: { householdId: h.id, status: 'active' }, orderBy: { activatedAt: 'desc' }, select: { id: true } })
        : null
    return this.support.open({ type: body.type, description: body.details || null, openedById: auth.userId, workerId: w?.id ?? null, householdId: h?.id ?? null, contractId: contract?.id ?? null, source: 'app', anonymous: body.anonymous })
  }
}
