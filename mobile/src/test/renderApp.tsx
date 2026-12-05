import { act, renderRouter } from 'expo-router/testing-library';
import RootLayout from '@/app/_layout';
import Add from '@/app/add';
import Index from '@/app/index';
import Login from '@/app/login';
import Mfa from '@/app/mfa';
import Settings from '@/app/settings';

/** The whole app (real layout, providers and routes) in memory. */
export async function renderApp(initialUrl = '/') {
  const result = await renderRouter(
    { _layout: RootLayout, index: Index, login: Login, mfa: Mfa, settings: Settings, add: Add },
    { initialUrl },
  );
  // renderRouter switches Jest to fake timers. Run what was scheduled during the first
  // render (e.g. TanStack Query notifications), then go back to real timers for the app's delays.
  await act(async () => {
    jest.runOnlyPendingTimers();
  });
  jest.useRealTimers();
  return result;
}
