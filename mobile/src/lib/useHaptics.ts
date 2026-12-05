import * as Haptics from 'expo-haptics';
import { useCallback } from 'react';
import { Platform } from 'react-native';
import { useSettings } from '@/features/settings/SettingsProvider';

export function useHaptics() {
  const { settings } = useSettings();
  return useCallback(
    (kind: 'tap' | 'success' | 'warning' = 'tap') => {
      if (!settings.haptics || Platform.OS === 'web') return;
      if (kind === 'tap') void Haptics.selectionAsync();
      else
        void Haptics.notificationAsync(
          kind === 'success' ? Haptics.NotificationFeedbackType.Success : Haptics.NotificationFeedbackType.Warning,
        );
    },
    [settings.haptics],
  );
}
