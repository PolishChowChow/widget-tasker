import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react-native';
import type { ReactNode } from 'react';
import { tasksApi as mockApi } from './tasksApi';
import type { Task } from './types';
import { tasksKey, useClearTasks, useCreateTask, useDeleteTask, useMoveTask, useTasks, useUpdateTask } from './useTasks';

jest.mock('./tasksApi', () => {
  const actual = jest.requireActual('./tasksApi');
  return { ...actual, tasksApi: actual.createMockTasksApi([]) };
});

let client: QueryClient;
const wrapper = ({ children }: { children: ReactNode }) => <QueryClientProvider client={client}>{children}</QueryClientProvider>;
const cached = () => client.getQueryData<Task[]>(tasksKey) ?? [];
const names = () => cached().map((t) => t.name);

beforeEach(async () => {
  jest.restoreAllMocks();
  client = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: Infinity }, mutations: { gcTime: Infinity } } });
  await mockApi.clear('all');
  for (const name of ['Pierwsze', 'Drugie', 'Trzecie']) await mockApi.create(name);
});

async function loaded<T>(hook: () => T) {
  const result = await renderHook(() => ({ list: useTasks(), hook: hook() }), { wrapper });
  await waitFor(() => expect(result.result.current.list.isSuccess).toBe(true));
  return result;
}

it('useCreateTask appends the new task and trims the name', async () => {
  const { result } = await loaded(useCreateTask);
  await act(() => result.current.hook.mutateAsync('  Czwarte  '));
  expect(names()).toEqual(['Pierwsze', 'Drugie', 'Trzecie', 'Czwarte']);
});

it('useUpdateTask is optimistic and rolls back when the server refuses', async () => {
  const { result } = await loaded(useUpdateTask);
  const id = cached()[0].id;
  let resolveUpdate!: () => void;
  jest.spyOn(mockApi, 'update').mockImplementationOnce(
    () => new Promise((_, reject) => (resolveUpdate = () => reject(new Error('500')))),
  );

  await act(async () => result.current.hook.mutate({ id, changes: { checked: true } }));
  await waitFor(() => expect(cached()[0].checked).toBe(true)); // before the server answered

  await act(async () => resolveUpdate());
  await waitFor(() => expect(cached()[0].checked).toBe(false)); // rolled back
  await waitFor(() => expect(result.current.hook.error?.message).toBe('500'));
});

it('useDeleteTask removes the task from the list', async () => {
  const { result } = await loaded(useDeleteTask);
  await act(() => result.current.hook.mutateAsync(cached()[1].id));
  await waitFor(() => expect(names()).toEqual(['Pierwsze', 'Trzecie']));
});

it('useClearTasks: checked only, then all', async () => {
  const update = await loaded(useUpdateTask);
  await act(() => update.result.current.hook.mutateAsync({ id: cached()[0].id, changes: { checked: true } }));

  const { result } = await loaded(useClearTasks);
  await act(() => result.current.hook.mutateAsync('checked'));
  await waitFor(() => expect(names()).toEqual(['Drugie', 'Trzecie']));
  await act(() => result.current.hook.mutateAsync('all'));
  await waitFor(() => expect(names()).toEqual([]));
});

describe('useMoveTask', () => {
  it('swaps neighbours and saves the whole order', async () => {
    const reorder = jest.spyOn(mockApi, 'reorder');
    const { result } = await loaded(useMoveTask);
    const [a, b, c] = cached();

    await act(async () => result.current.hook.move(a.id, 1));
    await waitFor(() => expect(names()).toEqual(['Drugie', 'Pierwsze', 'Trzecie']));
    expect(reorder).toHaveBeenCalledWith([b.id, a.id, c.id]);

    await act(async () => result.current.hook.move(c.id, -1));
    await waitFor(() => expect(names()).toEqual(['Drugie', 'Trzecie', 'Pierwsze']));
  });

  it('does nothing past the ends or for unknown ids', async () => {
    const reorder = jest.spyOn(mockApi, 'reorder');
    const { result } = await loaded(useMoveTask);
    const list = cached();
    await act(async () => {
      result.current.hook.move(list[0].id, -1);
      result.current.hook.move(list[2].id, 1);
      result.current.hook.move('missing', 1);
    });
    expect(reorder).not.toHaveBeenCalled();
    expect(names()).toEqual(['Pierwsze', 'Drugie', 'Trzecie']);
  });
});
