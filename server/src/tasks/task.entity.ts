import { Column, Entity, Index } from 'typeorm';
import { EntityBase } from '../database/entity-base.js';
import { TASK_NAME_MAX } from './tasks.schemas.js';

@Entity('tasks')
export class Task extends EntityBase {
  @Column({ type: 'varchar', length: TASK_NAME_MAX })
  name: string;

  @Column({ type: 'boolean', default: false })
  checked: boolean;

  /** Order on the list chosen by the user (ascending). */
  @Index()
  @Column({ type: 'int', default: 0 })
  position: number;
}
