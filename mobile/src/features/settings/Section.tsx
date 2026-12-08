import { type ReactNode } from 'react';
import { View } from 'react-native';
import { AppText } from '@/components/AppText';
import { FlowShape } from '@/components/Flow';
import { useTheme } from '@/theme/ThemeProvider';

export function Section({ title, description, children }: { title: string; description?: string; children: ReactNode }) {
  const t = useTheme();
  const p = t.palette;
  return (
    <View style={{ padding: t.space(6), paddingBottom: t.space(7), gap: t.space(4) }}>
      <FlowShape
        fill={p.surface}
        stroke={p.border}
        edge={p.groove}
        seed={title}
        amp={6}
        radius={24}
        grooves={[{ edge: 'top', at: 0.88, radii: [10, 17] }]}
      />
      <View style={{ gap: t.space(1) }}>
        <AppText variant="heading" accessibilityRole="header">
          {title}
        </AppText>
        {description ? (
          <AppText variant="caption" muted>
            {description}
          </AppText>
        ) : null}
      </View>
      {children}
    </View>
  );
}
