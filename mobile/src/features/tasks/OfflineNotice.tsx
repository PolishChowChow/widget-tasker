import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { View } from 'react-native';
import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { FlowShape } from '@/components/Flow';
import { useT } from '@/i18n/I18nProvider';
import { useTheme } from '@/theme/ThemeProvider';

/** No list to show and no connection: the API is reached over Tailscale. */
export function OfflineNotice({ onRetry, retrying }: { onRetry: () => void; retrying?: boolean }) {
  const t = useTheme();
  const p = t.palette;
  const tr = useT();

  return (
    <View
      accessibilityRole="alert"
      style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: t.space(3), padding: t.space(6) }}
    >
      <View
        style={{
          width: 88,
          height: 88,
          borderRadius: 44,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: p.secondary,
          borderBottomWidth: 5,
          borderBottomColor: p.secondaryRaised,
          marginBottom: t.space(1),
        }}
      >
        <MaterialCommunityIcons name="wifi-off" size={42} color={p.accent} accessibilityElementsHidden importantForAccessibility="no" />
      </View>
      <AppText variant="title" accessibilityRole="header" style={{ textAlign: 'center' }}>
        {tr.offline.title}
      </AppText>
      <AppText muted style={{ textAlign: 'center', maxWidth: 420 }}>
        {tr.offline.body}
      </AppText>
      <Button label={tr.common.retry} icon="refresh" loading={retrying} onPress={onRetry} style={{ marginTop: t.space(2) }} />
    </View>
  );
}

/** Above a list shown from the device: refreshing failed. */
export function StaleListBanner({ message, offline, onRetry }: { message: string; offline: boolean; onRetry: () => void }) {
  const t = useTheme();
  const p = t.palette;
  const tr = useT();

  return (
    <View
      accessibilityRole="alert"
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: t.space(3),
        paddingVertical: t.space(4),
        paddingHorizontal: t.space(5),
        marginBottom: t.space(1),
      }}
    >
      <FlowShape fill={p.accentSoft} stroke={p.accent} seed="stale-banner" amp={4} />
      <MaterialCommunityIcons
        name={offline ? 'wifi-off' : 'alert-circle-outline'}
        size={24}
        color={p.text}
        accessibilityElementsHidden
        importantForAccessibility="no"
      />
      <AppText variant="caption" weight="bold" style={{ flex: 1 }}>
        {message}
      </AppText>
      <Button label={tr.common.refresh} icon="refresh" variant="outline" onPress={onRetry} />
    </View>
  );
}
