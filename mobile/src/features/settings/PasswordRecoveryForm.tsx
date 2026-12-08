import { useState } from 'react';
import { TextInput, View } from 'react-native';
import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { FlowShape } from '@/components/Flow';
import { SegmentedControl } from '@/components/SegmentedControl';
import { useT } from '@/i18n/I18nProvider';
import { useTheme } from '@/theme/ThemeProvider';

type Channel = 'email' | 'phone';

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE = /^\+?[0-9]{9,15}$/;

export type RecoveryProblem = 'emailRequired' | 'phoneRequired' | 'emailInvalid' | 'phoneInvalid';

/** What is wrong with the contact (a key of the validation texts), or null. */
export function validateRecoveryContact(channel: Channel, raw: string): RecoveryProblem | null {
  const value = channel === 'phone' ? raw.replace(/[\s-]/g, '') : raw.trim();
  if (!value) return channel === 'email' ? 'emailRequired' : 'phoneRequired';
  if (channel === 'email' && !EMAIL.test(value)) return 'emailInvalid';
  if (channel === 'phone' && !PHONE.test(value)) return 'phoneInvalid';
  return null;
}

/**
 * Frontend only: the backend has no recovery endpoint yet, so submitting
 * validates the input and tells the user the feature is coming.
 */
export function PasswordRecoveryForm() {
  const t = useTheme();
  const p = t.palette;
  const tr = useT();
  const [channel, setChannel] = useState<Channel>('email');
  const [contact, setContact] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);

  const submit = () => {
    const problem = validateRecoveryContact(channel, contact);
    setError(problem ? tr.validation[problem] : null);
    setSubmitted(!problem);
  };

  return (
    <View style={{ gap: t.space(3) }}>
      <SegmentedControl
        accessibilityLabel={tr.recovery.channel}
        value={channel}
        onChange={(value) => {
          setChannel(value);
          setContact('');
          setError(null);
          setSubmitted(false);
        }}
        options={[
          { value: 'email', label: tr.recovery.email },
          { value: 'phone', label: tr.recovery.phone },
        ]}
      />
      <TextInput
        value={contact}
        onChangeText={(value) => {
          setContact(value);
          setError(null);
          setSubmitted(false);
        }}
        onSubmitEditing={submit}
        placeholder={channel === 'email' ? tr.recovery.emailPlaceholder : tr.recovery.phonePlaceholder}
        placeholderTextColor={p.textMuted}
        accessibilityLabel={channel === 'email' ? tr.recovery.emailLabel : tr.recovery.phoneLabel}
        keyboardType={channel === 'email' ? 'email-address' : 'phone-pad'}
        autoComplete={channel === 'email' ? 'email' : 'tel'}
        autoCapitalize="none"
        style={{
          backgroundColor: p.dominant,
          color: p.text,
          fontSize: t.font.body,
          borderWidth: 2,
          borderColor: error ? p.danger : p.border,
          borderRadius: t.radius.md,
          paddingHorizontal: t.space(4),
          minHeight: t.touch + 4,
        }}
      />
      {error ? (
        <AppText variant="caption" weight="bold" color={p.danger} accessibilityLiveRegion="polite">
          {error}
        </AppText>
      ) : null}
      <Button label={channel === 'email' ? tr.recovery.sendLink : tr.recovery.sendSms} icon="paper-plane" onPress={submit} />
      {submitted ? (
        <View
          accessibilityLiveRegion="polite"
          style={{ paddingVertical: t.space(4), paddingHorizontal: t.space(5) }}
        >
          <FlowShape fill={p.accentSoft} edge={p.accent} seed="recovery-soon" amp={3} />
          <AppText variant="label">{tr.recovery.soonTitle}</AppText>
          <AppText variant="caption" muted>
            {tr.recovery.soonBody}
          </AppText>
        </View>
      ) : null}
    </View>
  );
}
