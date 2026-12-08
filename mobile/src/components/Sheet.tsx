import { type ReactNode } from 'react';
import { KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useT } from '@/i18n/I18nProvider';
import { useTheme } from '@/theme/ThemeProvider';
import { AppText } from './AppText';
import { Drizzle } from './Chocolate';
import { WaveEdge } from './Flow';
import { IconButton } from './IconButton';

interface SheetProps {
  visible: boolean;
  title: string;
  onClose: () => void;
  children: ReactNode;
}

/** Bottom sheet modal: dark (secondary) header with flowing edges, content on the dominant colour. */
export function Sheet({ visible, title, onClose, children }: SheetProps) {
  const t = useTheme();
  const p = t.palette;
  const insets = useSafeAreaInsets();
  const tr = useT();

  return (
    <Modal
      visible={visible}
      transparent
      animationType={t.reduceMotion ? 'none' : 'slide'}
      onRequestClose={onClose}
      statusBarTranslucent
    >
      {/* Android is edge-to-edge: the window no longer shrinks for the keyboard, so pad on both. */}
      <KeyboardAvoidingView
        behavior={Platform.OS === 'web' ? undefined : 'padding'}
        style={{ flex: 1, justifyContent: 'flex-end' }}
      >
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={tr.common.closeDialog}
          onPress={onClose}
          style={{ position: 'absolute', top: 0, bottom: 0, left: 0, right: 0, backgroundColor: p.overlay }}
        />
        <View accessibilityViewIsModal style={{ maxHeight: '90%', width: '100%', maxWidth: 640, alignSelf: 'center' }}>
          <WaveEdge side="top" color={p.secondary} seed={`sheet-top-${title}`} amp={7} />
          <View
            style={{
              backgroundColor: p.secondary,
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
              paddingLeft: t.space(6),
              paddingRight: t.space(2),
              paddingVertical: t.space(1),
              overflow: 'hidden',
            }}
          >
            <Drizzle lines={1} />
            <AppText variant="title" color={p.onSecondary} accessibilityRole="header">
              {title}
            </AppText>
            <IconButton icon="close" accessibilityLabel={tr.common.close} color={p.onSecondary} onPress={onClose} />
          </View>
          <WaveEdge side="bottom" color={p.secondary} rim={p.accent} backdrop={p.dominant} seed={`sheet-${title}`} amp={6} />
          <ScrollView
            style={{ backgroundColor: p.dominant, flexShrink: 1 }}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={{ padding: t.space(6), paddingBottom: t.space(6) + insets.bottom, gap: t.space(4) }}
          >
            {children}
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}
