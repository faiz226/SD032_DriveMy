// The yard paints only markings Learn teaches, each where its meaning puts it (the owner, 29 Nov).
import { describe, expect, it } from 'vitest';
import { circuit } from '../data';
import { distToSegment, rad } from '../geom';
import type { Vec2 } from '../contracts';
import { offsetLine } from './build';

const m = circuit.markings!;
const centre: [Vec2, Vec2][] = m.centre_lines.flatMap((l) => l.slice(1).map((b, i): [Vec2, Vec2] => [l[i], b]));
const nearestCentre = (p: Vec2) => {
  let best = { d: Infinity, a: [0, 0] as Vec2, b: [0, 0] as Vec2 };
  for (const [a, b] of centre) { const d = distToSegment(p, a, b); if (d < best.d) best = { d, a, b }; }
  return best;
};
/** Which side of the nearest centre line `p` is on, for a driver heading `deg`: positive is the driver's left. */
const leftOfCentre = (p: Vec2, deg: number) => {
  const { a, b } = nearestCentre(p);
  const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
  const len2 = dx * dx + dy * dy;
  const t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / len2));
  const q: Vec2 = [a[0] + t * dx, a[1] + t * dy];
  const h = rad(deg);
  return (p[0] - q[0]) * -Math.sin(h) + (p[1] - q[1]) * Math.cos(h);
};
const crossAt = (p: Vec2, p2: Vec2, q: Vec2, q2: Vec2): number | null => {
  const r = [p2[0] - p[0], p2[1] - p[1]];
  const s = [q2[0] - q[0], q2[1] - q[1]];
  const d = r[0] * s[1] - r[1] * s[0];
  if (Math.abs(d) < 1e-9) return null;
  const t = ((q[0] - p[0]) * s[1] - (q[1] - p[1]) * s[0]) / d;
  const u = ((q[0] - p[0]) * r[1] - (q[1] - p[1]) * r[0]) / d;
  return t > 0 && t < 1 && u >= 0 && u <= 1 ? t : null;
};

describe('road markings', () => {
  it('paints the centre line Learn teaches: two unbroken white lines, never one', () => {
    expect(m.double).toBe(true);
    expect(m.gap).toBe(0);
    expect(m.width).toBeCloseTo(0.3, 6);   // two 100 mm lines, 100 mm apart: the fault band covers both
  });

  it('keeps the two lines of a double line parallel round every corner', () => {
    for (const line of m.centre_lines) {
      const [l, r] = [offsetLine(line, 0.1), offsetLine(line, -0.1)];
      line.forEach((p, i) => {
        if (i === 0 || i === line.length - 1) return;
        for (const side of [l, r]) {
          expect(distToSegment(side[i], line[i - 1], p)).toBeCloseTo(0.1, 3);
          expect(distToSegment(side[i], p, line[i + 1])).toBeCloseTo(0.1, 3);
        }
      });
    }
  });

  it('ends every stop line at the centre line, never across it into the oncoming lane', () => {
    m.stop_lines!.forEach((s, i) => {
      const len = Math.hypot(s[1][0] - s[0][0], s[1][1] - s[0][1]);
      for (const [a, b] of centre) {
        const t = crossAt(s[0], s[1], a, b);
        if (t !== null) expect(Math.min(t, 1 - t) * len, `stop line ${i} runs past the centre line`).toBeLessThan(0.02);
      }
    });
  });

  it('puts every lane arrow and road word in the left lane (traffic keeps left)', () => {
    const near = 4;   // a mark this close to a centre line is on a two-way road
    for (const a of m.arrows ?? []) {
      if (nearestCentre(a.at).d > near) continue;
      const parallel = (() => { const { a: p, b: q } = nearestCentre(a.at); const h = rad(a.heading_deg); return Math.abs(((q[0] - p[0]) * Math.cos(h) + (q[1] - p[1]) * Math.sin(h)) / Math.hypot(q[0] - p[0], q[1] - p[1])); })();
      if (parallel < 0.9) continue;   // beside a crossing road's line, not its own
      expect(leftOfCentre(a.at, a.heading_deg), `arrow ${a.kind} at ${a.junction}`).toBeGreaterThan(0);
    }
    for (const w of m.lettering ?? []) {
      if (nearestCentre(w.at).d > near * 3) continue;
      expect(leftOfCentre(w.at, w.heading_deg), w.text).toBeGreaterThan(0);
    }
  });
});
