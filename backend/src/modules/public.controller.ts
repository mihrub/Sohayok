import { Body, Controller, Get, HttpCode, Param, Post } from '@nestjs/common'
import { z } from 'zod'
import { Public } from '../auth/access.js'
import { Clock } from '../common/clock.js'
import { CryptoService } from '../common/crypto.service.js'
import { isValidPhone, maskPhone, normalizePhone } from '../common/phone.js'
import { PrismaService } from '../common/prisma.service.js'
import { RateLimit } from '../common/rate-limit.js'
import { ZodPipe } from '../common/zod.pipe.js'
import { AREA_IDS, AREA_NAMES, FLATS, LANGUAGE_NAMES, PLANS, SERVICES, TASK_IDS, TASK_LABELS } from '../domain/catalog.js'
import { fairWage } from '../domain/fair-wage.js'
import { LESSONS } from '../domain/lessons.js'
import { TIERS } from '../domain/reputation.js'
import { GatePassService } from './gate-pass.service.js'
import { ImpactService } from './impact.service.js'

export const FairWageInput = z
  .object({
    area: z.enum(AREA_IDS),
    flat: z.enum(FLATS),
    tasks: z.array(z.enum(TASK_IDS)).max(TASK_IDS.length),
    hoursPerDay: z.number().int().min(1).max(12),
  })
  .strict()

const Callback = z.object({ phone: z.string().max(20), preferredTime: z.enum(['morning', 'afternoon', 'evening']) }).strict()
const GatePassToken = z.string().min(10).max(1024).regex(/^[A-Za-z0-9_.-]+$/)

@Controller()
export class PublicController {
  constructor(
    private readonly impact: ImpactService,
    private readonly prisma: PrismaService,
    private readonly crypto: CryptoService,
    private readonly gatePass: GatePassService,
    private readonly clock: Clock,
  ) {}

  @Public()
  @Get('health')
  async health() {
    await this.prisma.$queryRaw`SELECT 1`
    return { ok: true }
  }

  @Public()
  @Get('catalog')
  catalog() {
    return {
      services: SERVICES,
      areas: AREA_IDS.map((id) => ({ id, name: AREA_NAMES[id] })),
      tasks: TASK_IDS.map((id) => ({ id, name: TASK_LABELS[id] })),
      languages: Object.entries(LANGUAGE_NAMES).map(([id, name]) => ({ id, name })),
      plans: PLANS,
      tiers: TIERS,
      lessons: LESSONS.map(({ id, title, minutes }) => ({ id, title, minutes })),
    }
  }

  @Public()
  @Post('fair-wage')
  @HttpCode(200)
  fairWage(@Body(new ZodPipe(FairWageInput)) body: z.infer<typeof FairWageInput>) {
    return fairWage(body)
  }

  @Public()
  @Get('impact')
  @RateLimit({ name: 'impact', limit: 60, windowSec: 60 })
  impactDashboard() {
    return this.impact.compute()
  }

  /** "Call me back": the phone is kept encrypted, and the answer is the same whatever is sent. */
  @Public()
  @Post('callbacks')
  @HttpCode(202)
  @RateLimit({ name: 'callback', limit: 5, windowSec: 3600 })
  async callback(@Body(new ZodPipe(Callback)) body: z.infer<typeof Callback>) {
    const phone = normalizePhone(body.phone)
    if (isValidPhone(phone)) {
      await this.prisma.callbackRequest.create({ data: { phoneEnc: this.crypto.encrypt(phone, 'callback.phone'), phoneMasked: maskPhone(phone), preferredTime: body.preferredTime, createdAt: this.clock.now() } })
    }
    return { received: true }
  }

  /** A guard or neighbour scans the worker's QR gate pass. Shows only what a gate needs. */
  @Public()
  @Get('gate-pass/:token')
  @RateLimit({ name: 'gate-pass', limit: 30, windowSec: 60 })
  verifyGatePass(@Param('token', new ZodPipe(GatePassToken)) token: string) {
    return this.gatePass.verify(token)
  }
}
