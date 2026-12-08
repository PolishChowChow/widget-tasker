import { type ComponentRef, type Ref, useState } from 'react';
import { TextInput, type TextInputProps, View } from 'react-native';
import { useT } from '@/i18n/I18nProvider';
import { useTheme } from '@/theme/ThemeProvider';
import { AppText } from './AppText';
import { IconButton } from './IconButton';

interface TextFieldProps extends Omit<TextInputProps, 'style' | 'secureTextEntry'> {
  /** Shown above the field (a visible label, not only a placeholder) and read by screen readers. */
  label: string;
  /** Under the field, e.g. password rules; replaced by the error when there is one. */
  hint?: string;
  error?: string | null;
  /** A password: hidden, with a button to show it. */
  secret?: boolean;
  /** On the chocolate band (sign-in panel) rather than on the cream background. */
  onSecondary?: boolean;
  ref?: Ref<ComponentRef<typeof TextInput>>;
}

/** Text field with a visible label; the border turns caramel while typing, red on an error. */
export function TextField({ label, hint, error, secret, onSecondary, onFocus, onBlur, ref, ...input }: TextFieldProps) {
  const t = useTheme();
  const p = t.palette;
  const tr = useT();
  const [focused, setFocused] = useState(false);
  const [revealed, setRevealed] = useState(false);

  const fg = onSecondary ? p.onSecondary : p.text;
  const muted = onSecondary ? p.onSecondaryMuted : p.textMuted;
  const outline = error ? p.danger : focused ? p.accent : onSecondary ? p.secondaryRaised : p.border;

  return (
    <View style={{ gap: t.space(1) }}>
      <AppText variant="label" color={fg}>
        {label}
      </AppText>
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          minHeight: t.touch + 4,
          paddingLeft: t.space(4),
          paddingRight: t.space(1),
          backgroundColor: onSecondary ? p.secondaryRaised : p.surface,
          borderWidth: 2,
          borderColor: outline,
          borderRadius: t.radius.md,
        }}
      >
        <TextInput
          ref={ref}
          {...input}
          accessibilityLabel={label}
          accessibilityHint={error ?? hint}
          secureTextEntry={secret && !revealed}
          placeholderTextColor={muted}
          onFocus={(e) => {
            setFocused(true);
            onFocus?.(e);
          }}
          onBlur={(e) => {
            setFocused(false);
            onBlur?.(e);
          }}
          style={{ flex: 1, color: fg, fontSize: t.font.body, paddingVertical: t.space(3), outlineWidth: 0 }}
        />
        {secret ? (
          <IconButton
            icon={revealed ? 'eye-slash' : 'eye'}
            size={18}
            color={muted}
            accessibilityLabel={revealed ? tr.login.hidePassword : tr.login.showPassword}
            onPress={() => setRevealed(!revealed)}
          />
        ) : null}
      </View>
      {error ? (
        <AppText variant="caption" weight="bold" color={onSecondary ? p.onSecondary : p.danger} accessibilityLiveRegion="polite">
          {/* On the dark band red text is hard to read: a warning mark carries the colour instead. */}
          {onSecondary ? `⚠ ${error}` : error}
        </AppText>
      ) : hint ? (
        <AppText variant="caption" color={muted}>
          {hint}
        </AppText>
      ) : null}
    </View>
  );
}
