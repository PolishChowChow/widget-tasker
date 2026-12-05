import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { createTestApp } from './create-test-app.js';

describe('Tasks API (e2e)', () => {
  let app: INestApplication;
  const http = () => request(app.getHttpServer());

  beforeEach(async () => {
    app = await createTestApp();
  });

  afterEach(async () => {
    await app.close();
  });

  const createTask = async (name: string) =>
    (await http().post('/api/v1/tasks').send({ name }).expect(201)).body;

  it('GET /api/health', () =>
    http().get('/api/health').expect(200, { status: 'ok' }));

  it('serves tasks only under a version; health checks have none', async () => {
    await http().get('/api/v1/tasks').expect(200);
    await http().get('/api/tasks').expect(404);
    await http().get('/api/v2/tasks').expect(404);
    await http().get('/api/v1/health').expect(404);
  });

  it('creates a task with defaults and lists it', async () => {
    const task = await createTask('  Kup mleko  ');
    expect(task).toMatchObject({
      name: 'Kup mleko',
      checked: false,
      position: 0,
    });
    expect(task.id).toMatch(/^[0-9a-f-]{36}$/i);
    expect(Date.parse(task.createdAt)).not.toBeNaN();
    expect(Date.parse(task.updatedAt)).not.toBeNaN();

    const list = await http().get('/api/v1/tasks').expect(200);
    expect(list.body).toEqual([task]);
  });

  it.each([['ab'], ['a'.repeat(61)], [null]])(
    'rejects name %j with 400',
    async (name) => {
      const res = await http().post('/api/v1/tasks').send({ name }).expect(400);
      expect(res.body.message.join(' ')).toContain('name');
    },
  );

  it('checks, renames and deletes a task', async () => {
    const task = await createTask('Napisz raport');

    const checked = await http()
      .patch(`/api/v1/tasks/${task.id}`)
      .send({ checked: true })
      .expect(200);
    expect(checked.body.checked).toBe(true);

    const renamed = await http()
      .patch(`/api/v1/tasks/${task.id}`)
      .send({ name: 'Raport Q4' })
      .expect(200);
    expect(renamed.body).toMatchObject({ name: 'Raport Q4', checked: true });

    await http().patch(`/api/v1/tasks/${task.id}`).send({ name: 'x' }).expect(400);
    await http().delete(`/api/v1/tasks/${task.id}`).expect(204);
    await http().get(`/api/v1/tasks/${task.id}`).expect(404);
    await http()
      .patch(`/api/v1/tasks/${task.id}`)
      .send({ checked: false })
      .expect(404);
  });

  it('rejects a malformed id with 400', () =>
    http().get('/api/v1/tasks/not-a-guid').expect(400));

  it('reorders tasks', async () => {
    const a = await createTask('Pierwsze');
    const b = await createTask('Drugie');
    const c = await createTask('Trzecie');

    const res = await http()
      .put('/api/v1/tasks/order')
      .send({ ids: [c.id, a.id, b.id] })
      .expect(200);
    expect(res.body.map((t: { name: string }) => t.name)).toEqual([
      'Trzecie',
      'Pierwsze',
      'Drugie',
    ]);

    await http()
      .put('/api/v1/tasks/order')
      .send({ ids: [a.id, '5f0c2a8e-8a4f-4c2b-9a7e-1f2d3c4b5a69'] })
      .expect(404);
  });

  it('clears checked tasks, then all tasks', async () => {
    const done = await createTask('Zrobione');
    await createTask('Do zrobienia');
    await http()
      .patch(`/api/v1/tasks/${done.id}`)
      .send({ checked: true })
      .expect(200);

    const partial = await http().delete('/api/v1/tasks?checked=true').expect(200);
    expect(partial.body).toEqual({ removed: 1 });
    expect(
      (await http().get('/api/v1/tasks')).body.map(
        (t: { name: string }) => t.name,
      ),
    ).toEqual(['Do zrobienia']);

    const all = await http().delete('/api/v1/tasks').expect(200);
    expect(all.body).toEqual({ removed: 1 });
    expect((await http().get('/api/v1/tasks')).body).toEqual([]);
  });

  it('allows CORS for localhost:8686 and mobile://, not for other origins', async () => {
    for (const origin of ['http://localhost:8686', 'mobile://']) {
      const res = await http()
        .get('/api/v1/tasks')
        .set('Origin', origin)
        .expect(200);
      expect(res.headers['access-control-allow-origin']).toBe(origin);
    }
    const other = await http()
      .get('/api/v1/tasks')
      .set('Origin', 'https://evil.example');
    expect(other.headers['access-control-allow-origin']).toBeUndefined();
  });
});
