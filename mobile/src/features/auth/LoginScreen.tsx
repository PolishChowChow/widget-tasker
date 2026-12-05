import { useState } from 'react';
import { ScrollView, View } from 'react-native';
import { AppText } from '@/components/AppText';
import { Drizzle } from '@/components/Chocolate';
import { Screen } from '@/components/Screen';
import { env } from '@/config/env';
import { getErrorMessage } from '@/lib/errors';
import { useHaptics } from '@/lib/useHaptics';
import { makeStyles } from '@/theme/makeStyles';
import { useT } from '@/i18n/I18nProvider';
import { useTheme } from '@/theme/ThemeProvider';
import { useAuth } from './AuthProvider';
import { ProviderButton } from './ProviderButton';
import { PROVIDER_ORDER } from './providers';
import type { ProviderId } from './types';

export function LoginScreen() {
  const styles = useStyles();
  const { palette: p } = useTheme();
  const tr = useT();
  const { signIn } = useAuth();
  const haptic = useHaptics();
  const [pending, setPending] = useState<ProviderId | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleSignIn = async (provider: ProviderId) => {
    setError(null);
    setPending(provider);
    try {
      const signedIn = await signIn(provider);
      if (signedIn) haptic('success');
    } catch (e) {
      setError(getErrorMessage(e, tr.errors, tr.errors.signInFailed));
      haptic('warning');
    } finally {
      setPending(null);
    }
  };

  return (
    <Screen topColor={p.dominant} edges={['top', 'left', 'right']}>
      <ScrollView contentContainerStyle={styles.scroll} bounces={false}>
        {/* 60%: dominant */}
        <View style={styles.hero}>
          <View style={styles.logo} accessible accessibilityLabel="Widget Tasker">
            <AppText variant="title" color={p.onAccent}>
              ✓
            </AppText>
          </View>
          <AppText variant="display" accessibilityRole="header">
            {tr.login.heroLine1}
            {'\n'}
            {tr.login.heroLine2}
            <AppText variant="display" color={p.accent}>.</AppText>
          </AppText>
          <AppText variant="heading" weight="regular" muted>
            {tr.login.heroSubtitle}
          </AppText>
        </View>

        {/* 30%: secondary panel, 10%: accent tiles */}
        <View style={styles.panel}>
          <Drizzle lines={3} />
          <AppText variant="title" color={p.onSecondary}>
            {tr.login.title}
          </AppText>
          <View style={{ gap: 12 }}>
            {PROVIDER_ORDER.map((provider) => (
              <ProviderButton
                key={provider}
                provider={provider}
                loading={pending === provider}
                disabled={pending != null}
                onPress={() => handleSignIn(provider)}
              />
            ))}
          </View>
          {error ? (
            <View accessibilityLiveRegion="polite" accessibilityRole="alert" style={styles.error}>
              <AppText variant="label" color={p.onDanger}>
                {error}
              </AppText>
            </View>
          ) : null}
          <AppText variant="caption" color={p.onSecondaryMuted}>
            {tr.login.linkLater}
          </AppText>
          {env.authMode === 'mock' ? (
            <AppText variant="caption" color={p.onSecondaryMuted}>
              {tr.login.demoNote}
            </AppText>
          ) : null}
        </View>
      </ScrollView>
    </Screen>
  );
}

const useStyles = makeStyles((t) => ({
  scroll: { flexGrow: 1 },
  hero: {
    flexGrow: 1,
    justifyContent: 'center',
    gap: t.space(4),
    paddingHorizontal: t.space(7),
    paddingVertical: t.space(10),
  },
  logo: {
    width: 64,
    height: 64,
    borderRadius: 20,
    backgroundColor: t.palette.accent,
    borderBottomWidth: 5,
    borderBottomColor: t.palette.accentEdge,
    alignItems: 'center',
    justifyContent: 'center',
    transform: [{ rotate: '-6deg' }],
  },
  panel: {
    backgroundColor: t.palette.secondary,
    borderTopLeftRadius: t.radius.xl + 8,
    borderTopRightRadius: t.radius.xl + 8,
    overflow: 'hidden',
    padding: t.space(7),
    paddingBottom: t.space(10),
    gap: t.space(5),
  },
  error: {
    backgroundColor: t.palette.danger,
    borderRadius: t.radius.md,
    padding: t.space(3),
  },
}));
