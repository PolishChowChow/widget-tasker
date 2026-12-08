import { Module } from '@nestjs/common';
import { AuthenticationModule } from '@nestjs/authentication';
import { AuthModule } from './auth/auth.module.js';
import { ConfigModule } from '@nestjs/config';
import { validateEnv } from './config/env.schema.js';
import { DatabaseModule } from './database/database.module.js';
import { HealthModule } from './health/health.module.js';
import { ObserveModule, observeEnabled } from './observe.js';
import { TasksModule } from './tasks/tasks.module.js';

@Module({
  imports: [
    ObserveModule.forRoot({
      enabled: observeEnabled,
      appKey: process.env.OBSERVE_APP_KEY ?? '',
      appSecret: process.env.OBSERVE_APP_SECRET ?? '',
      serviceId: 'widget-tasker-api',
      http: { ignore: ['/api/health', '/api/ready'] },
    }),
    ConfigModule.forRoot({
      isGlobal: true,
      cache: true,
      validate: validateEnv,
    }),
    // A global guard: every route needs a signed-in user unless marked @Public().
    // Providers of credentials register themselves (auth/session-token.provider.ts).
    AuthenticationModule.forRoot({}),
    DatabaseModule,
    HealthModule,
    // Feature modules: one per resource. Add new ones here.
    AuthModule,
    TasksModule,
  ],
})
export class AppModule {}
