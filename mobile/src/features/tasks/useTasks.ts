import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { tasksApi } from './tasksApi';
import type { ClearScope, Task, TaskChanges } from './types';

export const tasksKey = ['tasks'] as const;

export function useTasks() {
  return useQuery({ queryKey: tasksKey, queryFn: () => tasksApi.list() });
}

/**
 * Mutations update the cached list immediately (optimistic UI), roll back on error,
 * and refetch afterwards so the list matches the server.
 */
function useOptimistic<TVariables, TResult>(
  mutationFn: (variables: TVariables) => Promise<TResult>,
  apply: (tasks: Task[], variables: TVariables) => Task[],
) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn,
    onMutate: async (variables: TVariables) => {
      await queryClient.cancelQueries({ queryKey: tasksKey });
      const previous = queryClient.getQueryData<Task[]>(tasksKey);
      if (previous) queryClient.setQueryData<Task[]>(tasksKey, apply(previous, variables));
      return { previous };
    },
    onError: (_error, _variables, context) => {
      if (context?.previous) queryClient.setQueryData(tasksKey, context.previous);
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: tasksKey }),
  });
}

export function useCreateTask() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (name: string) => tasksApi.create(name.trim()),
    onSuccess: (task) => {
      queryClient.setQueryData<Task[]>(tasksKey, (tasks = []) => [...tasks, task]);
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: tasksKey }),
  });
}

export function useUpdateTask() {
  return useOptimistic(
    ({ id, changes }: { id: string; changes: TaskChanges }) => tasksApi.update(id, changes),
    (tasks, { id, changes }) =>
      tasks.map((t) => (t.id === id ? { ...t, ...changes, name: changes.name?.trim() ?? t.name } : t)),
  );
}

export function useDeleteTask() {
  return useOptimistic(
    (id: string) => tasksApi.remove(id),
    (tasks, id) => tasks.filter((t) => t.id !== id),
  );
}

export function useClearTasks() {
  return useOptimistic(
    (scope: ClearScope) => tasksApi.clear(scope),
    (tasks, scope) => (scope === 'checked' ? tasks.filter((t) => !t.checked) : []),
  );
}

/** Moves a task by `offset` places (-1 up, +1 down) and saves the whole order. */
export function useMoveTask() {
  const queryClient = useQueryClient();
  const reorder = useOptimistic(
    (ids: string[]) => tasksApi.reorder(ids),
    (tasks, ids) => ids.map((id, position) => ({ ...tasks.find((t) => t.id === id)!, position })),
  );

  const move = (id: string, offset: -1 | 1) => {
    const tasks = queryClient.getQueryData<Task[]>(tasksKey) ?? [];
    const from = tasks.findIndex((t) => t.id === id);
    const to = from + offset;
    if (from < 0 || to < 0 || to >= tasks.length) return;
    const ids = tasks.map((t) => t.id);
    [ids[from], ids[to]] = [ids[to], ids[from]];
    reorder.mutate(ids);
  };

  return { move, isPending: reorder.isPending, error: reorder.error };
}
