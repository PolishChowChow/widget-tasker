import FontAwesome from '@expo/vector-icons/FontAwesome';
import { ActivityIndicator, Pressable, View } from 'react-native';
import { AppText } from '@/components/AppText';
import { useT } from '@/i18n/I18nProvider';
import { useTheme } from '@/theme/ThemeProvider';
import { PROVIDERS } from './providers';
import type { ProviderId } from './types';

interface ProviderButtonProps {
  provider: ProviderId;
  onPress: () => void;
  loading?: boolean;
  disabled?: boolean;
}

export function ProviderButton({ provider, onPress, loading, disabled }: ProviderButtonProps) {
  const t = useTheme();
  const p = t.palette;
  const config = PROVIDERS[provider];
  const tr = useT();
  const label = tr.login.signInWith(config.label);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: !!disabled, busy: !!loading }}
      disabled={disabled || loading}
      onPress={onPress}
      style={({ pressed }) => ({
        minHeight: 56,
        borderRadius: t.radius.lg,
        backgroundColor: pressed ? p.accentPressed : p.secondaryRaised,
        borderWidth: 2,
        borderColor: pressed ? p.accent : p.secondaryRaised,
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: t.space(4),
        gap: t.space(4),
        opacity: disabled && !loading ? 0.5 : 1,
        transform: [{ scale: pressed && !t.reduceMotion ? 0.98 : 1 }],
      })}
    >
      {({ pressed }) => (
        <>
          <View
            style={{
              width: 36,
              height: 36,
              borderRadius: 12,
              backgroundColor: p.accent,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <FontAwesome name={config.icon} size={20} color={p.onAccent} />
          </View>
          <AppText variant="heading" color={pressed ? p.onAccent : p.onSecondary} style={{ flex: 1 }}>
            {label}
          </AppText>
          {loading ? (
            <ActivityIndicator color={p.accent} />
          ) : (
            <FontAwesome name="arrow-right" size={16} color={pressed ? p.onAccent : p.onSecondaryMuted} />
          )}
        </>
      )}
    </Pressable>
  );
}
