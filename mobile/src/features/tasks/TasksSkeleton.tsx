import { useEffect, useState } from 'react';
import { Animated, Easing, Platform, View } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { Grooves, pieceEdge } from '@/components/Chocolate';
import { useT } from '@/i18n/I18nProvider';
import { useTheme } from '@/theme/ThemeProvider';

const ROWS = [0.62, 0.45, 0.7, 0.38];
const BAND = 150; // width of the caramel glow
const LAG = 45; // each row's glow trails the one above: a diagonal sweep

/**
 * Placeholder pieces shaped like tasks while the list loads, with a caramel glow sweeping
 * across them. "Reduce motion" keeps them still.
 */
export function TasksSkeleton() {
  const t = useTheme();
  const p = t.palette;
  const tr = useT();
  const [glow] = useState(() => new Animated.Value(0));
  const [rowWidth, setRowWidth] = useState(0);
  const animate = !t.reduceMotion;

  useEffect(() => {
    if (!animate) return;
    const loop = Animated.loop(
      Animated.timing(glow, {
        toValue: 1,
        duration: 1400,
        easing: Easing.inOut(Easing.quad),
        useNativeDriver: Platform.OS !== 'web',
      }),
    );
    loop.start();
    return () => loop.stop();
  }, [animate, glow]);

  return (
    <View
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={tr.tasks.loading}
      accessibilityState={{ busy: true }}
      testID="tasks-skeleton"
      style={{ padding: t.space(4), gap: t.space(3) }}
    >
      {ROWS.map((fraction, i) => {
        const translateX = glow.interpolate({
          inputRange: [0, 1],
          outputRange: [-BAND - i * LAG, rowWidth + BAND + (ROWS.length - 1 - i) * LAG],
        });
        return (
          <View
            key={fraction}
            onLayout={i === 0 ? (e) => setRowWidth(e.nativeEvent.layout.width) : undefined}
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: t.space(3),
              minHeight: 64,
              paddingLeft: t.space(4) + 9,
              backgroundColor: p.surface,
              borderRadius: t.radius.lg,
              borderWidth: 2,
              borderColor: p.border,
              ...pieceEdge(p.groove),
              overflow: 'hidden',
            }}
          >
            <Grooves edge="left" radii={[7, 12]} fill={p.accentSoft} />
            <View style={{ width: 30, height: 30, borderRadius: 10, backgroundColor: p.accentSoft }} />
            <View
              style={{ height: 14, width: `${Math.round(fraction * 100)}%`, borderRadius: t.radius.pill, backgroundColor: p.accentSoft }}
            />
            {animate && rowWidth > 0 ? (
              <Animated.View
                pointerEvents="none"
                style={{ position: 'absolute', top: 0, bottom: 0, left: 0, width: BAND, transform: [{ translateX }] }}
              >
                <Svg width={BAND} height="100%">
                  <Defs>
                    <LinearGradient id={`caramel-glow-${i}`} x1="0" y1="0" x2="1" y2="0">
                      <Stop offset="0" stopColor={p.accent} stopOpacity={0} />
                      <Stop offset="0.5" stopColor={p.accent} stopOpacity={0.45} />
                      <Stop offset="1" stopColor={p.accent} stopOpacity={0} />
                    </LinearGradient>
                  </Defs>
                  <Rect width={BAND} height="100%" fill={`url(#caramel-glow-${i})`} />
                </Svg>
              </Animated.View>
            ) : null}
          </View>
        );
      })}
    </View>
  );
}
