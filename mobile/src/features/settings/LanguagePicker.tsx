import { Pressable, View } from 'react-native';
import { AppText } from '@/components/AppText';
import { deviceLocale } from '@/i18n/deviceLocale';
import { useT } from '@/i18n/I18nProvider';
import { LANGUAGE_NAMES, LANGUAGES, type LanguagePreference, resolveLanguage } from '@/i18n/languages';
import { useTheme } from '@/theme/ThemeProvider';
import { useSettings } from './SettingsProvider';

const options: LanguagePreference[] = ['system', ...LANGUAGES];

/** Same tiles as the theme picker: a caramel badge with the language code, and its name. */
export function LanguagePicker() {
  const t = useTheme();
  const p = t.palette;
  const tr = useT();
  const systemLanguage = resolveLanguage('system', deviceLocale());
  const { settings, update } = useSettings();

  return (
    <View
      accessibilityRole="radiogroup"
      accessibilityLabel={tr.menu.language}
      style={{ flexDirection: 'row', flexWrap: 'wrap', gap: t.space(3) }}
    >
      {options.map((option) => {
        const selected = settings.language === option;
        const label = option === 'system' ? tr.language.system : LANGUAGE_NAMES[option];
        // "system" shows the language the device would give, whatever is picked now.
        const code = (option === 'system' ? systemLanguage : option).toUpperCase();
        return (
          <Pressable
            key={option}
            accessibilityRole="radio"
            accessibilityState={{ selected, checked: selected }}
            accessibilityLabel={tr.language.option(label)}
            onPress={() => update({ language: option })}
            style={({ pressed }) => ({
              flexBasis: '46%',
              flexGrow: 1,
              flexDirection: 'row',
              alignItems: 'center',
              gap: t.space(3),
              borderRadius: t.radius.lg,
              borderWidth: 3,
              borderColor: selected ? p.accent : p.border,
              backgroundColor: pressed ? p.accentSoft : p.surface,
              padding: t.space(3),
            })}
          >
            <View
              style={{
                minWidth: 40,
                height: 32,
                paddingHorizontal: t.space(2),
                borderRadius: t.radius.sm,
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: option === 'system' ? p.secondary : p.accent,
                borderBottomWidth: 3,
                borderBottomColor: option === 'system' ? p.secondaryRaised : p.accentEdge,
              }}
            >
              <AppText variant="caption" weight="heavy" color={option === 'system' ? p.onSecondary : p.onAccent}>
                {code}
              </AppText>
            </View>
            <AppText variant="label" style={{ flexShrink: 1 }}>
              {label}
            </AppText>
          </Pressable>
        );
      })}
    </View>
  );
}
