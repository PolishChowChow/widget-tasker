import FontAwesome from '@expo/vector-icons/FontAwesome';
import { useState } from 'react';
import { View } from 'react-native';
import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { useAuth } from '@/features/auth/AuthProvider';
import { PROVIDER_ORDER, PROVIDERS } from '@/features/auth/providers';
import type { ProviderId } from '@/features/auth/types';
import { getErrorMessage } from '@/lib/errors';
import { useT } from '@/i18n/I18nProvider';
import { useTheme } from '@/theme/ThemeProvider';

export function LinkedAccounts() {
  const t = useTheme();
  const p = t.palette;
  const tr = useT();
  const { session, linkAccount, unlinkAccount } = useAuth();
  const [pending, setPending] = useState<ProviderId | null>(null);
  const [message, setMessage] = useState<{ text: string; error: boolean } | null>(null);
  if (!session) return null;

  const run = async (provider: ProviderId, action: 'link' | 'unlink') => {
    setPending(provider);
    setMessage(null);
    try {
      if (action === 'link') {
        if (await linkAccount(provider)) setMessage({ text: tr.linkedAccounts.linked(PROVIDERS[provider].label), error: false });
      } else {
        await unlinkAccount(provider);
        setMessage({ text: tr.linkedAccounts.unlinked(PROVIDERS[provider].label), error: false });
      }
    } catch (e) {
      setMessage({ text: getErrorMessage(e, tr.errors), error: true });
    } finally {
      setPending(null);
    }
  };

  return (
    <View style={{ gap: t.space(3) }}>
      {PROVIDER_ORDER.map((provider) => {
        const config = PROVIDERS[provider];
        const linked = session.linkedProviders.includes(provider);
        const onlyOne = linked && session.linkedProviders.length === 1;
        return (
          <View key={provider} style={{ flexDirection: 'row', alignItems: 'center', gap: t.space(3), flexWrap: 'wrap' }}>
            <View
              style={{
                width: 40,
                height: 40,
                borderRadius: 12,
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: linked ? p.accent : p.accentSoft,
              }}
            >
              <FontAwesome name={config.icon} size={20} color={linked ? p.onAccent : p.text} />
            </View>
            <View style={{ flex: 1, minWidth: 120 }}>
              <AppText variant="label">{config.label}</AppText>
              <AppText variant="caption" muted>
                {linked ? tr.linkedAccounts.connected : tr.linkedAccounts.notConnected}
              </AppText>
            </View>
            {linked ? (
              <Button
                label={tr.linkedAccounts.unlink}
                variant="outline"
                disabled={onlyOne || pending != null}
                loading={pending === provider}
                accessibilityHint={onlyOne ? tr.linkedAccounts.onlyMethodHint : undefined}
                onPress={() => run(provider, 'unlink')}
              />
            ) : (
              <Button
                label={tr.linkedAccounts.link}
                icon="link"
                disabled={pending != null}
                loading={pending === provider}
                onPress={() => run(provider, 'link')}
              />
            )}
          </View>
        );
      })}
      {message ? (
        <AppText variant="caption" weight="bold" color={message.error ? p.danger : p.text} accessibilityLiveRegion="polite">
          {message.text}
        </AppText>
      ) : null}
    </View>
  );
}
