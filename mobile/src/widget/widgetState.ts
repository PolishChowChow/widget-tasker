// Widget logic without native code: what to show and how a tap changes it.
// Dependencies are injected so the same code runs in the headless task and in tests.
import type { Session } from '@/features/auth/types';
import type { ThemePreference } from '@/features/settings/settings';
import { deviceLocale } from '@/i18n/deviceLocale';
import { dictionaries, type LanguagePreference, resolveLanguage } from '@/i18n/languages';
import type { Dictionary } from '@/i18n/pl';
import type { TasksApi } from '@/features/tasks/tasksApi';
import { loadCachedTasks, saveTasks } from '@/features/tasks/tasksCache';
import type { Task } from '@/features/tasks/types';

export const WIDGET_NAME = 'Tasks';
export const ADD_TASK_URI = 'mobile://add';

export const CLICK = {
  toggle: 'TOGGLE_TASK',
  refresh: 'REFRESH',
} as const;

export type WidgetState =
  | { kind: 'signed-out' }
  | {
      kind: 'tasks';
      tasks: Task[];
      /** true: the list comes from the cache because the API could not be reached */
      offline: boolean;
    };

export interface KeyValueStorage {
  get<T>(key: string): Promise<T | null>;
  set(key: string, value: unknown): Promise<void>;
}

export interface WidgetDeps {
  api: Pick<TasksApi, 'list' | 'update'>;
  storage: KeyValueStorage;
  setToken: (token: string) => void;
}

/** The widget shares the app's saved list (features/tasks/tasksCache.ts). */
async function cachedTasks(storage: KeyValueStorage): Promise<Task[]> {
  return (await loadCachedTasks(storage))?.tasks ?? [];
}

/** Theme and language chosen in the app (the widget may run while the app is closed). */
export async function loadWidgetLook(storage: KeyValueStorage): Promise<{ theme: ThemePreference; t: Dictionary }> {
  const settings = await storage.get<{ theme?: ThemePreference; language?: LanguagePreference }>('settings');
  return {
    theme: settings?.theme ?? 'system',
    t: dictionaries[resolveLanguage(settings?.language, deviceLocale())],
  };
}

/** Signed out → ask to sign in; otherwise fresh tasks from the API, or the cache when offline. */
export async function loadWidgetState({ api, storage, setToken }: WidgetDeps): Promise<WidgetState> {
  const session = await storage.get<Session>('session');
  if (!session) return { kind: 'signed-out' };
  setToken(session.token);

  try {
    const tasks = await api.list();
    await saveTasks(storage, tasks);
    return { kind: 'tasks', tasks, offline: false };
  } catch {
    return { kind: 'tasks', tasks: await cachedTasks(storage), offline: true };
  }
}

export function toggleInList(tasks: Task[], id: string): Task[] {
  return tasks.map((task) => (task.id === id ? { ...task, checked: !task.checked } : task));
}

/**
 * Tap on a task in the widget: show the change at once, save it, then show what the server has.
 * If saving fails, the previous state comes back with the offline note.
 */
export async function toggleFromWidget(
  deps: WidgetDeps,
  id: string,
  render: (state: WidgetState) => void,
): Promise<void> {
  const session = await deps.storage.get<Session>('session');
  if (!session) {
    render({ kind: 'signed-out' });
    return;
  }
  deps.setToken(session.token);

  const before = await cachedTasks(deps.storage);
  const task = before.find((t) => t.id === id);
  if (!task) {
    render(await loadWidgetState(deps));
    return;
  }

  const optimistic = toggleInList(before, id);
  await saveTasks(deps.storage, optimistic);
  render({ kind: 'tasks', tasks: optimistic, offline: false });

  try {
    await deps.api.update(id, { checked: !task.checked });
  } catch {
    await saveTasks(deps.storage, before);
    render({ kind: 'tasks', tasks: before, offline: true });
    return;
  }
  render(await loadWidgetState(deps));
}

/** "2 z 5 zrobione" / "2 of 5 done" */
export function progressLabel(tasks: Task[], t: Dictionary): string {
  return t.widget.progress(tasks.filter((task) => task.checked).length, tasks.length);
}

/** Unchecked tasks first (in the user's order), done ones at the bottom. */
export function orderForWidget(tasks: Task[]): Task[] {
  const byPosition = [...tasks].sort((a, b) => a.position - b.position);
  return [...byPosition.filter((t) => !t.checked), ...byPosition.filter((t) => t.checked)];
}
