import {
  CreateDateColumn,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';

/**
 * Columns shared by every table: a GUID primary key and audit timestamps (UTC).
 * New entities extend this class and add only their own columns.
 *
 * Precision 6 because TypeORM's generated defaults are CURRENT_TIMESTAMP(6) on MySQL;
 * any other precision makes the migration fail ("Invalid default value").
 */
export abstract class EntityBase {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @CreateDateColumn({ type: 'datetime', precision: 6 })
  createdAt: Date;

  @UpdateDateColumn({ type: 'datetime', precision: 6 })
  updatedAt: Date;
}

/**
 * Use with `repository.update()`: TypeORM's own UPDATE sets `updatedAt = CURRENT_TIMESTAMP`
 * without fractional seconds, which would make updatedAt earlier than createdAt.
 */
export function touched<T extends object>(changes: T): T & { updatedAt: Date } {
  return { ...changes, updatedAt: new Date() };
}
