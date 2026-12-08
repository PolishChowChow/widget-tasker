import { AxiosError } from 'axios';
import { fireEvent, screen, waitFor } from 'expo-router/testing-library';
import { storage } from '@/lib/storage';
import { renderApp } from '@/test/renderApp';
import { signInAs } from '@/test/signedIn';
import { loadCachedTasks, saveTasks, TASKS_CACHE_KEY } from './tasksCache';
import { tasksApi as mockApi } from './tasksApi';
import type { Task } from './types';

jest.mock('./tasksApi', () => {
  const actual = jest.requireActual('./tasksApi');
  return { ...actual, tasksApi: actual.createMockTasksApi([]) };
});

const saved = (name: string, checked = false): Task => ({
  id: `saved-${name}`,
  name,
  checked,
  position: 0,
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
});

beforeEach(async () => {
  jest.restoreAllMocks();
  await mockApi.clear('all');
  await signInAs();
});

it('saves the last state of the list on the device', async () => {
  await mockApi.create('Kup mleko');
  await renderApp('/');
  await fireEvent.press(await screen.findByRole('checkbox', { name: 'Odhacz: Kup mleko' }));

  await waitFor(async () => {
    const cached = await loadCachedTasks(storage);
    expect(cached?.tasks.map((t) => [t.name, t.checked])).toEqual([['Kup mleko', true]]);
  });
});

it('shows the saved list when the API cannot be reached', async () => {
  await saveTasks(storage, [saved('Z pamięci', true), saved('Drugie')]);
  jest.spyOn(mockApi, 'list').mockRejectedValue(new AxiosError('Network Error', 'ERR_NETWORK'));
  await renderApp('/');

  expect(await screen.findByText('Brak połączenia z Tailscale — widzisz ostatni zapisany stan listy.')).toBeTruthy();
  expect(screen.getByText('Z pamięci')).toBeTruthy();
  expect(screen.getByText('1/2')).toBeTruthy();
  expect(screen.queryByText('Nie udało się wczytać zadań')).toBeNull();
});

it('replaces the saved list with the server list once it loads', async () => {
  await saveTasks(storage, [saved('Stare')]);
  await mockApi.create('Nowe z serwera');
  await renderApp('/');

  expect(await screen.findByText('Nowe z serwera')).toBeTruthy();
  expect(screen.queryByText('Stare')).toBeNull();
});

it('forgets the saved list on sign-out', async () => {
  await mockApi.create('Prywatne');
  await renderApp('/');
  await screen.findByText('Prywatne');
  await waitFor(async () => expect(await loadCachedTasks(storage)).not.toBeNull());

  await fireEvent.press(screen.getByRole('button', { name: 'Otwórz menu' }));
  await fireEvent.press(await screen.findByRole('button', { name: 'Wyloguj się' }));
  await screen.findByRole('header', { name: 'Zaloguj się' });
  expect(await storage.get(TASKS_CACHE_KEY)).toBeNull();
});
