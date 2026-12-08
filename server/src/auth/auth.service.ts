import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PasswordHasher } from '@nestjs/authentication';
import type { AccountUser } from './account-user.js';
import type { SignIn, SignUp } from './auth.schemas.js';
import { SessionsService } from './sessions.service.js';
import { UsersRepository } from './users.repository.js';

export interface SignedIn {
  token: string;
  user: AccountUser;
}

@Injectable()
export class AuthService {
  constructor(
    private readonly users: UsersRepository,
    private readonly sessions: SessionsService,
    private readonly passwordHasher: PasswordHasher,
  ) {}

  async signUp({ name, email, password }: SignUp): Promise<SignedIn> {
    const user = await this.users.create({
      email,
      name,
      passwordHash: await this.passwordHasher.hash(password),
    });
    return { token: await this.sessions.create(user.id), user };
  }

  async signIn({ email, password }: SignIn): Promise<SignedIn> {
    const found = await this.users.findCredentials(email);
    // Always checks a hash (a dummy one when there is no such account), and only then decides:
    // an unknown email takes as long, and gets the same answer, as a wrong password.
    const valid = await this.passwordHasher.verify(
      password,
      found?.passwordHash,
    );
    if (!valid || !found)
      throw new UnauthorizedException('Nieprawidłowy e-mail lub hasło');
    if (this.passwordHasher.needsRehash(found.passwordHash!)) {
      await this.users.updatePasswordHash(
        found.user.id,
        await this.passwordHasher.hash(password),
      );
    }
    return {
      token: await this.sessions.create(found.user.id),
      user: found.user,
    };
  }

  signOut(sessionId: string): Promise<void> {
    return this.sessions.revoke(sessionId);
  }
}
