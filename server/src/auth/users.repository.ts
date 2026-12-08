import { ConflictException, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { QueryFailedError, Repository } from 'typeorm';
import { touched } from '../database/entity-base.js';
import type { AccountUser } from './account-user.js';
import { User } from './user.entity.js';

const toAccountUser = (user: User): AccountUser => ({
  id: user.id,
  email: user.email,
  name: user.name,
  hasPassword: user.passwordHash != null,
});

// MySQL and SQLite (e2e tests) name a unique-index violation differently.
const isUniqueViolation = (error: unknown) =>
  error instanceof QueryFailedError &&
  ['ER_DUP_ENTRY', 'SQLITE_CONSTRAINT_UNIQUE'].includes(
    (error.driverError as { code?: string }).code ?? '',
  );

/** The only place that reads or writes password hashes. */
@Injectable()
export class UsersRepository {
  constructor(
    @InjectRepository(User) private readonly users: Repository<User>,
  ) {}

  async findById(id: string): Promise<AccountUser | null> {
    const user = await this.users.findOneBy({ id });
    return user && toAccountUser(user);
  }

  /** `email` already normalized (auth.schemas.ts). */
  async findCredentials(
    email: string,
  ): Promise<{ user: AccountUser; passwordHash: string | null } | null> {
    const user = await this.users.findOneBy({ email });
    return (
      user && { user: toAccountUser(user), passwordHash: user.passwordHash }
    );
  }

  /** 409 when the email has an account: inserting and catching the unique index has no race. */
  async create(data: {
    email: string;
    name: string;
    passwordHash: string;
  }): Promise<AccountUser> {
    try {
      return toAccountUser(await this.users.save(this.users.create(data)));
    } catch (error) {
      if (isUniqueViolation(error))
        throw new ConflictException('Konto z tym adresem e-mail już istnieje');
      throw error;
    }
  }

  async updatePasswordHash(id: string, passwordHash: string): Promise<void> {
    await this.users.update({ id }, touched({ passwordHash }));
  }
}
