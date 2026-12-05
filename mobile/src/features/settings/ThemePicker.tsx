import { Pressable, useColorScheme, View } from 'react-native';
import { AppText } from '@/components/AppText';
import { useT } from '@/i18n/I18nProvider';
import { palettes } from '@/theme/palettes';
import { useTheme } from '@/theme/ThemeProvider';
import { useSettings } from './SettingsProvider';
import type { ThemePreference } from './settings';

const options: ThemePreference[] = ['system', 'light', 'dark', 'contrast'];

/** Each option shows its own 60/30/10 swatch. */
export function ThemePicker() {
  const t = useTheme();
  const p = t.palette;
  const system = useColorScheme();
  const { settings, update } = useSettings();
  const tr = useT();

  return (
    <View accessibilityRole="radiogroup" accessibilityLabel={tr.menu.theme} style={{ flexDirection: 'row', flexWrap: 'wrap', gap: t.space(3) }}>
      {options.map((option) => {
        const selected = settings.theme === option;
        const preview = palettes[option === 'system' ? (system === 'dark' ? 'dark' : 'light') : option];
        const label = tr.theme.names[option];
        return (
          <Pressable
            key={option}
            accessibilityRole="radio"
            accessibilityState={{ selected, checked: selected }}
            accessibilityLabel={tr.theme.option(label)}
            onPress={() => update({ theme: option })}
            style={({ pressed }) => ({
              flexBasis: '46%',
              flexGrow: 1,
              borderRadius: t.radius.lg,
              borderWidth: 3,
              borderColor: selected ? p.accent : p.border,
              backgroundColor: pressed ? p.accentSoft : p.surface,
              padding: t.space(3),
              gap: t.space(2),
            })}
          >
            <View style={{ flexDirection: 'row', height: 28, borderRadius: t.radius.sm, overflow: 'hidden' }}>
              <View style={{ flex: 6, backgroundColor: preview.dominant }} />
              <View style={{ flex: 3, backgroundColor: preview.secondary }} />
              <View style={{ flex: 1, backgroundColor: preview.accent }} />
            </View>
            <AppText variant="label">{label}</AppText>
          </Pressable>
        );
      })}
    </View>
  );
}
