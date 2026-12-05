import { createContext, type ReactNode, useContext, useEffect, useMemo } from 'react';
import { Platform } from 'react-native';
import { useSettings } from '@/features/settings/SettingsProvider';
import { deviceLocale } from './deviceLocale';
import { dictionaries, type Language, resolveLanguage } from './languages';
import type { Dictionary } from './pl';

interface I18nValue {
  language: Language;
  t: Dictionary;
}

const I18nContext = createContext<I18nValue | null>(null);

/** The app's texts in the language chosen in settings ("system" follows the device). */
export function I18nProvider({ children }: { children: ReactNode }) {
  const { settings } = useSettings();
  const language = resolveLanguage(settings.language, deviceLocale());

  useEffect(() => {
    // Screen readers and the browser's spell-checker use the page language.
    if (Platform.OS === 'web' && typeof document !== 'undefined') document.documentElement.lang = language;
  }, [language]);

  const value = useMemo(() => ({ language, t: dictionaries[language] }), [language]);
  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18nValue {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error('useI18n must be used inside <I18nProvider>');
  return ctx;
}

/** Shorthand: the current dictionary. */
export const useT = () => useI18n().t;
