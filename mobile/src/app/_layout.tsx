import { Stack } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import { ActivityIndicator, View } from 'react-native';
import { AppProviders } from '@/AppProviders';
import { useAuth } from '@/features/auth/AuthProvider';
import { useSettings } from '@/features/settings/SettingsProvider';
import { useTheme } from '@/theme/ThemeProvider';
import { usePersistTasks } from '@/features/tasks/usePersistTasks';
import { useWidgetSync } from '@/widget/useWidgetSync';

// Closes the OAuth popup on web after the provider redirects back.
WebBrowser.maybeCompleteAuthSession();

export default function RootLayout() {
  return (
    <AppProviders>
      <RootNavigator />
    </AppProviders>
  );
}

/**
 * no-auth: login, then mfa while a second factor is due. auth: tasks + settings.
 * Stack.Protected renders only the screens whose guard is true and redirects away from the rest.
 */
function RootNavigator() {
  const { isAuthenticated, isReady, mfaChallenge } = useAuth();
  const { isReady: settingsReady } = useSettings();
  const t = useTheme();
  usePersistTasks();
  useWidgetSync();

  if (!isReady || !settingsReady) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: t.palette.dominant }}>
        <ActivityIndicator size="large" color={t.palette.accent} />
      </View>
    );
  }

  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: t.palette.dominant },
        animation: t.reduceMotion ? 'none' : 'default',
      }}
    >
      <Stack.Protected guard={!isAuthenticated && !mfaChallenge}>
        <Stack.Screen name="login" />
      </Stack.Protected>
      <Stack.Protected guard={!isAuthenticated && mfaChallenge != null}>
        <Stack.Screen name="mfa" />
      </Stack.Protected>
      <Stack.Protected guard={isAuthenticated}>
        <Stack.Screen name="index" />
        <Stack.Screen name="settings" />
        <Stack.Screen name="add" options={{ presentation: 'modal' }} />
      </Stack.Protected>
    </Stack>
  );
}
