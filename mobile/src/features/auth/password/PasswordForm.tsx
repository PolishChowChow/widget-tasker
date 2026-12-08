import { type ComponentRef, useRef, useState } from 'react';
import { Pressable, type TextInput, View } from 'react-native';
import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { TextField } from '@/components/TextField';
import { useT } from '@/i18n/I18nProvider';
import { getErrorMessage } from '@/lib/errors';
import { useHaptics } from '@/lib/useHaptics';
import { useTheme } from '@/theme/ThemeProvider';
import { useAuth } from '../AuthProvider';
import { ErrorText } from '../mfa/CodeField';
import { NAME_MAX, PASSWORD_MAX, PASSWORD_MIN, validateEmail, validatePassword } from './validation';

export type PasswordMode = 'signIn' | 'signUp';

interface PasswordFormProps {
  mode: PasswordMode;
  onModeChange: (mode: PasswordMode) => void;
  onForgotPassword: () => void;
  /** Another sign-in (a provider) is running: wait for it. */
  disabled?: boolean;
  onBusyChange: (busy: boolean) => void;
}

/** Email + password on the sign-in panel: signing in, or creating an account. */
export function PasswordForm({ mode, onModeChange, onForgotPassword, disabled, onBusyChange }: PasswordFormProps) {
  const t = useTheme();
  const p = t.palette;
  const tr = useT();
  const haptic = useHaptics();
  const { signInWithPassword, signUpWithPassword } = useAuth();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [problems, setProblems] = useState<{ email?: string; password?: string }>({});
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const emailRef = useRef<ComponentRef<typeof TextInput>>(null);
  const passwordRef = useRef<ComponentRef<typeof TextInput>>(null);
  const signUp = mode === 'signUp';

  const submit = async () => {
    if (pending || disabled) return;
    const emailProblem = validateEmail(email);
    const passwordProblem = validatePassword(password, mode, email);
    const passwordText =
      passwordProblem === 'passwordTooShort'
        ? tr.validation.passwordTooShort(PASSWORD_MIN)
        : passwordProblem === 'passwordTooLong'
          ? tr.validation.passwordTooLong(PASSWORD_MAX)
          : passwordProblem
            ? tr.validation[passwordProblem]
            : undefined;
    setProblems({ email: emailProblem ? tr.validation[emailProblem] : undefined, password: passwordText });
    setError(null);
    if (emailProblem || passwordProblem) {
      haptic('warning');
      return;
    }
    setPending(true);
    onBusyChange(true);
    try {
      if (signUp) await signUpWithPassword({ name, email, password });
      else await signInWithPassword({ email, password });
      haptic('success');
    } catch (e) {
      setError(getErrorMessage(e, tr.errors, tr.errors.signInFailed));
      // A wrong password is typed again from scratch; the email stays.
      setPassword('');
      haptic('warning');
    } finally {
      setPending(false);
      onBusyChange(false);
    }
  };

  const switchMode = () => {
    onModeChange(signUp ? 'signIn' : 'signUp');
    setProblems({});
    setError(null);
  };

  const link = (label: string, onPress: () => void) => (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      disabled={pending}
      hitSlop={8}
      style={{ minHeight: t.touch, justifyContent: 'center' }}
    >
      <AppText variant="label" color={p.accent} style={{ textDecorationLine: 'underline' }}>
        {label}
      </AppText>
    </Pressable>
  );

  return (
    <View style={{ gap: t.space(3) }}>
      {signUp ? (
        <TextField
          label={tr.login.nameLabel}
          value={name}
          onChangeText={setName}
          autoComplete="name"
          textContentType="name"
          maxLength={NAME_MAX}
          returnKeyType="next"
          submitBehavior="submit"
          onSubmitEditing={() => emailRef.current?.focus()}
          onSecondary
        />
      ) : null}
      <TextField
        ref={emailRef}
        label={tr.login.emailLabel}
        value={email}
        onChangeText={(value) => {
          setEmail(value);
          setProblems((current) => ({ ...current, email: undefined }));
        }}
        placeholder={tr.login.emailPlaceholder}
        keyboardType="email-address"
        autoComplete="email"
        textContentType={signUp ? 'username' : 'emailAddress'}
        autoCapitalize="none"
        autoCorrect={false}
        returnKeyType="next"
        submitBehavior="submit"
        onSubmitEditing={() => passwordRef.current?.focus()}
        error={problems.email}
        onSecondary
      />
      <TextField
        ref={passwordRef}
        label={tr.login.passwordLabel}
        value={password}
        onChangeText={(value) => {
          setPassword(value);
          setProblems((current) => ({ ...current, password: undefined }));
        }}
        secret
        // Lets password managers offer to save / generate a password on sign-up.
        autoComplete={signUp ? 'new-password' : 'current-password'}
        textContentType={signUp ? 'newPassword' : 'password'}
        autoCapitalize="none"
        autoCorrect={false}
        maxLength={PASSWORD_MAX + 1}
        returnKeyType="go"
        onSubmitEditing={() => void submit()}
        hint={signUp ? tr.login.passwordHint(PASSWORD_MIN) : undefined}
        error={problems.password}
        onSecondary
      />
      {error ? <ErrorText text={error} onSecondary /> : null}
      <Button
        label={signUp ? tr.login.signUp : tr.login.signIn}
        icon={signUp ? 'user-plus' : 'sign-in'}
        loading={pending}
        disabled={disabled}
        onPress={() => void submit()}
      />
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', columnGap: t.space(4) }}>
        {link(signUp ? tr.login.toSignIn : tr.login.toSignUp, switchMode)}
        {signUp ? null : link(tr.login.forgotPassword, onForgotPassword)}
      </View>
    </View>
  );
}
