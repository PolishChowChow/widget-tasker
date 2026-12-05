import { useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';
import { useAuth } from '@/features/auth/AuthProvider';
import { storage } from '@/lib/storage';
import { saveTasks } from './tasksCache';
import type { Task } from './types';
import { tasksKey } from './useTasks';

const DEBOUNCE_MS = 400;

/** Saves every change of the task list on the device (restored by AuthProvider at start-up). */
export function usePersistTasks() {
  const queryClient = useQueryClient();
  const { isAuthenticated } = useAuth();

  useEffect(() => {
    if (!isAuthenticated) return;

    let timer: ReturnType<typeof setTimeout> | undefined;
    const unsubscribe = queryClient.getQueryCache().subscribe((event) => {
      if (event.type !== 'updated' || event.query.queryKey[0] !== tasksKey[0]) return;
      clearTimeout(timer);
      timer = setTimeout(() => {
        const tasks = queryClient.getQueryData<Task[]>(tasksKey);
        if (tasks) void saveTasks(storage, tasks).catch(() => {});
      }, DEBOUNCE_MS);
    });
    return () => {
      clearTimeout(timer);
      unsubscribe();
    };
  }, [isAuthenticated, queryClient]);
}
