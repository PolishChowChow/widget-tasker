import { buildWidgetTree } from 'react-native-android-widget/src/api/build-widget-tree';
import type { WidgetRepresentation, WidgetTaskHandlerProps } from 'react-native-android-widget';
import { createMockTasksApi } from '@/features/tasks/tasksApi';
import { en } from '@/i18n/en';
import { pl } from '@/i18n/pl';
import { palettes } from '@/theme/palettes';
import { renderTasksWidget } from './TasksWidget';
import { widgetTaskHandler } from './widgetTaskHandler';
import { ADD_TASK_URI, CLICK, type WidgetDeps } from './widgetState';

type Tree = { type: string; props: Record<string, any>; children?: Tree[] };

const flatten = (tree: Tree): Tree[] => [tree, ...(tree.children ?? []).flatMap(flatten)];
const texts = (tree: Tree) => flatten(tree).filter((n) => n.type === 'TextWidget').map((n) => n.props.text);
const clickables = (tree: Tree) => flatten(tree).filter((n) => n.props.clickAction);
const single = (rep: WidgetRepresentation) => buildWidgetTree('light' in rep ? rep.light : rep) as unknown as Tree;

function memoryStorage(initial: Record<string, unknown>) {
  const data = new Map(Object.entries(initial));
  return {
    get: async <T,>(key: string) => (data.has(key) ? (data.get(key) as T) : null),
    set: async (key: string, value: unknown) => void data.set(key, JSON.parse(JSON.stringify(value))),
  };
}

const session = { token: 't', user: { name: 'Ania' }, linkedProviders: ['google'], demo: true };

function run(props: Partial<WidgetTaskHandlerProps>, storageInit: Record<string, unknown> = { session }) {
  const api = createMockTasksApi(['Kup mleko', 'Napisz raport']);
  const deps: WidgetDeps = { api, storage: memoryStorage(storageInit), setToken: jest.fn() };
  const rendered: WidgetRepresentation[] = [];
  const full: WidgetTaskHandlerProps = {
    widgetInfo: {
      widgetName: 'Tasks',
      widgetId: 1,
      width: 320,
      height: 250,
      screenInfo: { screenHeightDp: 800, screenWidthDp: 400, density: 2, densityDpi: 320, fontScale: 1 },
    },
    widgetAction: 'WIDGET_UPDATE',
    renderWidget: (w) => rendered.push(w),
    ...props,
  };
  return { api, deps, rendered, promise: widgetTaskHandler(full, deps) };
}

describe('widgetTaskHandler', () => {
  it.each(['WIDGET_ADDED', 'WIDGET_UPDATE', 'WIDGET_RESIZED'] as const)('%s renders the task list', async (action) => {
    const { rendered, promise } = run({ widgetAction: action });
    await promise;
    expect(rendered).toHaveLength(1);
    const tree = single(rendered[0]);
    expect(texts(tree)).toEqual(expect.arrayContaining(['Twoje zadania', '0 z 2 zrobione', 'Kup mleko', 'Napisz raport', '+']));
  });

  it('toggle click with real deps changes the task and redraws twice', async () => {
    const api = createMockTasksApi(['Kup mleko']);
    const [first] = await api.list();
    const storage = memoryStorage({ session });
    const deps: WidgetDeps = { api, storage, setToken: jest.fn() };
    const rendered: WidgetRepresentation[] = [];
    const base = { widgetInfo: { widgetName: 'Tasks', widgetId: 1, width: 320, height: 250, screenInfo: {} as any }, renderWidget: (w: WidgetRepresentation) => rendered.push(w) };

    await widgetTaskHandler({ ...base, widgetAction: 'WIDGET_UPDATE' }, deps);
    await widgetTaskHandler({ ...base, widgetAction: 'WIDGET_CLICK', clickAction: CLICK.toggle, clickActionData: { id: first.id } }, deps);

    expect((await api.list())[0].checked).toBe(true);
    expect(rendered).toHaveLength(3); // update + optimistic + confirmed
    expect(texts(single(rendered[2]))).toContain('1 z 1 zrobione');
    expect(texts(single(rendered[2]))).toContain('✓');
  });

  it('REFRESH reloads; unknown clicks and WIDGET_DELETED render nothing', async () => {
    const refresh = run({ widgetAction: 'WIDGET_CLICK', clickAction: CLICK.refresh });
    await refresh.promise;
    expect(refresh.rendered).toHaveLength(1);

    const unknown = run({ widgetAction: 'WIDGET_CLICK', clickAction: 'SOMETHING_ELSE' });
    await unknown.promise;
    expect(unknown.rendered).toHaveLength(0);

    const deleted = run({ widgetAction: 'WIDGET_DELETED' });
    await deleted.promise;
    expect(deleted.rendered).toHaveLength(0);
  });

  it('signed out: asks to sign in and opens the app', async () => {
    const { rendered, promise } = run({ widgetAction: 'WIDGET_ADDED' }, {});
    await promise;
    const tree = single(rendered[0]);
    expect(texts(tree)).toContain('Zaloguj się');
    expect(clickables(tree).map((n) => n.props.clickAction)).toContain('OPEN_APP');
  });

  it('follows the app theme: system → light and dark variants, fixed theme → one', async () => {
    const system = run({ widgetAction: 'WIDGET_UPDATE' });
    await system.promise;
    expect(system.rendered[0]).toHaveProperty('light');
    expect(system.rendered[0]).toHaveProperty('dark');

    const dark = run({ widgetAction: 'WIDGET_UPDATE' }, { session, settings: { theme: 'dark' } });
    await dark.promise;
    expect(dark.rendered[0]).not.toHaveProperty('light');
    const root = single(dark.rendered[0]);
    expect(JSON.stringify(root)).toContain(palettes.dark.dominant.toUpperCase().slice(1));
  });

  it('follows the app language, even when the app is closed', async () => {
    const spanish = run({ widgetAction: 'WIDGET_UPDATE' }, { session, settings: { language: 'es' } });
    await spanish.promise;
    expect(texts(single(spanish.rendered[0]))).toEqual(expect.arrayContaining(['Tus tareas', '0 de 2 hechas']));
  });
});

describe('TasksWidget layout', () => {
  const tasks = [
    { id: 'a', name: 'Zrobione', checked: true, position: 0, createdAt: '', updatedAt: '' },
    { id: 'b', name: 'Do zrobienia', checked: false, position: 1, createdAt: '', updatedAt: '' },
  ];

  it('builds a valid widget tree with the add button, toggles and accessibility labels', () => {
    const tree = single(renderTasksWidget({ kind: 'tasks', tasks, offline: false }, 'light', 320, pl));
    const actions = clickables(tree);
    expect(actions.find((n) => n.props.clickAction === 'OPEN_URI')?.props.clickActionData).toEqual({ uri: ADD_TASK_URI });
    const toggles = actions.filter((n) => n.props.clickAction === CLICK.toggle);
    expect(toggles.map((n) => n.props.clickActionData.id)).toEqual(['b', 'a']); // open first
    expect(toggles.map((n) => n.props.accessibilityLabel)).toEqual(['Odhacz: Do zrobienia', 'Odznacz: Zrobione']);
    expect(flatten(tree).some((n) => n.type === 'ListWidget')).toBe(true);
  });

  it('empty list invites to add; offline is labelled', () => {
    const empty = single(renderTasksWidget({ kind: 'tasks', tasks: [], offline: true }, 'light', 320, pl));
    expect(texts(empty)).toEqual(expect.arrayContaining(['Czysto! ✨', 'Brak zadań · offline']));
  });

  it('compact widget hides the progress line', () => {
    const narrow = single(renderTasksWidget({ kind: 'tasks', tasks, offline: false }, 'light', 180, pl));
    expect(texts(narrow)).not.toContain('1 z 2 zrobione');
  });

  it('speaks the language passed in', () => {
    const tree = single(renderTasksWidget({ kind: 'tasks', tasks, offline: true }, 'light', 320, en));
    expect(texts(tree)).toEqual(expect.arrayContaining(['Your tasks', '1 of 2 done · offline']));
    expect(clickables(tree).filter((n) => n.props.clickAction === CLICK.toggle).map((n) => n.props.accessibilityLabel)).toEqual([
      'Check off: Do zrobienia',
      'Uncheck: Zrobione',
    ]);
  });
});
