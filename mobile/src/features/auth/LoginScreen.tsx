import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, View } from 'react-native';
import { AppText } from '@/components/AppText';
import { Drizzle } from '@/components/Chocolate';
import { FlowShape, WaveEdge, WavyRule } from '@/components/Flow';
import { Screen } from '@/components/Screen';
import { Sheet } from '@/components/Sheet';
import { env } from '@/config/env';
import { PasswordRecoveryForm } from '@/features/settings/PasswordRecoveryForm';
import { useT } from '@/i18n/I18nProvider';
import { getErrorMessage } from '@/lib/errors';
import { useHaptics } from '@/lib/useHaptics';
import { makeStyles } from '@/theme/makeStyles';
import { useTheme } from '@/theme/ThemeProvider';
import { useAuth } from './AuthProvider';
import { ErrorText } from './mfa/CodeField';
import { PasswordForm, type PasswordMode } from './password/PasswordForm';
import { ProviderButton } from './ProviderButton';
import { PROVIDER_ORDER } from './providers';
import type { ProviderId } from './types';

export function LoginScreen() {
  const styles = useStyles();
  const { palette: p } = useTheme();
  const tr = useT();
  const { signIn } = useAuth();
  const haptic = useHaptics();
  const [mode, setMode] = useState<PasswordMode>('signIn');
  const [pending, setPending] = useState<ProviderId | 'password' | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [forgotOpen, setForgotOpen] = useState(false);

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
      {/* Android is edge-to-edge: the window no longer shrinks for the keyboard, so pad on both. */}
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'web' ? undefined : 'padding'}>
        <ScrollView contentContainerStyle={styles.scroll} bounces={false} keyboardShouldPersistTaps="handled">
          {/* 60%: dominant */}
          <View style={styles.hero}>
            <View style={styles.logo} accessible accessibilityLabel="Widget Tasker">
              <FlowShape fill={p.accent} edge={p.accentEdge} depth={5} seed="logo" amp={3} radius={20} />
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

          {/* 30%: secondary panel rising in a wave, 10%: accent */}
          <WaveEdge side="top" color={p.secondary} seed="login-panel" amp={10} />
          <View style={styles.panel}>
            <Drizzle lines={3} />
            <AppText variant="title" color={p.onSecondary} accessibilityRole="header">
              {mode === 'signUp' ? tr.login.signUpTitle : tr.login.title}
            </AppText>

            <PasswordForm
              mode={mode}
              onModeChange={setMode}
              onForgotPassword={() => setForgotOpen(true)}
              disabled={pending != null && pending !== 'password'}
              onBusyChange={(busy) => setPending(busy ? 'password' : null)}
            />

            <View style={styles.divider}>
              <WavyRule color={p.onSecondaryMuted} seed="or-left" />
              <AppText variant="label" color={p.onSecondaryMuted}>
                {tr.login.or}
              </AppText>
              <WavyRule color={p.onSecondaryMuted} seed="or-right" />
            </View>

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
            {error ? <ErrorText text={error} onSecondary /> : null}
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
      </KeyboardAvoidingView>

      {forgotOpen ? (
        <Sheet visible title={tr.settings.recovery} onClose={() => setForgotOpen(false)}>
          <AppText muted>{tr.settings.recoveryDescription}</AppText>
          <PasswordRecoveryForm />
        </Sheet>
      ) : null}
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
    paddingVertical: t.space(8),
  },
  logo: {
    width: 64,
    height: 64,
    alignItems: 'center',
    justifyContent: 'center',
    paddingBottom: 5,
    transform: [{ rotate: '-6deg' }],
  },
  panel: {
    backgroundColor: t.palette.secondary,
    overflow: 'hidden',
    padding: t.space(7),
    paddingTop: t.space(4),
    paddingBottom: t.space(10),
    gap: t.space(5),
  },
  divider: { flexDirection: 'row', alignItems: 'center', gap: t.space(3) },
}));
