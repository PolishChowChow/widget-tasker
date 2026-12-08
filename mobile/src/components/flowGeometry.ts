// Geometry of the "flowing" shapes: cards and bands whose edges wave like the background,
// instead of rectangles with rounded corners. Pure functions, so they are easy to test.
//
// A card is a rounded rectangle whose outline is pushed in and out along its normal by two
// overlapping sine waves. The wave counts are whole numbers along the perimeter, so the outline
// closes smoothly, and the phases come from a seed: every card (a task, a settings section) gets
// its own, stable shape instead of one stamp repeated down the screen.

export interface Pt {
  x: number;
  y: number;
}

export type Edge = 'left' | 'right' | 'top' | 'bottom';

export interface FlowOptions {
  /** How far the edge swings in and out, in px. The shape keeps 2 × amp of margin inside its box. */
  amp?: number;
  /** Anything stable (an id, a title): the same seed always gives the same shape. */
  seed?: string | number;
  /** Corner radius of the underlying rectangle. */
  radius?: number;
  /** Space kept free at the bottom (for the bevel drawn under the shape). */
  bottom?: number;
  /** Moves the whole outline down (the bevel is the same outline, a few px lower). */
  dy?: number;
}

const TAU = Math.PI * 2;
const f = (n: number) => (Math.round(n * 10) / 10).toString();

/** Two phases in [0, 2π) from any seed (FNV-1a). */
export function phases(seed: string | number = 0): [number, number] {
  let h = 0x811c9dc5;
  for (const ch of String(seed)) {
    h ^= ch.charCodeAt(0);
    h = Math.imul(h, 0x01000193);
  }
  const a = (h >>> 0) / 2 ** 32;
  const b = (Math.imul(h ^ (h >>> 15), 0x2c1b3c6d) >>> 0) / 2 ** 32;
  return [a * TAU, b * TAU];
}

/** Rounded rectangle walked clockwise from the start of its top edge, by arc length. */
function roundedRect(x0: number, y0: number, x1: number, y1: number, radius: number) {
  const r = Math.max(0, Math.min(radius, (x1 - x0) / 2, (y1 - y0) / 2));
  const w = x1 - x0 - 2 * r;
  const h = y1 - y0 - 2 * r;
  const q = (Math.PI / 2) * r;
  // [length, point at distance d inside the segment (with its outward normal)]
  const segments: [number, (d: number) => [number, number, number, number]][] = [
    [w, (d) => [x0 + r + d, y0, 0, -1]],
    [q, (d) => corner(x1 - r, y0 + r, -Math.PI / 2, d)],
    [h, (d) => [x1, y0 + r + d, 1, 0]],
    [q, (d) => corner(x1 - r, y1 - r, 0, d)],
    [w, (d) => [x1 - r - d, y1, 0, 1]],
    [q, (d) => corner(x0 + r, y1 - r, Math.PI / 2, d)],
    [h, (d) => [x0, y1 - r - d, -1, 0]],
    [q, (d) => corner(x0 + r, y0 + r, Math.PI, d)],
  ];
  function corner(cx: number, cy: number, from: number, d: number): [number, number, number, number] {
    const a = from + (r > 0 ? d / r : 0);
    return [cx + r * Math.cos(a), cy + r * Math.sin(a), Math.cos(a), Math.sin(a)];
  }
  const length = segments.reduce((sum, [l]) => sum + l, 0);
  const starts = segments.map((_, i) => segments.slice(0, i).reduce((sum, [l]) => sum + l, 0));

  return {
    r,
    length,
    starts,
    at(s: number) {
      let d = ((s % length) + length) % length;
      for (const [l, point] of segments) {
        if (d <= l) return point(d);
        d -= l;
      }
      return segments[0][1](0); // float rounding at the very end: that is the start again
    },
  };
}

function setup(width: number, height: number, { amp = 5, seed = 0, radius = 18, bottom = 0 }: FlowOptions) {
  const rect = roundedRect(amp, amp, width - amp, height - amp - bottom, radius);
  const L = Math.max(rect.length, 1);
  const k1 = Math.max(2, Math.round(L / 230));
  let k2 = Math.max(3, Math.round(L / 110));
  if (k2 === k1) k2 += 1;
  const [p1, p2] = phases(seed);
  // |swing| <= amp, and a whole number of waves along the perimeter: the outline closes smoothly.
  const swing = (s: number) => amp * (0.62 * Math.sin((TAU * k1 * s) / L + p1) + 0.38 * Math.sin((TAU * k2 * s) / L + p2));
  return { rect, L, swing };
}

/** Points along the flowing outline, clockwise. */
export function flowOutline(width: number, height: number, options: FlowOptions = {}): Pt[] {
  const { rect, L, swing } = setup(width, height, options);
  const dy = options.dy ?? 0;
  const n = Math.max(24, Math.ceil(L / 9));
  return Array.from({ length: n }, (_, i) => {
    const s = (i * L) / n;
    const [x, y, nx, ny] = rect.at(s);
    const d = swing(s);
    return { x: x + nx * d, y: y + ny * d + dy };
  });
}

/** Smooth closed SVG path through the points (Catmull-Rom as cubic Béziers). */
export function smoothClosedPath(points: Pt[]): string {
  const n = points.length;
  if (n < 3) return '';
  const p = (i: number) => points[(i + n) % n];
  let d = `M ${f(p(0).x)} ${f(p(0).y)}`;
  for (let i = 0; i < n; i++) {
    const [a, b, c, e] = [p(i - 1), p(i), p(i + 1), p(i + 2)];
    d += ` C ${f(b.x + (c.x - a.x) / 6)} ${f(b.y + (c.y - a.y) / 6)} ${f(c.x - (e.x - b.x) / 6)} ${f(c.y - (e.y - b.y) / 6)} ${f(c.x)} ${f(c.y)}`;
  }
  return `${d} Z`;
}

export function flowPath(width: number, height: number, options: FlowOptions = {}): string {
  return smoothClosedPath(flowOutline(width, height, options));
}

/** Where the outline actually is at a spot along one edge (for grooves pressed into it). */
export function flowEdgePoint(width: number, height: number, edge: Edge, at: number, options: FlowOptions = {}): Pt {
  const { rect, swing } = setup(width, height, options);
  const amp = options.amp ?? 5;
  const x0 = amp + rect.r;
  const x1 = width - amp - rect.r;
  const y0 = amp + rect.r;
  const y1 = height - amp - (options.bottom ?? 0) - rect.r;
  const clamp = (v: number, lo: number, hi: number) => Math.min(Math.max(v, lo), Math.max(lo, hi));
  const x = clamp(amp + at * (width - 2 * amp), x0, x1);
  const y = clamp(amp + at * (height - 2 * amp - (options.bottom ?? 0)), y0, y1);
  const s = {
    top: rect.starts[0] + (x - x0),
    right: rect.starts[2] + (y - y0),
    bottom: rect.starts[4] + (x1 - x),
    left: rect.starts[6] + (y1 - y),
  }[edge];
  const [bx, by, nx, ny] = rect.at(s);
  const d = swing(s);
  return { x: bx + nx * d, y: by + ny * d + (options.dy ?? 0) };
}

/** Half circle of the given radius pressed into the piece at a point on its edge. */
export function grooveArc(center: Pt, edge: Edge, radius: number): string {
  const { x, y } = center;
  switch (edge) {
    case 'left':
      return `M ${f(x)} ${f(y - radius)} A ${radius} ${radius} 0 0 1 ${f(x)} ${f(y + radius)}`;
    case 'right':
      return `M ${f(x)} ${f(y - radius)} A ${radius} ${radius} 0 0 0 ${f(x)} ${f(y + radius)}`;
    case 'top':
      return `M ${f(x - radius)} ${f(y)} A ${radius} ${radius} 0 0 0 ${f(x + radius)} ${f(y)}`;
    case 'bottom':
      return `M ${f(x - radius)} ${f(y)} A ${radius} ${radius} 0 0 1 ${f(x + radius)} ${f(y)}`;
  }
}

/**
 * The wavy edge of a band (header, sign-in panel, sheet), drawn in a strip of the given height.
 * 'bottom': the band is above the strip and ends in the wave; 'top': the band starts below it.
 * `dy` shifts the wave down (a coloured rim drawn under the band).
 */
export function bandEdgePath(width: number, height: number, side: 'top' | 'bottom', amp: number, seed: string | number = 0, dy = 0): string {
  const [p1, p2] = phases(seed);
  // The wave swings around amp + 1 from the band's side of the strip.
  const mid = side === 'bottom' ? amp + 1 : height - amp - 1;
  // Long, slow swells like the background's two-tone wave, with a shorter ripple on top.
  const l1 = Math.max(width * 0.9, 220);
  const l2 = Math.max(width * 0.37, 120);
  const n = Math.max(12, Math.ceil(width / 12));
  const points = Array.from({ length: n + 3 }, (_, i) => {
    const x = -12 + ((width + 24) * (i - 1)) / n;
    return { x, y: mid + dy + amp * (0.68 * Math.sin((TAU * x) / l1 + p1) + 0.32 * Math.sin((TAU * x) / l2 + p2)) };
  });
  let d = `M ${f(points[1].x)} ${f(points[1].y)}`;
  for (let i = 1; i < points.length - 2; i++) {
    const [a, b, c, e] = [points[i - 1], points[i], points[i + 1], points[i + 2]];
    d += ` C ${f(b.x + (c.x - a.x) / 6)} ${f(b.y + (c.y - a.y) / 6)} ${f(c.x - (e.x - b.x) / 6)} ${f(c.y - (e.y - b.y) / 6)} ${f(c.x)} ${f(c.y)}`;
  }
  const close = side === 'bottom' ? `L ${f(width + 12)} -1 L -12 -1 Z` : `L ${f(width + 12)} ${f(height + 1)} L -12 ${f(height + 1)} Z`;
  return `${d} ${close}`;
}
