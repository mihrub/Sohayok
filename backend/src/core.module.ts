import { type DynamicModule, Global, Module } from '@nestjs/common'
import { CONFIG, type AppConfig } from './config/env.js'
import { AuditService } from './common/audit.service.js'
import { Clock } from './common/clock.js'
import { CryptoService } from './common/crypto.service.js'
import { PrismaService } from './common/prisma.service.js'
import { RateLimiter } from './common/rate-limit.js'
import { OtpService } from './auth/otp.service.js'
import { SessionService } from './auth/session.service.js'
import { ConsoleSmsProvider, SMS_PROVIDER } from './auth/sms.provider.js'

const SHARED = [PrismaService, CryptoService, Clock, AuditService, RateLimiter, SessionService, OtpService]

@Global()
@Module({})
export class CoreModule {
  static forRoot(config: AppConfig): DynamicModule {
    return {
      module: CoreModule,
      providers: [{ provide: CONFIG, useValue: config }, { provide: SMS_PROVIDER, useClass: ConsoleSmsProvider }, ...SHARED],
      exports: [CONFIG, SMS_PROVIDER, ...SHARED],
    }
  }
}
