import { Column, Entity, Index, JoinColumn, ManyToOne } from 'typeorm';
import { EntityBase } from '../database/entity-base.js';
import { User } from './user.entity.js';

/**
 * A signed-in device. The app holds an opaque random token; only its SHA-256 is stored here,
 * so a database leak gives no usable tokens. Deleting the row signs that device out.
 */
@Entity('sessions')
export class Session extends EntityBase {
  @Index()
  @Column({ type: 'varchar', length: 36 })
  userId: string;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'userId' })
  user?: User;

  /** Hex SHA-256 of the bearer token. */
  @Column({ type: 'varchar', length: 64, unique: true })
  tokenHash: string;

  @Column({ type: 'datetime', precision: 6 })
  expiresAt: Date;

  @Column({ type: 'datetime', precision: 6 })
  lastUsedAt: Date;
}
