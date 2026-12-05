import { Platform, Switch, View } from 'react-native';
import { useTheme } from '@/theme/ThemeProvider';
import { AppText } from './AppText';

interface SwitchRowProps {
  label: string;
  description?: string;
  value: boolean;
  onChange: (value: boolean) => void;
}

export function SwitchRow({ label, description, value, onChange }: SwitchRowProps) {
  const t = useTheme();
  const p = t.palette;
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: t.space(3), minHeight: t.touch }}>
      <View style={{ flex: 1 }}>
        <AppText variant="label">{label}</AppText>
        {description ? (
          <AppText variant="caption" muted>
            {description}
          </AppText>
        ) : null}
      </View>
      <Switch
        accessibilityLabel={label}
        accessibilityHint={description}
        value={value}
        onValueChange={onChange}
        trackColor={{ false: p.border, true: p.accent }}
        thumbColor={value ? p.onAccent : p.textMuted}
        // react-native-web ignores thumbColor for the "on" state and has its own (teal) default
        {...(Platform.OS === 'web' ? ({ activeThumbColor: p.onAccent } as object) : {})}
      />
    </View>
  );
}
