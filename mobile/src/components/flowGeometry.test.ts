import { bandEdgePath, flowEdgePoint, flowOutline, flowPath, phases } from './flowGeometry';

const numbers = (d: string) => [...d.matchAll(/-?\d+(?:\.\d+)?/g)].map((m) => Number(m[0]));

describe('flowing card outline', () => {
  it('stays inside its box, using the margin it keeps for the waves', () => {
    for (const [w, h] of [
      [360, 64],
      [320, 480],
      [120, 40],
    ]) {
      const points = flowOutline(w, h, { amp: 5, seed: 'x', bottom: 4 });
      for (const { x, y } of points) {
        expect(x).toBeGreaterThanOrEqual(-0.01);
        expect(x).toBeLessThanOrEqual(w + 0.01);
        expect(y).toBeGreaterThanOrEqual(-0.01);
        expect(y).toBeLessThanOrEqual(h - 4 + 0.01);
      }
    }
  });

  it('really waves: the top edge is not a straight line', () => {
    const top = flowOutline(360, 200, { amp: 5, seed: 1 }).filter((pt) => pt.y < 20 && pt.x > 40 && pt.x < 320);
    const ys = top.map((pt) => pt.y);
    expect(Math.max(...ys) - Math.min(...ys)).toBeGreaterThan(4);
  });

  it('is stable for a seed and different between seeds', () => {
    expect(flowPath(300, 80, { seed: 'task-1' })).toBe(flowPath(300, 80, { seed: 'task-1' }));
    expect(flowPath(300, 80, { seed: 'task-1' })).not.toBe(flowPath(300, 80, { seed: 'task-2' }));
    expect(phases('a')).not.toEqual(phases('b'));
  });

  it('closes smoothly: the last point leads back to the first', () => {
    const points = flowOutline(300, 120, { seed: 3 });
    const first = points[0];
    const last = points[points.length - 1];
    expect(Math.hypot(first.x - last.x, first.y - last.y)).toBeLessThan(15);
    expect(flowPath(300, 120, { seed: 3 }).endsWith('Z')).toBe(true);
  });

  it('the bevel is the same outline, lower', () => {
    const body = flowOutline(300, 80, { seed: 7, bottom: 4 });
    const under = flowOutline(300, 80, { seed: 7, bottom: 4, dy: 4 });
    expect(under[10].x).toBeCloseTo(body[10].x);
    expect(under[10].y).toBeCloseTo(body[10].y + 4);
  });

  it('puts grooves on the actual (waving) edge', () => {
    const pt = flowEdgePoint(300, 80, 'left', 0.5, { amp: 5, seed: 9 });
    expect(pt.x).toBeGreaterThanOrEqual(0);
    expect(pt.x).toBeLessThanOrEqual(10);
    expect(pt.y).toBeCloseTo(40, -1);
    const top = flowEdgePoint(300, 80, 'top', 0.9, { amp: 5, seed: 9 });
    expect(top.y).toBeLessThanOrEqual(10);
    expect(top.x).toBeCloseTo(270, -1);
  });
});

describe('band edge', () => {
  it('runs past both sides and stays in its strip', () => {
    const d = bandEdgePath(400, 18, 'bottom', 8);
    const xs = numbers(d).filter((_, i) => i % 2 === 0);
    expect(Math.min(...xs)).toBeLessThan(0);
    expect(Math.max(...xs)).toBeGreaterThan(400);
    const ys = numbers(d.split(' L ')[0]).filter((_, i) => i % 2 === 1);
    expect(Math.min(...ys)).toBeGreaterThanOrEqual(0);
    expect(Math.max(...ys)).toBeLessThanOrEqual(18);
  });

  it('fills the band side: above the wave for a header, below it for a panel', () => {
    expect(bandEdgePath(400, 18, 'bottom', 8)).toMatch(/L -12 -1 Z$/);
    expect(bandEdgePath(400, 18, 'top', 8)).toMatch(/L -12 19 Z$/);
  });
});
