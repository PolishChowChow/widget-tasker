// Chocolate-box decoration: two-tone background with caramel drizzle, and half-round grooves
// that make cards and buttons look like chocolate pieces. Purely visual: hidden from screen
// readers, never receives touches, and switched off in the high-contrast theme.
import { useState } from 'react';
import { type LayoutChangeEvent, StyleSheet, View, type ViewStyle } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { useTheme } from '@/theme/ThemeProvider';

const hidden = {
  pointerEvents: 'none',
  accessibilityElementsHidden: true,
  importantForAccessibility: 'no-hide-descendants',
} as const;

/** A smooth wave across the width: starts at y0, rises by `slope` per pixel, swings by `amp`. */
export function wavePath(width: number, y0: number, amp: number, period: number, slope = 0): string {
  const half = period / 2;
  const y = (x: number) => (y0 + slope * x).toFixed(1);
  let d = `M -10 ${y(-10)} Q ${(-10 + half / 2).toFixed(1)} ${(y0 + slope * (-10 + half / 2) - amp).toFixed(1)} ${(-10 + half).toFixed(1)} ${y(-10 + half)}`;
  for (let x = -10 + half; x < width + 10; x += half) d += ` T ${(x + half).toFixed(1)} ${y(x + half)}`;
  return d;
}

function useSize() {
  const [size, setSize] = useState({ width: 0, height: 0 });
  const onLayout = (e: LayoutChangeEvent) => {
    const { width, height } = e.nativeEvent.layout;
    if (width !== size.width || height !== size.height) setSize({ width, height });
  };
  return [size, onLayout] as const;
}

/** Screen background: cream above, latte below a soft wave, with faint caramel drizzle. */
export function CaramelBackground() {
  const t = useTheme();
  const p = t.palette;
  const [{ width: w, height: h }, onLayout] = useSize();

  return (
    <View {...hidden} onLayout={onLayout} style={[StyleSheet.absoluteFill, { backgroundColor: p.dominant }]}>
      {w > 0 && p.decor ? (
        <Svg width={w} height={h}>
          {/* second tone: everything under a gentle wave at ~60% of the height */}
          <Path d={`${wavePath(w, h * 0.6, 18, w * 0.9, -0.04)} L ${w + 10} ${h + 10} L -10 ${h + 10} Z`} fill={p.dominantAlt} />
          {/* caramel drizzle: thin, slightly diagonal threads */}
          <Path d={wavePath(w, h * 0.3, 10, 150, 0.05)} stroke={p.drizzle} strokeWidth={1.5} fill="none" strokeLinecap="round" />
          <Path d={wavePath(w, h * 0.35, 7, 110, 0.05)} stroke={p.drizzle} strokeWidth={1} fill="none" strokeLinecap="round" />
          <Path d={wavePath(w, h * 0.68, 12, 180, 0.07)} stroke={p.drizzle} strokeWidth={1.5} fill="none" strokeLinecap="round" />
          <Path d={wavePath(w, h * 0.82, 9, 130, -0.05)} stroke={p.drizzle} strokeWidth={1.25} fill="none" strokeLinecap="round" />
          <Path d={wavePath(w, h * 0.88, 6, 90, -0.05)} stroke={p.drizzle} strokeWidth={1} fill="none" strokeLinecap="round" />
        </Svg>
      ) : null}
    </View>
  );
}

/** Caramel threads over a chocolate band (header, panel). The parent needs overflow: 'hidden'. */
export function Drizzle({ lines = 2 }: { lines?: 1 | 2 | 3 }) {
  const t = useTheme();
  const p = t.palette;
  const [{ width: w, height: h }, onLayout] = useSize();
  const threads = [
    { y: 0.3, amp: 8, period: 140, slope: 0.06, width: 1.5 },
    { y: 0.42, amp: 5, period: 100, slope: 0.06, width: 1 },
    { y: 0.75, amp: 10, period: 170, slope: -0.05, width: 1.25 },
  ].slice(0, lines);

  return (
    <View {...hidden} onLayout={onLayout} style={StyleSheet.absoluteFill}>
      {w > 0 && p.decor ? (
        <Svg width={w} height={h}>
          {threads.map((l) => (
            <Path
              key={l.y}
              d={wavePath(w, h * l.y, l.amp, l.period, l.slope)}
              stroke={p.drizzleOnSecondary}
              strokeWidth={l.width}
              fill="none"
              strokeLinecap="round"
            />
          ))}
        </Svg>
      ) : null}
    </View>
  );
}

type Edge = 'left' | 'right' | 'top' | 'bottom';

interface GroovesProps {
  edge: Edge;
  /** Radii of the half-round grooves, inner first. */
  radii?: number[];
  /** Where along the edge, 0..1 (default: middle). */
  at?: number;
  /** Optional filling of the innermost half-circle (e.g. caramel). */
  fill?: string;
  /** Line colours; default: the palette's groove colours (for pieces on the background). */
  tone?: { dark: string; light: string };
}

/**
 * Half-round grooves pressed into a piece at one edge: a dark line with a light line just
 * outside it, like the moulding on a chocolate. The parent needs overflow: 'hidden'.
 */
export function Grooves({ edge, radii = [8, 14], at = 0.5, fill, tone }: GroovesProps) {
  const t = useTheme();
  const p = t.palette;
  if (!p.decor) return null;
  const dark = tone?.dark ?? p.groove;
  const light = tone?.light ?? p.grooveLight;

  const r = Math.max(...radii) + 2;
  const vertical = edge === 'left' || edge === 'right';
  // The SVG box: r deep into the piece, 2r along the edge; the centre sits on the edge.
  const box = vertical ? { width: r, height: 2 * r } : { width: 2 * r, height: r };
  const position: ViewStyle = vertical
    ? { [edge]: 0, top: `${at * 100}%`, marginTop: -r }
    : { [edge]: 0, left: `${at * 100}%`, marginLeft: -r };

  // Centre of the circles inside the box, and the arc from one end to the other through the piece.
  const c = { left: { x: 0, y: r }, right: { x: r, y: r }, top: { x: r, y: 0 }, bottom: { x: r, y: r } }[edge];
  const arc = (radius: number) =>
    vertical
      ? `M ${c.x} ${c.y - radius} A ${radius} ${radius} 0 0 ${edge === 'left' ? 1 : 0} ${c.x} ${c.y + radius}`
      : `M ${c.x - radius} ${c.y} A ${radius} ${radius} 0 0 ${edge === 'top' ? 0 : 1} ${c.x + radius} ${c.y}`;

  return (
    <View {...hidden} style={[{ position: 'absolute' }, box, position]}>
      <Svg width={box.width} height={box.height}>
        {fill ? <Path d={`${arc(radii[0] - 1.5)} Z`} fill={fill} /> : null}
        {radii.map((radius) => (
          <Path key={`l${radius}`} d={arc(radius + 1.5)} stroke={light} strokeWidth={1.5} fill="none" />
        ))}
        {radii.map((radius) => (
          <Path key={`d${radius}`} d={arc(radius)} stroke={dark} strokeWidth={2} fill="none" strokeLinecap="round" />
        ))}
      </Svg>
    </View>
  );
}

/** Bevel for a chocolate piece: a thicker, darker bottom edge. */
export function pieceEdge(color: string, depth = 4): ViewStyle {
  return { borderBottomWidth: depth, borderBottomColor: color };
}
