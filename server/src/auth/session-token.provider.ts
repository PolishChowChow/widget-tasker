import { type ExecutionContext, Injectable } from '@nestjs/common';
import {
  AuthenticationError,
  AuthenticationProvider,
  AuthenticationRegistry,
} from '@nestjs/authentication';
import type { AccountSession, AccountUser } from './account-user.js';
import { SessionsService } from './sessions.service.js';
import { UsersRepository } from './users.repository.js';

/**
 * `Authorization: Bearer wts_…` → the session's user, loaded on every request, so a deleted
 * account or a revoked session stops working at once.
 */
@Injectable()
export class SessionTokenAuth extends AuthenticationProvider<
  AccountUser,
  AccountSession
> {
  constructor(
    private readonly sessions: SessionsService,
    private readonly users: UsersRepository,
    registry: AuthenticationRegistry,
  ) {
    super();
    registry.registerProvider(this);
  }

  async authenticate(context: ExecutionContext) {
    const header = this.header(context, 'authorization');
    if (!header?.startsWith('Bearer ')) return null; // no credentials: the guard answers 401 where needed
    const session = await this.sessions.find(
      header.slice('Bearer '.length).trim(),
    );
    const user = session && (await this.users.findById(session.userId));
    if (!session || !user)
      throw new AuthenticationError(
        'Sesja wygasła lub jest nieprawidłowa. Zaloguj się ponownie.',
      );
    return { user, session: { id: session.id } };
  }

  challenge() {
    return 'Bearer';
  }
}
