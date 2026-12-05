import { act, renderHook, waitFor } from '@testing-library/react-native';
import type { ReactNode } from 'react';
import { AccessibilityInfo } from 'react-native';
import { storage } from '@/lib/storage';
import { SettingsProvider, useSettings } from './SettingsProvider';
import { defaultSettings } from './settings';

const wrapper = ({ children }: { children: ReactNode }) => <SettingsProvider>{children}</SettingsProvider>;

async function renderSettings() {
  const hook = await renderHook(() => useSettings(), { wrapper });
  await waitFor(() => expect(hook.result.current.isReady).toBe(true));
  return hook;
}

afterEach(() => jest.restoreAllMocks());

it('uses defaults, with "reduce motion" taken from the system', async () => {
  jest.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockResolvedValue(true);
  const { result } = await renderSettings();
  expect(result.current.settings).toEqual({ ...defaultSettings, reduceMotion: true });
});

it('saved choices win over the system setting', async () => {
  jest.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockResolvedValue(true);
  await storage.set('settings', { reduceMotion: false, theme: 'contrast' });
  const { result } = await renderSettings();
  expect(result.current.settings).toMatchObject({ reduceMotion: false, theme: 'contrast', textScale: 1 });
});

it('update merges and persists', async () => {
  const { result } = await renderSettings();
  await act(async () => result.current.update({ theme: 'dark' }));
  await act(async () => result.current.update({ textScale: 1.3 }));
  expect(result.current.settings).toMatchObject({ theme: 'dark', textScale: 1.3, haptics: true });
  await waitFor(async () => expect(await storage.get('settings')).toMatchObject({ theme: 'dark', textScale: 1.3 }));
});

it('a failing system query does not block startup', async () => {
  jest.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockRejectedValue(new Error('unsupported'));
  const { result } = await renderSettings();
  expect(result.current.settings.reduceMotion).toBe(false);
});
