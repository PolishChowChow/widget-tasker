import { createContext, type ReactNode, useContext, useMemo } from 'react';
import { type TextStyle, useColorScheme } from 'react-native';
import { useSettings } from '@/features/settings/SettingsProvider';
import { type Palette, type ThemeName, palettes } from './palettes';

const baseFontSizes = { display: 34, title: 22, heading: 18, body: 16, label: 15, caption: 13 } as const;
export type TextVariant = keyof typeof baseFontSizes;

export interface Theme {
  name: ThemeName;
  palette: Palette;
  font: Record<TextVariant, number>;
  weight: Record<'regular' | 'bold' | 'heavy', TextStyle['fontWeight']>;
  space: (n: number) => number;
  radius: { sm: number; md: number; lg: number; xl: number; pill: number };
  /** Minimum touch target (WCAG 2.5.5 / Android 48dp). */
  touch: number;
  reduceMotion: boolean;
}

const ThemeContext = createContext<Theme | null>(null);

export function ThemeProvider({ children }: { children: ReactNode }) {
  const { settings } = useSettings();
  const system = useColorScheme();
  const name: ThemeName =
    settings.theme === 'system' ? (system === 'dark' ? 'dark' : 'light') : settings.theme;

  const theme = useMemo<Theme>(() => {
    const scale = settings.textScale;
    const font = Object.fromEntries(
      Object.entries(baseFontSizes).map(([key, size]) => [key, Math.round(size * scale)]),
    ) as Theme['font'];
    return {
      name,
      palette: palettes[name],
      font,
      weight: { regular: '500', bold: '700', heavy: '900' },
      space: (n) => n * 4,
      radius: { sm: 8, md: 14, lg: 20, xl: 28, pill: 999 },
      touch: 48,
      reduceMotion: settings.reduceMotion,
    };
  }, [name, settings.textScale, settings.reduceMotion]);

  return <ThemeContext.Provider value={theme}>{children}</ThemeContext.Provider>;
}

export function useTheme(): Theme {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useTheme musi być użyty wewnątrz <ThemeProvider>');
  return ctx;
}
