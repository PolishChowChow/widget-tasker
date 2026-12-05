import { Pressable, View } from 'react-native';
import { useTheme } from '@/theme/ThemeProvider';
import { AppText } from './AppText';

interface Option<T> {
  value: T;
  label: string;
  accessibilityLabel?: string;
}

interface SegmentedControlProps<T> {
  options: Option<T>[];
  value: T;
  onChange: (value: T) => void;
  accessibilityLabel: string;
}

export function SegmentedControl<T extends string | number>({ options, value, onChange, accessibilityLabel }: SegmentedControlProps<T>) {
  const t = useTheme();
  const p = t.palette;
  return (
    <View
      accessibilityRole="radiogroup"
      accessibilityLabel={accessibilityLabel}
      style={{
        flexDirection: 'row',
        backgroundColor: p.surface,
        borderRadius: t.radius.pill,
        borderWidth: 2,
        borderColor: p.border,
        padding: 4,
        gap: 4,
      }}
    >
      {options.map((option) => {
        const selected = option.value === value;
        return (
          <Pressable
            key={String(option.value)}
            accessibilityRole="radio"
            accessibilityState={{ selected, checked: selected }}
            accessibilityLabel={option.accessibilityLabel ?? option.label}
            onPress={() => onChange(option.value)}
            style={{
              flex: 1,
              minHeight: t.touch - 8,
              borderRadius: t.radius.pill,
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: selected ? p.accent : 'transparent',
            }}
          >
            <AppText variant="label" color={selected ? p.onAccent : p.text}>
              {option.label}
            </AppText>
          </Pressable>
        );
      })}
    </View>
  );
}
