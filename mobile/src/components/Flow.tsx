// Cards and bands with flowing edges (geometry in flowGeometry.ts). They replace rounded rectangles:
// the shape is drawn in SVG behind the content, so the content itself stays a normal View.
import { type ReactNode, useId, useMemo, useState } from 'react';
import { type LayoutChangeEvent, StyleSheet, View, type ViewProps } from 'react-native';
import Svg, { ClipPath, Defs, G, Path } from 'react-native-svg';
import { useTheme } from '@/theme/ThemeProvider';
import { wavePath } from './Chocolate';
import { bandEdgePath, type Edge, flowEdgePoint, type FlowOptions, flowPath, grooveArc } from './flowGeometry';

const hidden = {
  pointerEvents: 'none',
  accessibilityElementsHidden: true,
  importantForAccessibility: 'no-hide-descendants',
} as const;

function useSize() {
  const [size, setSize] = useState({ width: 0, height: 0 });
  const onLayout = (e: LayoutChangeEvent) => {
    const { width, height } = e.nativeEvent.layout;
    if (width !== size.width || height !== size.height) setSize({ width, height });
  };
  return [size, onLayout] as const;
}

export interface GrooveSpec {
  edge: Edge;
  /** Where along the edge, 0..1 (default: middle). */
  at?: number;
  /** Radii of the half-round grooves, inner first. */
  radii?: number[];
  /** Filling of the innermost half circle (e.g. caramel). */
  fill?: string;
}

export interface FlowShapeProps {
  fill: string;
  stroke?: string;
  strokeWidth?: number;
  /** Colour of the bevel: the same outline drawn `depth` px lower, under the piece. */
  edge?: string;
  depth?: number;
  amp?: number;
  seed?: string | number;
  radius?: number;
  /** Chocolate moulding pressed into the edge (skipped in the high-contrast theme). */
  grooves?: GrooveSpec[];
}

/**
 * The flowing background of a container: put it first inside any View (or Pressable) that
 * has no background or border of its own. It fills the parent, measures it and draws the shape.
 * Keep the parent's padding above 2 × amp so the content stays inside the waves.
 */
export function FlowShape({ fill, stroke, strokeWidth = 2, edge, depth = 4, amp = 5, seed, radius = 18, grooves }: FlowShapeProps) {
  const p = useTheme().palette;
  const [{ width: w, height: h }, onLayout] = useSize();
  const clipId = `flow${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  const bevel = edge ? depth : 0;
  // Stroke is centred on the outline: keep half of it inside the box.
  const inset = amp + (stroke ? strokeWidth / 2 : 0);

  const shape = useMemo(() => {
    if (w <= 4 * inset || h <= 4 * inset) return null;
    const options: FlowOptions = { amp: inset, seed, radius, bottom: bevel };
    return {
      options,
      body: flowPath(w, h, options),
      under: bevel ? flowPath(w, h, { ...options, dy: bevel }) : null,
    };
  }, [w, h, inset, seed, radius, bevel]);

  return (
    <View {...hidden} onLayout={onLayout} style={StyleSheet.absoluteFill}>
      {shape ? (
        <Svg width={w} height={h}>
          {grooves?.length && p.decor ? (
            <Defs>
              <ClipPath id={clipId}>
                <Path d={shape.body} />
              </ClipPath>
            </Defs>
          ) : null}
          {shape.under ? <Path d={shape.under} fill={edge} /> : null}
          <Path d={shape.body} fill={fill} stroke={stroke} strokeWidth={stroke ? strokeWidth : 0} />
          {grooves?.length && p.decor ? (
            <G clipPath={`url(#${clipId})`}>
              {grooves.map(({ edge: side, at = 0.5, radii = [8, 14], fill: filling }) => {
                const c = flowEdgePoint(w, h, side, at, shape.options);
                return (
                  <G key={`${side}${at}`}>
                    {filling ? <Path d={`${grooveArc(c, side, radii[0] - 1.5)} Z`} fill={filling} /> : null}
                    {radii.map((r) => (
                      <Path key={`l${r}`} d={grooveArc(c, side, r + 1.5)} stroke={p.grooveLight} strokeWidth={1.5} fill="none" />
                    ))}
                    {radii.map((r) => (
                      <Path key={`d${r}`} d={grooveArc(c, side, r)} stroke={p.groove} strokeWidth={2} fill="none" strokeLinecap="round" />
                    ))}
                  </G>
                );
              })}
            </G>
          ) : null}
        </Svg>
      ) : null}
    </View>
  );
}

/** A View with a flowing shape behind it. */
export function FlowCard({ shape, children, ...view }: ViewProps & { shape: FlowShapeProps; children?: ReactNode }) {
  return (
    <View {...view}>
      <FlowShape {...shape} />
      {children}
    </View>
  );
}

interface WaveEdgeProps {
  /** Colour of the band the wave belongs to. */
  color: string;
  /** 'bottom': the band ends here (header above); 'top': the band starts here (panel below). */
  side: 'top' | 'bottom';
  /** A coloured line following the wave just outside the band (e.g. caramel under a header). */
  rim?: string;
  rimWidth?: number;
  /** What is on the other side of the wave (default: transparent, the screen background). */
  backdrop?: string;
  amp?: number;
  seed?: string | number;
}

/**
 * Wavy end of a full-width band, in place of rounded corners: place it right after a header
 * (side="bottom") or right before a bottom panel (side="top"), with no gap.
 */
export function WaveEdge({ color, side, rim, rimWidth = 4, backdrop, amp = 8, seed = side }: WaveEdgeProps) {
  const [{ width: w }, onLayout] = useSize();
  const height = Math.ceil(2 * amp + 2 + (rim ? rimWidth : 0));
  return (
    // Overlaps the band by 1px: no hairline seam between them on fractional pixel ratios.
    <View
      {...hidden}
      onLayout={onLayout}
      style={{ height, backgroundColor: backdrop, [side === 'bottom' ? 'marginTop' : 'marginBottom']: -1, zIndex: 1 }}
    >
      {w > 0 ? (
        <Svg width={w} height={height}>
          {rim ? <Path d={bandEdgePath(w, height, side, amp, seed, side === 'bottom' ? rimWidth : -rimWidth)} fill={rim} /> : null}
          <Path d={bandEdgePath(w, height, side, amp, seed)} fill={color} />
        </Svg>
      ) : null}
    </View>
  );
}

/** A thin wavy line, in place of a straight divider. */
export function WavyRule({ color, seed = 0 }: { color: string; seed?: string | number }) {
  const [{ width: w }, onLayout] = useSize();
  return (
    <View {...hidden} onLayout={onLayout} style={{ flex: 1, height: 12 }}>
      {w > 0 ? (
        <Svg width={w} height={12}>
          <Path d={wavePath(w, 6, 3, Math.max(40, w / 2.5), 0)} stroke={color} strokeWidth={1.5} fill="none" strokeLinecap="round" />
        </Svg>
      ) : null}
    </View>
  );
}
