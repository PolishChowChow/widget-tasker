import { useRouter } from 'expo-router';
import { View } from 'react-native';
import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { Sheet } from '@/components/Sheet';
import { useAuth } from '@/features/auth/AuthProvider';
import { LanguagePicker } from '@/features/settings/LanguagePicker';
import { ThemePicker } from '@/features/settings/ThemePicker';
import { useT } from '@/i18n/I18nProvider';
import { useTheme } from '@/theme/ThemeProvider';

interface AppMenuModalProps {
  visible: boolean;
  onClose: () => void;
}

export function AppMenuModal({ visible, onClose }: AppMenuModalProps) {
  const t = useTheme();
  const tr = useT();
  const router = useRouter();
  const { session, signOut } = useAuth();

  return (
    <Sheet visible={visible} title={tr.menu.title} onClose={onClose}>
      {session ? (
        <AppText muted>
          {tr.menu.signedInAs} <AppText weight="bold">{session.user.name}</AppText>
        </AppText>
      ) : null}

      <View style={{ gap: t.space(3) }}>
        <AppText variant="heading" accessibilityRole="header">
          {tr.menu.theme}
        </AppText>
        <ThemePicker />
      </View>

      <View style={{ gap: t.space(3) }}>
        <AppText variant="heading" accessibilityRole="header">
          {tr.menu.language}
        </AppText>
        <LanguagePicker />
      </View>

      <View style={{ gap: t.space(3), marginTop: t.space(2) }}>
        <Button
          label={tr.menu.settings}
          icon="cog"
          variant="secondary"
          onPress={() => {
            onClose();
            router.push('/settings');
          }}
        />
        <Button
          label={tr.menu.signOut}
          icon="sign-out"
          variant="danger"
          onPress={() => {
            onClose();
            void signOut();
          }}
        />
      </View>
    </Sheet>
  );
}
