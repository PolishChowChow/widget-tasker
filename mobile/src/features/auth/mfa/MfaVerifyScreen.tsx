import FontAwesome from '@expo/vector-icons/FontAwesome';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, View } from 'react-native';
import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { Drizzle } from '@/components/Chocolate';
import { FlowShape, WaveEdge } from '@/components/Flow';
import { Screen } from '@/components/Screen';
import { useT } from '@/i18n/I18nProvider';
import { AppError, getErrorMessage } from '@/lib/errors';
import { useHaptics } from '@/lib/useHaptics';
import { makeStyles } from '@/theme/makeStyles';
import { useTheme } from '@/theme/ThemeProvider';
import { useAuth } from '../AuthProvider';
import { CodeField, type CodeKind, codeProblemText, ErrorText } from './CodeField';

/** Second step of sign-in, shown while the auth provider holds an MFA challenge. */
export function MfaVerifyScreen() {
  const styles = useStyles();
  const { palette: p } = useTheme();
  const tr = useT();
  const haptic = useHaptics();
  const { verifyMfa, cancelMfa } = useAuth();
  const [kind, setKind] = useState<CodeKind>('totp');
  const [code, setCode] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  // Expired or locked: no code can help any more, only signing in again.
  const [finished, setFinished] = useState(false);

  const submit = async () => {
    if (pending || finished) return;
    const problem = codeProblemText(kind, code, tr);
    if (problem) {
      setError(problem);
      return;
    }
    setPending(true);
    setError(null);
    try {
      await verifyMfa(code.trim());
      haptic('success');
    } catch (e) {
      setError(getErrorMessage(e, tr.errors));
      setFinished(e instanceof AppError && (e.code === 'mfaChallengeExpired' || e.code === 'mfaTooManyAttempts'));
      setCode('');
      haptic('warning');
    } finally {
      setPending(false);
    }
  };

  const switchKind = () => {
    setKind(kind === 'totp' ? 'recovery' : 'totp');
    setCode('');
    setError(null);
  };

  return (
    <Screen topColor={p.dominant} edges={['top', 'left', 'right']}>
      {/* Android is edge-to-edge: the window no longer shrinks for the keyboard, so pad on both. */}
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'web' ? undefined : 'padding'}>
        <ScrollView contentContainerStyle={styles.scroll} bounces={false} keyboardShouldPersistTaps="handled">
          <View style={styles.hero}>
            <View style={styles.badge} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
              <FlowShape fill={p.accent} edge={p.accentEdge} depth={5} seed="mfa-badge" amp={3} radius={20} />
              <FontAwesome name="shield" size={34} color={p.onAccent} />
            </View>
            <AppText variant="display" accessibilityRole="header">
              {tr.mfa.verifyTitle}
              <AppText variant="display" color={p.accent}>.</AppText>
            </AppText>
            <AppText variant="heading" weight="regular" muted>
              {kind === 'totp' ? tr.mfa.verifyBody : tr.mfa.verifyRecoveryBody}
            </AppText>
          </View>

          <WaveEdge side="top" color={p.secondary} seed="mfa-panel" amp={10} />
          <View style={styles.panel}>
            <Drizzle lines={3} />
            <AppText variant="title" color={p.onSecondary}>
              {tr.mfa.title}
            </AppText>
            {finished ? null : (
              <CodeField
                kind={kind}
                value={code}
                onChange={(value) => {
                  setCode(value);
                  setError(null);
                }}
                onSubmit={() => void submit()}
                label={kind === 'totp' ? tr.mfa.codeLabel : tr.mfa.recoveryLabel}
                onSecondary
                autoFocus
              />
            )}
            {error ? <ErrorText text={error} onSecondary /> : null}
            {finished ? null : (
              <>
                <Button label={tr.mfa.verify} icon="check" loading={pending} onPress={() => void submit()} />
                <Button
                  label={kind === 'totp' ? tr.mfa.useRecovery : tr.mfa.useApp}
                  variant="ghost"
                  onSecondary
                  disabled={pending}
                  onPress={switchKind}
                />
              </>
            )}
            <Button
              label={tr.mfa.backToSignIn}
              icon="arrow-left"
              variant={finished ? 'accent' : 'outline'}
              onSecondary
              disabled={pending}
              onPress={cancelMfa}
            />
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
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
  badge: {
    width: 72,
    height: 72,
    paddingBottom: 5,
    alignItems: 'center',
    justifyContent: 'center',
    transform: [{ rotate: '-6deg' }],
  },
  panel: {
    backgroundColor: t.palette.secondary,
    overflow: 'hidden',
    padding: t.space(7),
    paddingTop: t.space(4),
    paddingBottom: t.space(10),
    gap: t.space(4),
  },
}));
