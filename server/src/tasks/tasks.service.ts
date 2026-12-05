import { Injectable, NotFoundException } from '@nestjs/common';
import { touched } from '../database/entity-base.js';
import { InjectDataSource, InjectRepository } from '@nestjs/typeorm';
import { DataSource, In, Repository } from 'typeorm';
import { Task } from './task.entity.js';
import { type TaskResponse, toTaskResponse } from './task.response.js';
import type {
  ClearTasksQuery,
  CreateTask,
  ReorderTasks,
  UpdateTask,
} from './tasks.schemas.js';

@Injectable()
export class TasksService {
  constructor(
    @InjectRepository(Task) private readonly tasks: Repository<Task>,
    @InjectDataSource() private readonly dataSource: DataSource,
  ) {}

  async findAll(): Promise<TaskResponse[]> {
    const rows = await this.tasks.find({
      order: { position: 'ASC', createdAt: 'ASC' },
    });
    return rows.map(toTaskResponse);
  }

  async findOne(id: string): Promise<TaskResponse> {
    const task = await this.tasks.findOneBy({ id });
    if (!task) throw new NotFoundException('Nie znaleziono zadania');
    return toTaskResponse(task);
  }

  /** New tasks go to the end of the list. */
  async create(input: CreateTask): Promise<TaskResponse> {
    const { max } = (await this.tasks
      .createQueryBuilder('task')
      .select('MAX(task.position)', 'max')
      .getRawOne<{ max: number | null }>()) ?? { max: null };

    const task = await this.tasks.save(
      this.tasks.create({ name: input.name, position: (max ?? -1) + 1 }),
    );
    return toTaskResponse(task);
  }

  async update(id: string, changes: UpdateTask): Promise<TaskResponse> {
    // One UPDATE ... WHERE id: never read-then-save(), which would resurrect a deleted row.
    const result = await this.tasks.update({ id }, touched(changes));
    if (!result.affected) throw new NotFoundException('Nie znaleziono zadania');
    return this.findOne(id);
  }

  async remove(id: string): Promise<void> {
    const result = await this.tasks.delete({ id });
    if (!result.affected) throw new NotFoundException('Nie znaleziono zadania');
  }

  /** Removes all tasks, or only the checked / unchecked ones. Returns how many were removed. */
  async clear(query: ClearTasksQuery): Promise<{ removed: number }> {
    const builder = this.tasks.createQueryBuilder().delete().from(Task);
    if (query.checked !== undefined)
      builder.where('checked = :checked', { checked: query.checked });
    const result = await builder.execute();
    return { removed: result.affected ?? 0 };
  }

  /** Sets positions to the order of `ids` (the first id gets position 0). */
  async reorder({ ids }: ReorderTasks): Promise<TaskResponse[]> {
    await this.dataSource.transaction(async (manager) => {
      const repo = manager.getRepository(Task);
      const found = await repo.countBy({ id: In(ids) });
      if (found !== ids.length)
        throw new NotFoundException('Część zadań nie istnieje');

      for (const [position, id] of ids.entries()) {
        await repo.update({ id }, touched({ position }));
      }
    });
    return this.findAll();
  }
}
