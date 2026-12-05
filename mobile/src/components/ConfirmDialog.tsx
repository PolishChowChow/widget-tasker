import { View } from 'react-native';
import { useT } from '@/i18n/I18nProvider';
import { useTheme } from '@/theme/ThemeProvider';
import { AppText } from './AppText';
import { Button } from './Button';
import { Sheet } from './Sheet';

interface ConfirmDialogProps {
  visible: boolean;
  title: string;
  message: string;
  confirmLabel: string;
  destructive?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

// Own dialog instead of Alert.alert, which does nothing on web.
export function ConfirmDialog({ visible, title, message, confirmLabel, destructive, onConfirm, onCancel }: ConfirmDialogProps) {
  const t = useTheme();
  const tr = useT();
  return (
    <Sheet visible={visible} title={title} onClose={onCancel}>
      <AppText>{message}</AppText>
      <View style={{ flexDirection: 'row', gap: t.space(3), flexWrap: 'wrap' }}>
        <Button label={tr.common.cancel} variant="outline" onPress={onCancel} style={{ flexGrow: 1 }} />
        <Button
          label={confirmLabel}
          variant={destructive ? 'danger' : 'accent'}
          icon={destructive ? 'trash' : undefined}
          onPress={onConfirm}
          style={{ flexGrow: 1 }}
        />
      </View>
    </Sheet>
  );
}
