import { AxiosError, AxiosHeaders } from 'axios';
import { fireEvent, screen, waitFor } from 'expo-router/testing-library';
import { renderApp } from '@/test/renderApp';
import { signInAs } from '@/test/signedIn';
import { tasksApi as mockApi } from './tasksApi';
import type { Task } from './types';

jest.mock('./tasksApi', () => {
  const actual = jest.requireActual('./tasksApi');
  return { ...actual, tasksApi: actual.createMockTasksApi(['Kup mleko']) };
});

const networkError = () => new AxiosError('Network Error', 'ERR_NETWORK');

beforeEach(async () => {
  jest.restoreAllMocks();
  await signInAs();
});

it('shows caramel skeleton pieces while the list loads, then the tasks', async () => {
  let answer!: (tasks: Task[]) => void;
  const real = mockApi.list.bind(mockApi);
  jest.spyOn(mockApi, 'list').mockImplementationOnce(() => new Promise((resolve) => (answer = resolve)));
  await renderApp('/');

  expect(await screen.findByLabelText('Wczytywanie zadań')).toBeTruthy();
  expect(screen.getByTestId('tasks-skeleton')).toBeTruthy();

  answer(await real());
  expect(await screen.findByText('Kup mleko')).toBeTruthy();
  expect(screen.queryByTestId('tasks-skeleton')).toBeNull();
});

it('no connection and nothing saved: asks to connect to Tailscale, then retries', async () => {
  jest.spyOn(mockApi, 'list').mockRejectedValueOnce(networkError());
  await renderApp('/');

  expect(await screen.findByText('Brak połączenia')).toBeTruthy();
  expect(screen.getByText(/Włącz Tailscale na tym urządzeniu/)).toBeTruthy();

  // Tailscale back on: retry loads the list.
  await fireEvent.press(screen.getByRole('button', { name: 'Spróbuj ponownie' }));
  expect(await screen.findByText('Kup mleko')).toBeTruthy();
  expect(screen.queryByText('Brak połączenia')).toBeNull();
});

it('a server error is not mistaken for a missing connection', async () => {
  const serverError = new AxiosError('Request failed', 'ERR_BAD_RESPONSE', undefined, undefined, {
    status: 500,
    statusText: '',
    data: { message: 'Internal server error' },
    headers: {},
    config: { headers: new AxiosHeaders() },
  });
  jest.spyOn(mockApi, 'list').mockRejectedValue(serverError);
  await renderApp('/');

  expect(await screen.findByText('Nie udało się wczytać zadań')).toBeTruthy();
  expect(screen.getByText('Internal server error')).toBeTruthy();
  await waitFor(() => expect(screen.queryByText(/Tailscale/)).toBeNull());
});
