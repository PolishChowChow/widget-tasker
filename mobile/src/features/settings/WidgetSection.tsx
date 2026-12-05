import { useState } from 'react';
import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { useT } from '@/i18n/I18nProvider';
import { canPinWidget, pinWidget } from '@/widget/pin';
import { Section } from './Section';

/** Android only: puts the tasks widget on the home screen. */
export function WidgetSection() {
  const tr = useT();
  const [message, setMessage] = useState<string | null>(null);
  if (!canPinWidget) return null;

  return (
    <Section
      title={tr.widgetSection.title}
      description={tr.widgetSection.description}
    >
      <Button
        label={tr.widgetSection.add}
        icon="th-large"
        variant="secondary"
        onPress={async () => {
          const accepted = await pinWidget().catch(() => false);
          setMessage(
            accepted ? tr.widgetSection.confirm : tr.widgetSection.unsupported,
          );
        }}
      />
      {message ? (
        <AppText variant="caption" muted accessibilityLiveRegion="polite">
          {message}
        </AppText>
      ) : null}
    </Section>
  );
}
