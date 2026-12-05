import FontAwesome from '@expo/vector-icons/FontAwesome';
import { Pressable, type PressableProps } from 'react-native';
import { useTheme } from '@/theme/ThemeProvider';

interface IconButtonProps extends Omit<PressableProps, 'children' | 'style'> {
  icon: React.ComponentProps<typeof FontAwesome>['name'];
  /** Required: icon buttons have no visible text. */
  accessibilityLabel: string;
  color?: string;
  size?: number;
  background?: string;
  /** Darker bottom edge: makes a filled button look like a chocolate piece. */
  edge?: string;
}

export function IconButton({ icon, color, size, background, edge, disabled, ...rest }: IconButtonProps) {
  const t = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: !!disabled }}
      disabled={disabled}
      hitSlop={4}
      style={({ pressed }) => ({
        width: t.touch,
        height: t.touch,
        borderRadius: t.radius.pill,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: pressed ? t.palette.accentSoft : (background ?? 'transparent'),
        opacity: disabled ? 0.3 : 1,
        ...(edge ? { borderBottomWidth: pressed ? 1 : 4, borderBottomColor: edge, marginTop: pressed ? 3 : 0 } : null),
      })}
      {...rest}
    >
      <FontAwesome name={icon} size={size ?? 20} color={color ?? t.palette.text} />
    </Pressable>
  );
}
