import type { LanguagePreference } from '@/i18n/languages';
import type { ThemeName } from '@/theme/palettes';

export type ThemePreference = 'system' | ThemeName;
export type TextScale = 1 | 1.15 | 1.3;

export interface Settings {
  theme: ThemePreference;
  language: LanguagePreference;
  textScale: TextScale;
  reduceMotion: boolean;
  haptics: boolean;
}

export const defaultSettings: Settings = {
  theme: 'system',
  language: 'system',
  textScale: 1,
  reduceMotion: false,
  haptics: true,
};
