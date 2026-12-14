import { type DynamicModule, Module } from '@nestjs/common'
import { APP_FILTER, APP_GUARD } from '@nestjs/core'
import type { AppConfig } from './config/env.js'
import { CoreModule, type CoreOptions } from './core.module.js'
import { AccessGuard } from './auth/access.js'
import { AuthController } from './auth/auth.controller.js'
import { SessionGuard } from './auth/session.guard.js'
import { CsrfGuard } from './common/csrf.guard.js'
import { AllExceptionsFilter } from './common/exception.filter.js'
import { RateLimitGuard } from './common/rate-limit.js'
import { CONTROLLERS, PROVIDERS } from './modules/index.js'

@Module({})
export class AppModule {
  static forRoot(config: AppConfig, opts: CoreOptions = {}): DynamicModule {
    return {
      module: AppModule,
      imports: [CoreModule.forRoot(config, opts)],
      controllers: [AuthController, ...CONTROLLERS],
      providers: [
        ...PROVIDERS,
        // Order matters: who you are, whether you may, whether the request is genuine, then how often.
        { provide: APP_GUARD, useClass: SessionGuard },
        { provide: APP_GUARD, useClass: AccessGuard },
        { provide: APP_GUARD, useClass: CsrfGuard },
        { provide: APP_GUARD, useClass: RateLimitGuard },
        { provide: APP_FILTER, useClass: AllExceptionsFilter },
      ],
    }
  }
}
