import { en } from './en';
import { es } from './es';
import { type Dictionary, pl } from './pl';

export type Language = 'pl' | 'en' | 'es';
export type LanguagePreference = 'system' | Language;

export const LANGUAGES: Language[] = ['pl', 'en', 'es'];

/** Each language is named in itself, so anyone can find their own. */
export const LANGUAGE_NAMES: Record<Language, string> = { pl: 'Polski', en: 'English', es: 'Español' };

export const dictionaries: Record<Language, Dictionary> = { pl, en, es };

/** The language used when the device's language is not one the app has. */
export const FALLBACK_LANGUAGE: Language = 'en';

/** "pl-PL", "es_419", "EN" → the app language, if supported. */
export function languageFromLocale(locale: string | undefined | null): Language | null {
  const code = locale?.toLowerCase().split(/[-_]/)[0];
  return LANGUAGES.find((language) => language === code) ?? null;
}

export function resolveLanguage(preference: LanguagePreference | undefined, deviceLocale: string | undefined): Language {
  if (preference && preference !== 'system') return preference;
  return languageFromLocale(deviceLocale) ?? FALLBACK_LANGUAGE;
}
