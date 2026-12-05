import FontAwesome from '@expo/vector-icons/FontAwesome';
import { Pressable, View } from 'react-native';
import { useTheme } from '@/theme/ThemeProvider';

interface CheckboxProps {
  checked: boolean;
  onToggle: () => void;
  accessibilityLabel: string;
}

export function Checkbox({ checked, onToggle, accessibilityLabel }: CheckboxProps) {
  const t = useTheme();
  const p = t.palette;
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityState={{ checked }}
      accessibilityLabel={accessibilityLabel}
      onPress={onToggle}
      hitSlop={8}
      style={{ width: t.touch, height: t.touch, alignItems: 'center', justifyContent: 'center' }}
    >
      {({ pressed }) => (
        <View
          style={{
            width: 30,
            height: 30,
            alignItems: 'center',
            justifyContent: 'center',
            borderRadius: 10,
            borderWidth: 3,
            borderColor: checked ? p.accent : p.textMuted,
            borderBottomColor: checked ? p.accentEdge : p.textMuted,
            borderBottomWidth: checked ? 5 : 3,
            backgroundColor: checked ? p.accent : pressed ? p.accentSoft : 'transparent',
            transform: [{ scale: pressed && !t.reduceMotion ? 0.9 : 1 }],
          }}
        >
          {/* Render the glyph only when checked: Android draws a 'transparent' icon colour as black. */}
          {checked ? <FontAwesome name="check" size={16} color={p.onAccent} /> : null}
        </View>
      )}
    </Pressable>
  );
}
