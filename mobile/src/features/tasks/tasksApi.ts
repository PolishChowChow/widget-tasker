import { api } from '@/api/client';
import { env } from '@/config/env';
import { AppError } from '@/lib/errors';
import type { ClearScope, Task, TaskChanges } from './types';

export interface TasksApi {
  list(): Promise<Task[]>;
  create(name: string): Promise<Task>;
  update(id: string, changes: TaskChanges): Promise<Task>;
  remove(id: string): Promise<void>;
  clear(scope: ClearScope): Promise<{ removed: number }>;
  reorder(ids: string[]): Promise<Task[]>;
}

export const httpTasksApi: TasksApi = {
  list: async () => (await api.get<Task[]>('/tasks')).data,
  create: async (name) => (await api.post<Task>('/tasks', { name })).data,
  update: async (id, changes) => (await api.patch<Task>(`/tasks/${id}`, changes)).data,
  remove: async (id) => {
    await api.delete(`/tasks/${id}`);
  },
  clear: async (scope) =>
    (await api.delete<{ removed: number }>('/tasks', { params: scope === 'checked' ? { checked: true } : {} }))
      .data,
  reorder: async (ids) => (await api.put<Task[]>('/tasks/order', { ids })).data,
};

/** In-memory API for working without the backend (EXPO_PUBLIC_USE_MOCKS=true) and for tests. */
export function createMockTasksApi(seed: string[] = []): TasksApi {
  let tasks: Task[] = [];
  let counter = 0;
  const now = () => new Date().toISOString();
  const make = (name: string): Task => {
    counter += 1;
    const stamp = now();
    return {
      id: `00000000-0000-4000-8000-${String(counter).padStart(12, '0')}`,
      name: name.trim(),
      checked: false,
      position: tasks.length,
      createdAt: stamp,
      updatedAt: stamp,
    };
  };
  const find = (id: string) => {
    const task = tasks.find((t) => t.id === id);
    if (!task) throw new AppError('taskNotFound');
    return task;
  };
  for (const name of seed) tasks.push(make(name));

  return {
    list: async () => [...tasks].sort((a, b) => a.position - b.position).map((t) => ({ ...t })),
    create: async (name) => {
      const task = make(name);
      tasks.push(task);
      return { ...task };
    },
    update: async (id, changes) => {
      const task = Object.assign(find(id), changes, { updatedAt: now() });
      return { ...task };
    },
    remove: async (id) => {
      find(id);
      tasks = tasks.filter((t) => t.id !== id);
    },
    clear: async (scope) => {
      const before = tasks.length;
      tasks = scope === 'checked' ? tasks.filter((t) => !t.checked) : [];
      return { removed: before - tasks.length };
    },
    reorder: async (ids) => {
      ids.forEach((id, position) => Object.assign(find(id), { position }));
      return [...tasks].sort((a, b) => a.position - b.position).map((t) => ({ ...t }));
    },
  };
}

export const tasksApi: TasksApi = env.useMocks
  ? createMockTasksApi(['Kup mleko', 'Zadzwoń do mamy', 'Przygotuj prezentację'])
  : httpTasksApi;
