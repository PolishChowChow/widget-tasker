import { Module } from '@nestjs/common';
import { ThrottlerModule } from '@nestjs/throttler';
import { TypeOrmModule } from '@nestjs/typeorm';
import { normalizeEmail } from './auth.schemas.js';
import { AuthController } from './auth.controller.js';
import { AuthService } from './auth.service.js';
import { SessionTokenAuth } from './session-token.provider.js';
import { Session } from './session.entity.js';
import { SessionsService } from './sessions.service.js';
import { User } from './user.entity.js';
import { UsersRepository } from './users.repository.js';

const WINDOW_MS = 15 * 60 * 1000;

/**
 * Accounts and sessions. AuthenticationModule (app.module.ts) adds the global guard and the
 * PasswordHasher; this module registers the bearer-token provider with it.
 */
@Module({
  imports: [
    TypeOrmModule.forFeature([User, Session]),
    // Only the sign-in / sign-up routes use these limits (@UseGuards(ThrottlerGuard)).
    // Counters are in memory: right for the one API instance this project runs; several
    // instances would need a shared store (Redis) so the limits hold across them.
    ThrottlerModule.forRoot({
      errorMessage: 'Za dużo prób. Spróbuj ponownie za kilka minut.',
      throttlers: [
        // Per client address: one source trying many accounts.
        { name: 'ip', ttl: WINDOW_MS, limit: 30 },
        // Per account, from any address: guessing one account's password from many machines.
        {
          name: 'account',
          ttl: WINDOW_MS,
          limit: 10,
          getTracker: (req) =>
            `account:${normalizeEmail(String(req.body?.email ?? ''))}`,
        },
      ],
    }),
  ],
  controllers: [AuthController],
  providers: [UsersRepository, SessionsService, SessionTokenAuth, AuthService],
})
export class AuthModule {}
