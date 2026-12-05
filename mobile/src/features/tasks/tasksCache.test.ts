import { QueryClient } from '@tanstack/react-query';
import { storage } from '@/lib/storage';
import { loadCachedTasks, restoreTasks, saveTasks, TASKS_CACHE_KEY } from './tasksCache';
import type { Task } from './types';

const task = (name: string, checked = false): Task => ({
  id: name,
  name,
  checked,
  position: 0,
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
});
const key = ['tasks'];
const client = () => new QueryClient({ defaultOptions: { queries: { gcTime: Infinity } } });

it('saves and loads the list with the time it was saved', async () => {
  await saveTasks(storage, [task('Kup mleko', true)], new Date('2026-12-04T10:00:00.000Z'));
  expect(await loadCachedTasks(storage)).toEqual({
    tasks: [task('Kup mleko', true)],
    savedAt: '2026-12-04T10:00:00.000Z',
  });
});

it('ignores a missing or damaged entry', async () => {
  expect(await loadCachedTasks(storage)).toBeNull();
  await storage.set(TASKS_CACHE_KEY, { tasks: 'oops' });
  expect(await loadCachedTasks(storage)).toBeNull();
});

it('restores the saved list into the query cache, dated so that it is refetched', async () => {
  await saveTasks(storage, [task('A')], new Date('2026-12-04T10:00:00.000Z'));
  const queryClient = client();
  await restoreTasks(storage, queryClient, key);

  expect(queryClient.getQueryData(key)).toEqual([task('A')]);
  expect(queryClient.getQueryState(key)?.dataUpdatedAt).toBe(Date.parse('2026-12-04T10:00:00.000Z'));
});

it('does not overwrite data that is already fresher', async () => {
  await saveTasks(storage, [task('stare')]);
  const queryClient = client();
  queryClient.setQueryData(key, [task('z serwera')]);
  await restoreTasks(storage, queryClient, key);
  expect(queryClient.getQueryData(key)).toEqual([task('z serwera')]);
});
