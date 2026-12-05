import { type ReactNode } from 'react';
import { View } from 'react-native';
import { AppText } from '@/components/AppText';
import { Grooves, pieceEdge } from '@/components/Chocolate';
import { useTheme } from '@/theme/ThemeProvider';

export function Section({ title, description, children }: { title: string; description?: string; children: ReactNode }) {
  const t = useTheme();
  return (
    <View
      style={{
        backgroundColor: t.palette.surface,
        borderRadius: t.radius.lg,
        borderWidth: 2,
        borderColor: t.palette.border,
        ...pieceEdge(t.palette.groove),
        overflow: 'hidden',
        padding: t.space(5),
        gap: t.space(4),
      }}
    >
      <Grooves edge="top" at={0.9} radii={[10, 17]} />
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
