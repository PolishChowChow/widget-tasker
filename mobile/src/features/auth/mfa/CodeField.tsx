import { TextInput, View } from 'react-native';
import { AppText } from '@/components/AppText';
import { FlowShape } from '@/components/Flow';
import type { Dictionary } from '@/i18n/pl';
import { useTheme } from '@/theme/ThemeProvider';
import { isRecoveryCode, isTotpCode } from './totp';

export type CodeKind = 'totp' | 'recovery';

/** What is wrong with the code (a key of the validation texts), or null. */
export function validateMfaCode(kind: CodeKind, code: string): 'mfaCodeFormat' | 'recoveryCodeFormat' | null {
  if (kind === 'totp') return isTotpCode(code) ? null : 'mfaCodeFormat';
  return isRecoveryCode(code) ? null : 'recoveryCodeFormat';
}

/** "Either one" fields (turning MFA off): six digits are a TOTP code, anything else a recovery code. */
export const kindOf = (code: string): CodeKind => (/^\d+$/.test(code.trim()) ? 'totp' : 'recovery');

interface CodeFieldProps {
  kind: CodeKind | 'any';
  value: string;
  onChange: (value: string) => void;
  onSubmit: () => void;
  label: string;
  error?: string | null;
  /** On the chocolate band (sign-in panel) rather than on the cream background. */
  onSecondary?: boolean;
  autoFocus?: boolean;
}

/** A one-time code field: big, spaced digits; the system can fill it from the authenticator. */
export function CodeField({ kind, value, onChange, onSubmit, label, error, onSecondary, autoFocus }: CodeFieldProps) {
  const t = useTheme();
  const p = t.palette;
  const digitsOnly = kind === 'totp';

  return (
    <View style={{ gap: t.space(2) }}>
      <TextInput
        value={value}
        onChangeText={(text) => onChange(digitsOnly ? text.replace(/\D/g, '') : text)}
        onSubmitEditing={onSubmit}
        accessibilityLabel={label}
        placeholder={kind === 'recovery' ? 'xxxx-xxxx' : kind === 'any' ? '•••••• / xxxx-xxxx' : '••••••'}
        placeholderTextColor={onSecondary ? p.onSecondaryMuted : p.textMuted}
        keyboardType={digitsOnly ? 'number-pad' : 'default'}
        maxLength={digitsOnly ? 6 : 20}
        autoComplete={digitsOnly ? 'one-time-code' : 'off'}
        textContentType="oneTimeCode"
        autoCapitalize="none"
        autoCorrect={false}
        autoFocus={autoFocus}
        returnKeyType="done"
        style={{
          backgroundColor: onSecondary ? p.secondaryRaised : p.surface,
          color: onSecondary ? p.onSecondary : p.text,
          fontSize: t.font.title,
          fontWeight: '700',
          letterSpacing: digitsOnly ? 8 : 2,
          textAlign: 'center',
          borderWidth: 2,
          borderColor: error ? p.danger : onSecondary ? p.secondaryRaised : p.border,
          borderRadius: t.radius.md,
          paddingHorizontal: t.space(4),
          minHeight: t.touch + 12,
        }}
      />
      {error ? (
        <ErrorText text={error} onSecondary={onSecondary} />
      ) : null}
    </View>
  );
}

export function ErrorText({ text, onSecondary }: { text: string; onSecondary?: boolean }) {
  const t = useTheme();
  const p = t.palette;
  // On the chocolate band red text is hard to read: a red pill with light text instead.
  return onSecondary ? (
    <View accessibilityLiveRegion="polite" accessibilityRole="alert" style={{ paddingVertical: t.space(4), paddingHorizontal: t.space(5) }}>
      <FlowShape fill={p.danger} seed={text} amp={3} radius={12} />
      <AppText variant="label" color={p.onDanger}>
        {text}
      </AppText>
    </View>
  ) : (
    <AppText variant="caption" weight="bold" color={p.danger} accessibilityLiveRegion="polite" accessibilityRole="alert">
      {text}
    </AppText>
  );
}

export const codeProblemText = (kind: CodeKind, code: string, tr: Dictionary) => {
  const problem = validateMfaCode(kind, code);
  return problem ? tr.validation[problem] : null;
};
