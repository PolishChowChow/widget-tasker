import { fireEvent, screen } from 'expo-router/testing-library';
import { api } from '@/api/client';
import { env } from '@/config/env';
import { tokenStorage } from '@/features/auth/tokenStorage';
import { storage } from '@/lib/storage';
import { renderApp } from './renderApp';

jest.mock('@/features/tasks/tasksApi', () => {
  const actual = jest.requireActual('@/features/tasks/tasksApi');
  return { ...actual, tasksApi: actual.createMockTasksApi(['Kup mleko', 'Napisz raport']) };
});

describe('setup aplikacji', () => {
  afterEach(() => tokenStorage.clear());

  it('czyta konfigurację z env i ustawia baseURL axiosa', () => {
    expect(env.apiUrl).toBe('http://test.local/api');
    expect(api.defaults.baseURL).toBe(`${env.apiUrl}/v1`);
  });

  it('dokleja token do nagłówka Authorization', async () => {
    tokenStorage.set('abc');
    const handler = (api.interceptors.request as any).handlers[0].fulfilled;
    const config = await handler({ headers: {} });
    expect(config.headers.Authorization).toBe('Bearer abc');
  });

  it('niezalogowany trafia na ekran logowania z trzema dostawcami', async () => {
    await renderApp('/');
    expect(await screen.findByRole('header', { name: 'Zaloguj się' })).toBeTruthy();
    for (const provider of ['Google', 'Microsoft', 'GitHub']) {
      expect(screen.getByRole('button', { name: `Zaloguj przez ${provider}` })).toBeTruthy();
    }
    expect(screen).toHavePathname('/login');
  });

  it('po zalogowaniu pokazuje zadania (TanStack Query), wylogowanie wraca do logowania', async () => {
    await renderApp('/');
    await fireEvent.press(await screen.findByRole('button', { name: 'Zaloguj przez Google' }));

    expect(await screen.findByText('Kup mleko')).toBeTruthy();
    expect(screen.getByText('Napisz raport')).toBeTruthy();
    expect(screen).toHavePathname('/');

    await fireEvent.press(screen.getByRole('button', { name: 'Otwórz menu' }));
    await fireEvent.press(await screen.findByRole('button', { name: 'Wyloguj się' }));
    expect(await screen.findByRole('header', { name: 'Zaloguj się' })).toBeTruthy();
    expect(screen).toHavePathname('/login');
  });

  it('zalogowany nie wraca na /login', async () => {
    await storage.set('session', { token: 't', user: { name: 'Ania' }, linkedProviders: ['github'], demo: true });
    await renderApp('/login');
    expect(await screen.findByText(/Cześć, Ania/)).toBeTruthy();
    expect(screen).toHavePathname('/');
  });
});
