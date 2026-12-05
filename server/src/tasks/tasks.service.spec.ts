import { NotFoundException } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { touched } from '../database/entity-base.js';
import { Task } from './task.entity.js';
import { TasksService } from './tasks.service.js';

// The service's rules live in its queries, so it runs against a real (in-memory SQLite) database.
let dataSource: DataSource;
let service: TasksService;

beforeEach(async () => {
  dataSource = new DataSource({
    type: 'better-sqlite3',
    database: ':memory:',
    entities: [Task],
    synchronize: true,
  });
  await dataSource.initialize();
  service = new TasksService(dataSource.getRepository(Task), dataSource);
});

afterEach(() => dataSource.destroy());

const names = async () => (await service.findAll()).map((t) => t.name);
const missingId = '00000000-0000-4000-8000-000000000000';

describe('create', () => {
  it('appends each new task at the end, unchecked', async () => {
    const a = await service.create({ name: 'Pierwsze' });
    const b = await service.create({ name: 'Drugie' });
    expect([a.position, b.position]).toEqual([0, 1]);
    expect(a.checked).toBe(false);
    expect(await names()).toEqual(['Pierwsze', 'Drugie']);
  });

  it('keeps appending after the last task, even when earlier ones were removed', async () => {
    const a = await service.create({ name: 'A' });
    await service.create({ name: 'B' });
    await service.remove(a.id);
    const c = await service.create({ name: 'C' });
    expect(c.position).toBe(2);
    expect(await names()).toEqual(['B', 'C']);
  });
});

describe('update', () => {
  it('changes only the given fields and moves updatedAt forward', async () => {
    const created = await service.create({ name: 'Kup mleko' });
    await new Promise((r) => setTimeout(r, 5));
    const updated = await service.update(created.id, { checked: true });

    expect(updated).toMatchObject({ name: 'Kup mleko', checked: true });
    expect(updated.createdAt).toBe(created.createdAt);
    expect(Date.parse(updated.updatedAt)).toBeGreaterThan(Date.parse(created.updatedAt));
  });

  it('throws 404 for a missing task and does not create it', async () => {
    await expect(service.update(missingId, { name: 'Duch' })).rejects.toBeInstanceOf(NotFoundException);
    expect(await names()).toEqual([]);
  });
});

describe('remove', () => {
  it('throws 404 for a missing task', async () => {
    await expect(service.remove(missingId)).rejects.toBeInstanceOf(NotFoundException);
  });
});

describe('clear', () => {
  async function seed() {
    const [a, , c] = [
      await service.create({ name: 'A' }),
      await service.create({ name: 'B' }),
      await service.create({ name: 'C' }),
    ];
    await service.update(a.id, { checked: true });
    await service.update(c.id, { checked: true });
  }

  it('removes only unchecked tasks', async () => {
    await seed();
    expect(await service.clear({ checked: false })).toEqual({ removed: 1 });
    expect(await names()).toEqual(['A', 'C']);
  });

  it('removes only checked tasks', async () => {
    await seed();
    expect(await service.clear({ checked: true })).toEqual({ removed: 2 });
    expect(await names()).toEqual(['B']);
  });

  it('removes everything without a filter', async () => {
    await seed();
    expect(await service.clear({})).toEqual({ removed: 3 });
    expect(await names()).toEqual([]);
  });
});

describe('reorder', () => {
  it('sets positions to the order of the ids', async () => {
    const [a, b, c] = [
      await service.create({ name: 'A' }),
      await service.create({ name: 'B' }),
      await service.create({ name: 'C' }),
    ];
    const result = await service.reorder({ ids: [c.id, a.id, b.id] });
    expect(result.map((t) => [t.name, t.position])).toEqual([
      ['C', 0],
      ['A', 1],
      ['B', 2],
    ]);
  });

  it('changes nothing when any id is missing', async () => {
    const a = await service.create({ name: 'A' });
    const b = await service.create({ name: 'B' });
    await expect(service.reorder({ ids: [b.id, missingId, a.id] })).rejects.toBeInstanceOf(NotFoundException);
    expect(await names()).toEqual(['A', 'B']);
  });
});

describe('touched', () => {
  it('adds the current time without changing the given fields', () => {
    const before = Date.now();
    const result = touched({ name: 'X', checked: true });
    expect(result).toMatchObject({ name: 'X', checked: true });
    expect(result.updatedAt.getTime()).toBeGreaterThanOrEqual(before);
  });
});
