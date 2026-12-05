import { api } from '@/api/client';
import { createMockTasksApi, httpTasksApi } from './tasksApi';

describe('httpTasksApi (contract with the backend)', () => {
  afterEach(() => jest.restoreAllMocks());

  it('maps every call to the right endpoint', async () => {
    const get = jest.spyOn(api, 'get').mockResolvedValue({ data: [] });
    const post = jest.spyOn(api, 'post').mockResolvedValue({ data: { id: '1' } });
    const patch = jest.spyOn(api, 'patch').mockResolvedValue({ data: { id: '1' } });
    const put = jest.spyOn(api, 'put').mockResolvedValue({ data: [] });
    const del = jest.spyOn(api, 'delete').mockResolvedValue({ data: { removed: 2 } });

    await httpTasksApi.list();
    await httpTasksApi.create('Kup mleko');
    await httpTasksApi.update('1', { checked: true });
    await httpTasksApi.reorder(['2', '1']);
    await httpTasksApi.remove('1');
    expect(await httpTasksApi.clear('checked')).toEqual({ removed: 2 });
    await httpTasksApi.clear('all');

    expect(get).toHaveBeenCalledWith('/tasks');
    expect(post).toHaveBeenCalledWith('/tasks', { name: 'Kup mleko' });
    expect(patch).toHaveBeenCalledWith('/tasks/1', { checked: true });
    expect(put).toHaveBeenCalledWith('/tasks/order', { ids: ['2', '1'] });
    expect(del).toHaveBeenNthCalledWith(1, '/tasks/1');
    expect(del).toHaveBeenNthCalledWith(2, '/tasks', { params: { checked: true } });
    expect(del).toHaveBeenNthCalledWith(3, '/tasks', { params: {} });
  });
});

describe('createMockTasksApi (offline / demo mode)', () => {
  it('behaves like the API: positions, trim, update, reorder, clear, remove', async () => {
    const mock = createMockTasksApi(['Pierwsze']);
    const second = await mock.create('  Drugie  ');
    expect(second).toMatchObject({ name: 'Drugie', position: 1, checked: false });

    const updated = await mock.update(second.id, { checked: true });
    expect(updated.checked).toBe(true);

    const reordered = await mock.reorder([second.id, (await mock.list())[0].id]);
    expect(reordered.map((t) => t.name)).toEqual(['Drugie', 'Pierwsze']);

    expect(await mock.clear('checked')).toEqual({ removed: 1 });
    expect((await mock.list()).map((t) => t.name)).toEqual(['Pierwsze']);

    await mock.remove((await mock.list())[0].id);
    expect(await mock.list()).toEqual([]);
  });

  it('unknown ids fail like a 404', async () => {
    const mock = createMockTasksApi();
    await expect(mock.update('nope', { checked: true })).rejects.toMatchObject({ code: 'taskNotFound' });
    await expect(mock.remove('nope')).rejects.toThrow();
  });

  it('returns copies, so callers cannot change its state', async () => {
    const mock = createMockTasksApi(['A1A']);
    const [task] = await mock.list();
    task.name = 'zmienione';
    expect((await mock.list())[0].name).toBe('A1A');
  });
});
