import { createContext, type ReactNode, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { AccessibilityInfo } from 'react-native';
import { storage } from '@/lib/storage';
import { defaultSettings, type Settings } from './settings';

const KEY = 'settings';

interface SettingsContextValue {
  settings: Settings;
  isReady: boolean;
  update: (changes: Partial<Settings>) => void;
}

const SettingsContext = createContext<SettingsContextValue | null>(null);

export function SettingsProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState<Settings>(defaultSettings);
  const [isReady, setReady] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const [stored, systemReduceMotion] = await Promise.all([
        storage.get<Partial<Settings>>(KEY),
        AccessibilityInfo.isReduceMotionEnabled().catch(() => false),
      ]);
      if (cancelled) return;
      // The system "reduce motion" setting is the default until the user picks otherwise.
      setSettings({ ...defaultSettings, reduceMotion: systemReduceMotion, ...stored });
      setReady(true);
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const update = useCallback((changes: Partial<Settings>) => {
    setSettings((current) => {
      const next = { ...current, ...changes };
      void storage.set(KEY, next);
      return next;
    });
  }, []);

  const value = useMemo(() => ({ settings, isReady, update }), [settings, isReady, update]);
  return <SettingsContext.Provider value={value}>{children}</SettingsContext.Provider>;
}

export function useSettings() {
  const ctx = useContext(SettingsContext);
  if (!ctx) throw new Error('useSettings musi być użyty wewnątrz <SettingsProvider>');
  return ctx;
}
