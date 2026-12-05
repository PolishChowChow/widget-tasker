// The last known state of the task list, kept on the device (AsyncStorage: SQLite on Android,
// localStorage on the web). The app shows it at start-up and when the API cannot be reached;
// the home-screen widget reads and writes the same entry.
import type { QueryClient } from '@tanstack/react-query';
import type { Task } from './types';

export const TASKS_CACHE_KEY = 'tasks:last';

export interface CachedTasks {
  tasks: Task[];
  savedAt: string;
}

export interface TasksCacheStorage {
  get<T>(key: string): Promise<T | null>;
  set(key: string, value: unknown): Promise<void>;
}

export async function saveTasks(storage: TasksCacheStorage, tasks: Task[], now = new Date()): Promise<void> {
  await storage.set(TASKS_CACHE_KEY, { tasks, savedAt: now.toISOString() } satisfies CachedTasks);
}

export async function loadCachedTasks(storage: TasksCacheStorage): Promise<CachedTasks | null> {
  const cached = await storage.get<CachedTasks>(TASKS_CACHE_KEY);
  return cached && Array.isArray(cached.tasks) ? cached : null;
}

/**
 * Puts the saved list into the query cache, unless fresher data is already there. It is dated
 * with savedAt, so TanStack Query still refetches it from the API when it is stale.
 */
export async function restoreTasks(
  storage: TasksCacheStorage,
  queryClient: QueryClient,
  queryKey: readonly unknown[],
): Promise<void> {
  const cached = await loadCachedTasks(storage);
  if (!cached || queryClient.getQueryData(queryKey) !== undefined) return;
  queryClient.setQueryData(queryKey, cached.tasks, { updatedAt: Date.parse(cached.savedAt) || 0 });
}
