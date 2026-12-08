import { useRouter } from 'expo-router';
import { ScrollView, View } from 'react-native';
import { AppText } from '@/components/AppText';
import { Drizzle } from '@/components/Chocolate';
import { WaveEdge } from '@/components/Flow';
import { Button } from '@/components/Button';
import { IconButton } from '@/components/IconButton';
import { Screen } from '@/components/Screen';
import { SegmentedControl } from '@/components/SegmentedControl';
import { SwitchRow } from '@/components/SwitchRow';
import { env } from '@/config/env';
import { useAuth } from '@/features/auth/AuthProvider';
import { MfaSection } from '@/features/auth/mfa/MfaSection';
import { useT } from '@/i18n/I18nProvider';
import { useTheme } from '@/theme/ThemeProvider';
import { LanguagePicker } from './LanguagePicker';
import { LinkedAccounts } from './LinkedAccounts';
import { PasswordRecoveryForm } from './PasswordRecoveryForm';
import { Section } from './Section';
import { useSettings } from './SettingsProvider';
import type { TextScale } from './settings';
import { ThemePicker } from './ThemePicker';
import { WidgetSection } from './WidgetSection';

export function SettingsScreen() {
  const t = useTheme();
  const p = t.palette;
  const tr = useT();
  const router = useRouter();
  const { settings, update } = useSettings();
  const { session, signOut } = useAuth();

  return (
    <Screen topColor={p.secondary}>
      <View
        style={{
          backgroundColor: p.secondary,
          flexDirection: 'row',
          alignItems: 'center',
          gap: t.space(2),
          paddingHorizontal: t.space(2),
          paddingBottom: t.space(1),
          overflow: 'hidden',
        }}
      >
        <Drizzle lines={1} />
        <IconButton
          icon="arrow-left"
          accessibilityLabel={tr.common.back}
          color={p.onSecondary}
          onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))}
        />
        <AppText variant="title" color={p.onSecondary} accessibilityRole="header">
          {tr.settings.title}
        </AppText>
      </View>
      <WaveEdge side="bottom" color={p.secondary} rim={p.accent} seed="settings-header" amp={6} />

      <ScrollView contentContainerStyle={{ padding: t.space(4), gap: t.space(4) }}>
        <Section title={tr.settings.appearance} description={tr.settings.appearanceDescription}>
          <ThemePicker />
        </Section>

        <Section title={tr.settings.language} description={tr.settings.languageDescription}>
          <LanguagePicker />
        </Section>

        <Section title={tr.settings.accessibility}>
          <View style={{ gap: t.space(2) }}>
            <AppText variant="label">{tr.settings.textSize}</AppText>
            <SegmentedControl<TextScale>
              accessibilityLabel={tr.settings.textSize}
              value={settings.textScale}
              onChange={(textScale) => update({ textScale })}
              options={[
                { value: 1, label: 'A', accessibilityLabel: tr.settings.textNormal },
                { value: 1.15, label: 'A+', accessibilityLabel: tr.settings.textLarge },
                { value: 1.3, label: 'A++', accessibilityLabel: tr.settings.textLargest },
              ]}
            />
          </View>
          <SwitchRow
            label={tr.settings.reduceMotion}
            description={tr.settings.reduceMotionDescription}
            value={settings.reduceMotion}
            onChange={(reduceMotion) => update({ reduceMotion })}
          />
          <SwitchRow
            label={tr.settings.haptics}
            description={tr.settings.hapticsDescription}
            value={settings.haptics}
            onChange={(haptics) => update({ haptics })}
          />
        </Section>

        <WidgetSection />

        <Section title={tr.settings.linkedAccounts} description={tr.settings.linkedAccountsDescription}>
          <LinkedAccounts />
        </Section>

        {env.mfa ? <MfaSection /> : null}

        <Section title={tr.settings.recovery} description={tr.settings.recoveryDescription}>
          <PasswordRecoveryForm />
        </Section>

        <Section title={tr.settings.account} description={session ? tr.settings.signedInAs(session.user.name) : undefined}>
          <Button label={tr.menu.signOut} icon="sign-out" variant="danger" onPress={() => void signOut()} />
        </Section>
      </ScrollView>
    </Screen>
  );
}
