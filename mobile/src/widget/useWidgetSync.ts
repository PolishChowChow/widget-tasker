import { useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';
import { useAuth } from '@/features/auth/AuthProvider';
import { useSettings } from '@/features/settings/SettingsProvider';
import type { Task } from '@/features/tasks/types';
import { tasksKey } from '@/features/tasks/useTasks';
import { useT } from '@/i18n/I18nProvider';
import { syncWidget } from './sync';

const DEBOUNCE_MS = 400;

/** Keeps the home-screen widget in step with the app: tasks, theme, language and sign-out. */
export function useWidgetSync() {
  const queryClient = useQueryClient();
  const { isAuthenticated } = useAuth();
  const { settings } = useSettings();
  const t = useT();

  useEffect(() => {
    if (!isAuthenticated) {
      void syncWidget({ kind: 'signed-out' }, settings.theme, t).catch(() => {});
      return;
    }

    let timer: ReturnType<typeof setTimeout> | undefined;
    const push = () => {
      clearTimeout(timer);
      timer = setTimeout(() => {
        const tasks = queryClient.getQueryData<Task[]>(tasksKey);
        if (tasks) void syncWidget({ kind: 'tasks', tasks, offline: false }, settings.theme, t).catch(() => {});
      }, DEBOUNCE_MS);
    };

    push();
    const unsubscribe = queryClient.getQueryCache().subscribe((event) => {
      if (event.query.queryKey[0] === tasksKey[0] && event.type === 'updated') push();
    });
    return () => {
      clearTimeout(timer);
      unsubscribe();
    };
  }, [isAuthenticated, settings.theme, t, queryClient]);
}
