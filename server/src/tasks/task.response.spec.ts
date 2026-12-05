import { Task } from './task.entity.js';
import { toTaskResponse } from './task.response.js';

it('maps an entity to the public shape with ISO dates and no extra fields', () => {
  const task = Object.assign(new Task(), {
    id: 'd2b0c9f4-6a3e-4c1a-9b7e-1f2a3b4c5d6e',
    name: 'Kup mleko',
    checked: true,
    position: 3,
    createdAt: new Date('2026-01-02T10:00:00.123Z'),
    updatedAt: new Date('2026-01-02T11:30:00.456Z'),
    internalNote: 'nie dla klienta',
  });

  expect(toTaskResponse(task)).toStrictEqual({
    id: 'd2b0c9f4-6a3e-4c1a-9b7e-1f2a3b4c5d6e',
    name: 'Kup mleko',
    checked: true,
    position: 3,
    createdAt: '2026-01-02T10:00:00.123Z',
    updatedAt: '2026-01-02T11:30:00.456Z',
  });
});
