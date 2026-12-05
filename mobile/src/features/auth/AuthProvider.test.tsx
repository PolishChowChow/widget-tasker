import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react-native';
import type { ReactNode } from 'react';
import { storage } from '@/lib/storage';
import { AuthProvider, useAuth } from './AuthProvider';
import { tokenStorage } from './tokenStorage';
import type { Session } from './types';

let client: QueryClient;
const wrapper = ({ children }: { children: ReactNode }) => (
  <QueryClientProvider client={client}>
    <AuthProvider>{children}</AuthProvider>
  </QueryClientProvider>
);

async function renderAuth() {
  const hook = await renderHook(() => useAuth(), { wrapper });
  await waitFor(() => expect(hook.result.current.isReady).toBe(true));
  return hook;
}

beforeEach(() => {
  client = new QueryClient({ defaultOptions: { queries: { gcTime: Infinity } } });
  tokenStorage.clear();
});

it('starts signed out', async () => {
  const { result } = await renderAuth();
  expect(result.current.isAuthenticated).toBe(false);
  expect(result.current.session).toBeNull();
});

it('restores a saved session and its token', async () => {
  const saved: Session = { token: 'saved', user: { name: 'Ania' }, linkedProviders: ['github'], demo: true };
  await storage.set('session', saved);
  const { result } = await renderAuth();
  expect(result.current.session).toEqual(saved);
  expect(tokenStorage.get()).toBe('saved');
});

it('signIn stores the session; signOut clears session, token and cached data', async () => {
  const { result } = await renderAuth();
  await act(async () => {
    expect(await result.current.signIn('microsoft')).toBe(true);
  });
  expect(result.current.session).toMatchObject({ linkedProviders: ['microsoft'], demo: true });
  expect(tokenStorage.get()).toBe('demo-token-microsoft');
  expect(await storage.get('session')).toMatchObject({ token: 'demo-token-microsoft' });

  client.setQueryData(['tasks'], [{ id: 'x' }]);
  await act(() => result.current.signOut());
  expect(result.current.isAuthenticated).toBe(false);
  expect(tokenStorage.get()).toBeNull();
  expect(await storage.get('session')).toBeNull();
  expect(client.getQueryData(['tasks'])).toBeUndefined();
});

it('links more accounts later, never twice, and refuses to unlink the last one', async () => {
  const { result } = await renderAuth();
  await act(() => result.current.signIn('google'));
  await act(() => result.current.linkAccount('github'));
  await act(() => result.current.linkAccount('github'));
  expect(result.current.session?.linkedProviders).toEqual(['google', 'github']);

  await act(() => result.current.unlinkAccount('google'));
  expect(result.current.session?.linkedProviders).toEqual(['github']);
  expect(await storage.get<Session>('session')).toMatchObject({ linkedProviders: ['github'] });

  await expect(result.current.unlinkAccount('github')).rejects.toMatchObject({ code: 'lastProvider' });
});

it('linking requires a session', async () => {
  const { result } = await renderAuth();
  await expect(result.current.linkAccount('google')).rejects.toMatchObject({ code: 'notSignedIn' });
});
