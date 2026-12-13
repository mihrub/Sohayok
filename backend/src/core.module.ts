import { type DynamicModule, Global, Module } from '@nestjs/common'
import { CONFIG, type AppConfig } from './config/env.js'
import { AuditService } from './common/audit.service.js'
import { Clock } from './common/clock.js'
import { CryptoService } from './common/crypto.service.js'
import { PrismaService } from './common/prisma.service.js'
import { RateLimiter } from './common/rate-limit.js'
import { OtpService } from './auth/otp.service.js'
import { SessionService } from './auth/session.service.js'
import { ConsoleSmsProvider, SMS_PROVIDER, type SmsProvider } from './auth/sms.provider.js'

/** Seams for tests and for a real SMS gateway. */
export type CoreOptions = { sms?: SmsProvider }

const SHARED = [PrismaService, CryptoService, Clock, AuditService, RateLimiter, SessionService, OtpService]

@Global()
@Module({})
export class CoreModule {
  static forRoot(config: AppConfig, opts: CoreOptions = {}): DynamicModule {
    return {
      module: CoreModule,
      providers: [{ provide: CONFIG, useValue: config }, opts.sms ? { provide: SMS_PROVIDER, useValue: opts.sms } : { provide: SMS_PROVIDER, useClass: ConsoleSmsProvider }, ...SHARED],
      exports: [CONFIG, SMS_PROVIDER, ...SHARED],
    }
  }
}
