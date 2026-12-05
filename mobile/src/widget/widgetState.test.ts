import { TASKS_CACHE_KEY } from '@/features/tasks/tasksCache';
import { createMockTasksApi } from '@/features/tasks/tasksApi';
import type { Task } from '@/features/tasks/types';
import { en } from '@/i18n/en';
import { es } from '@/i18n/es';
import { pl } from '@/i18n/pl';
import {
  orderForWidget,
  progressLabel,
  toggleFromWidget,
  toggleInList,
  loadWidgetState,
  type KeyValueStorage,
  type WidgetDeps,
  type WidgetState,
} from './widgetState';

const session = { token: 'tok', user: { name: 'Ania' }, linkedProviders: ['google'], demo: true };

function memoryStorage(initial: Record<string, unknown> = {}) {
  const data = new Map(Object.entries(initial));
  return {
    data,
    get: jest.fn(async (key: string) => (data.has(key) ? data.get(key) : null)) as KeyValueStorage['get'],
    set: jest.fn(async (key: string, value: unknown) => {
      data.set(key, JSON.parse(JSON.stringify(value)));
    }),
  };
}

function setup(names = ['Kup mleko', 'Napisz raport'], storageInit: Record<string, unknown> = { session }) {
  const api = createMockTasksApi(names);
  const storage = memoryStorage(storageInit);
  const deps: WidgetDeps = { api, storage, setToken: jest.fn() };
  return { api, storage, deps };
}

const task = (over: Partial<Task>): Task => ({
  id: 'x',
  name: 'Zadanie',
  checked: false,
  position: 0,
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
  ...over,
});

describe('loadWidgetState', () => {
  it('signed out without a session', async () => {
    const { deps, api } = setup(['A1A'], {});
    const listSpy = jest.spyOn(api, 'list');
    expect(await loadWidgetState(deps)).toEqual({ kind: 'signed-out' });
    expect(listSpy).not.toHaveBeenCalled();
  });

  it('loads tasks with the session token and caches them', async () => {
    const { deps, storage } = setup();
    const state = await loadWidgetState(deps);
    expect(deps.setToken).toHaveBeenCalledWith('tok');
    expect(state).toMatchObject({ kind: 'tasks', offline: false });
    expect(state.kind === 'tasks' && state.tasks.map((t) => t.name)).toEqual(['Kup mleko', 'Napisz raport']);
    expect((storage.data.get(TASKS_CACHE_KEY) as { tasks: Task[] }).tasks).toHaveLength(2);
  });

  it('falls back to the cache when the API is unreachable', async () => {
    const { deps, api } = setup();
    await loadWidgetState(deps); // fills the cache
    jest.spyOn(api, 'list').mockRejectedValue(new Error('Network Error'));
    const state = await loadWidgetState(deps);
    expect(state).toMatchObject({ kind: 'tasks', offline: true });
    expect(state.kind === 'tasks' && state.tasks).toHaveLength(2);
  });

  it('offline with an empty cache shows an empty list', async () => {
    const { deps, api } = setup();
    jest.spyOn(api, 'list').mockRejectedValue(new Error('Network Error'));
    expect(await loadWidgetState(deps)).toEqual({ kind: 'tasks', tasks: [], offline: true });
  });
});

describe('toggleFromWidget', () => {
  it('renders the change at once, saves it, then renders the server state', async () => {
    const { deps, api } = setup();
    const first = (await loadWidgetState(deps)) as Extract<WidgetState, { kind: 'tasks' }>;
    const id = first.tasks[0].id;
    const renders: WidgetState[] = [];

    await toggleFromWidget(deps, id, (s) => renders.push(s));

    expect(renders).toHaveLength(2);
    expect(renders[0]).toMatchObject({ kind: 'tasks', offline: false });
    expect(renders[0].kind === 'tasks' && renders[0].tasks[0].checked).toBe(true); // optimistic
    expect((await api.list())[0].checked).toBe(true); // saved
    expect(renders[1].kind === 'tasks' && renders[1].tasks[0].checked).toBe(true);
  });

  it('unchecks a checked task', async () => {
    const { deps, api } = setup();
    const [first] = await api.list();
    await api.update(first.id, { checked: true });
    await loadWidgetState(deps);
    await toggleFromWidget(deps, first.id, () => {});
    expect((await api.list())[0].checked).toBe(false);
  });

  it('reverts and shows offline when saving fails', async () => {
    const { deps, api, storage } = setup();
    const { tasks } = (await loadWidgetState(deps)) as Extract<WidgetState, { kind: 'tasks' }>;
    jest.spyOn(api, 'update').mockRejectedValue(new Error('Network Error'));
    const renders: WidgetState[] = [];

    await toggleFromWidget(deps, tasks[0].id, (s) => renders.push(s));

    expect(renders.map((s) => s.kind === 'tasks' && s.tasks[0].checked)).toEqual([true, false]);
    expect(renders[1]).toMatchObject({ offline: true });
    expect((storage.data.get(TASKS_CACHE_KEY) as { tasks: Task[] }).tasks[0].checked).toBe(false);
  });

  it('a task missing from the cache (deleted in the app) just reloads', async () => {
    const { deps } = setup();
    await loadWidgetState(deps);
    const renders: WidgetState[] = [];
    await toggleFromWidget(deps, 'gone', (s) => renders.push(s));
    expect(renders).toHaveLength(1);
    expect(renders[0]).toMatchObject({ kind: 'tasks', offline: false });
  });

  it('signed out: renders the sign-in prompt and calls nothing', async () => {
    const { deps, api } = setup(['A1A'], {});
    const update = jest.spyOn(api, 'update');
    const renders: WidgetState[] = [];
    await toggleFromWidget(deps, 'any', (s) => renders.push(s));
    expect(renders).toEqual([{ kind: 'signed-out' }]);
    expect(update).not.toHaveBeenCalled();
  });
});

describe('helpers', () => {
  it('toggleInList flips only the given task and does not mutate', () => {
    const list = [task({ id: 'a' }), task({ id: 'b', checked: true })];
    const next = toggleInList(list, 'b');
    expect(next.map((t) => t.checked)).toEqual([false, false]);
    expect(list[1].checked).toBe(true);
  });

  it('progressLabel in each language', () => {
    const three = [task({ checked: true }), task({}), task({})];
    expect(progressLabel([], pl)).toBe('Brak zadań');
    expect(progressLabel(three, pl)).toBe('1 z 3 zrobione');
    expect(progressLabel(three, en)).toBe('1 of 3 done');
    expect(progressLabel([], es)).toBe('Sin tareas');
  });

  it('orderForWidget: open tasks first by position, done ones last', () => {
    const list = [
      task({ id: 'done-1', position: 0, checked: true }),
      task({ id: 'open-2', position: 2 }),
      task({ id: 'open-1', position: 1 }),
      task({ id: 'done-3', position: 3, checked: true }),
    ];
    expect(orderForWidget(list).map((t) => t.id)).toEqual(['open-1', 'open-2', 'done-1', 'done-3']);
  });
});
