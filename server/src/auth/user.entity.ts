import { Column, Entity } from 'typeorm';
import { EntityBase } from '../database/entity-base.js';
import { EMAIL_MAX, NAME_MAX } from './auth.schemas.js';

@Entity('users')
export class User extends EntityBase {
  /** Stored trimmed and lower-case, so the unique index is case-insensitive. */
  @Column({ type: 'varchar', length: EMAIL_MAX, unique: true })
  email: string;

  @Column({ type: 'varchar', length: NAME_MAX })
  name: string;

  /**
   * scrypt hash from PasswordHasher ($scrypt$ln=…$salt$hash). NULL for an account that only
   * signs in with a provider (Google / Microsoft / GitHub, not implemented yet).
   * Never leaves UsersRepository: everything else gets an AccountUser without it.
   */
  @Column({ type: 'varchar', length: 255, nullable: true })
  passwordHash: string | null;
}
