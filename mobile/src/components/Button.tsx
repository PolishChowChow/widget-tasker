import FontAwesome from '@expo/vector-icons/FontAwesome';
import { ActivityIndicator, Pressable, type PressableProps, type StyleProp, View, type ViewStyle } from 'react-native';
import { useTheme } from '@/theme/ThemeProvider';
import { AppText } from './AppText';
import { Grooves } from './Chocolate';

export type ButtonVariant = 'accent' | 'secondary' | 'outline' | 'danger' | 'ghost';

interface ButtonProps extends Omit<PressableProps, 'style' | 'children'> {
  label: string;
  variant?: ButtonVariant;
  icon?: React.ComponentProps<typeof FontAwesome>['name'];
  loading?: boolean;
  /** Use on the secondary (dark) band: outline/ghost switch to light colours. */
  onSecondary?: boolean;
  style?: StyleProp<ViewStyle>;
}

export function Button({
  label,
  variant = 'accent',
  icon,
  loading,
  disabled,
  onSecondary,
  style,
  ...rest
}: ButtonProps) {
  const t = useTheme();
  const p = t.palette;
  const fg = onSecondary ? p.onSecondary : p.text;

  // edge: accent and secondary buttons are chocolate pieces with a darker bottom edge.
  const look: Record<ButtonVariant, { bg: string; pressed: string; fg: string; border: string; edge?: string }> = {
    accent: { bg: p.accent, pressed: p.accentPressed, fg: p.onAccent, border: p.accent, edge: p.accentEdge },
    secondary: { bg: p.secondary, pressed: p.secondaryRaised, fg: p.onSecondary, border: p.secondary, edge: 'rgba(0, 0, 0, 0.45)' },
    outline: { bg: 'transparent', pressed: p.accentSoft, fg, border: onSecondary ? p.onSecondaryMuted : p.text },
    danger: { bg: 'transparent', pressed: p.accentSoft, fg: p.danger, border: p.danger },
    ghost: { bg: 'transparent', pressed: onSecondary ? p.secondaryRaised : p.accentSoft, fg, border: 'transparent' },
  };
  const c = look[variant];
  const isDisabled = disabled || loading;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: !!isDisabled, busy: !!loading }}
      disabled={isDisabled}
      style={({ pressed }) => [
        {
          minHeight: t.touch,
          paddingHorizontal: t.space(5),
          borderRadius: t.radius.pill,
          borderWidth: 2,
          borderColor: c.border,
          backgroundColor: pressed ? c.pressed : c.bg,
          overflow: 'hidden',
          // Pressing pushes the piece in: the edge gets thinner, the height stays the same.
          ...(c.edge ? { borderBottomColor: c.edge, borderBottomWidth: pressed ? 2 : 5, marginTop: pressed ? 3 : 0 } : null),
          alignItems: 'center',
          justifyContent: 'center',
          opacity: isDisabled ? 0.5 : 1,
          transform: [{ scale: pressed && !t.reduceMotion ? 0.97 : 1 }],
        },
        style,
      ]}
      {...rest}
    >
      {c.edge && !isDisabled ? (
        <>
          <Grooves edge="left" radii={[13]} tone={{ dark: c.edge, light: 'rgba(255, 255, 255, 0.28)' }} />
          <Grooves edge="right" radii={[13]} tone={{ dark: c.edge, light: 'rgba(255, 255, 255, 0.28)' }} />
        </>
      ) : null}
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: t.space(2) }}>
        {loading ? (
          <ActivityIndicator color={c.fg} />
        ) : icon ? (
          <FontAwesome name={icon} size={t.font.label + 2} color={c.fg} />
        ) : null}
        <AppText variant="label" color={c.fg} weight="heavy">
          {label}
        </AppText>
      </View>
    </Pressable>
  );
}
