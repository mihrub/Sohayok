import { type DynamicModule, Global, Module } from '@nestjs/common'
import { CONFIG, type AppConfig } from './config/env.js'
import { AuditService } from './common/audit.service.js'
import { Clock } from './common/clock.js'
import { CryptoService } from './common/crypto.service.js'
import { PrismaService } from './common/prisma.service.js'
import { RateLimiter } from './common/rate-limit.js'
import { OtpService } from './auth/otp.service.js'
import { SessionService } from './auth/session.service.js'
import { AwajSmsProvider, ConsoleSmsProvider, SMS_PROVIDER, type SmsProvider } from './auth/sms.provider.js'
import { AwajClient } from './telephony/awaj.client.js'
import { CALL_PROVIDER, callProvider, type CallProvider } from './telephony/call.provider.js'

/** Seams for tests: stand-ins for the SMS and call providers the configuration names. */
export type CoreOptions = { sms?: SmsProvider; calls?: CallProvider }

const SHARED = [PrismaService, CryptoService, Clock, AuditService, RateLimiter, SessionService, OtpService]

@Global()
@Module({})
export class CoreModule {
  static forRoot(config: AppConfig, opts: CoreOptions = {}): DynamicModule {
    return {
      module: CoreModule,
      providers: [
        { provide: CONFIG, useValue: config },
        { provide: SMS_PROVIDER, useFactory: () => opts.sms ?? (config.SMS_PROVIDER === 'awaj' ? new AwajSmsProvider(new AwajClient(config), config) : new ConsoleSmsProvider()) },
        { provide: CALL_PROVIDER, useFactory: (clock: Clock) => opts.calls ?? callProvider(config, clock), inject: [Clock] },
        ...SHARED,
      ],
      exports: [CONFIG, SMS_PROVIDER, CALL_PROVIDER, ...SHARED],
    }
  }
}
