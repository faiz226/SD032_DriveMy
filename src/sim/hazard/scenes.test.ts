import { describe, expect, it } from 'vitest';
import { FOV_DEG, fifths, isSpam, LANE, passMark, sample, SCENES, scoreTaps } from './scenes';

const w = { from: 6, to: 8.5 };   // a 2.5 s window: fifths of 0.5 s

describe('the scoring window', () => {
  it('gives 5 for the first fifth down to 1 for the last, edges included', () => {
    expect(scoreTaps([6], w)).toBe(5);
    expect(scoreTaps([6.49], w)).toBe(5);
    expect(scoreTaps([6.5], w)).toBe(4);
    expect(scoreTaps([7.2], w)).toBe(3);
    expect(scoreTaps([7.6], w)).toBe(2);
    expect(scoreTaps([8.1], w)).toBe(1);
    expect(scoreTaps([8.5], w)).toBe(1);
  });

  it('scores nothing before or after the window, and takes the first tap inside it', () => {
    expect(scoreTaps([], w)).toBe(0);
    expect(scoreTaps([2, 5.9], w)).toBe(0);
    expect(scoreTaps([8.6, 12], w)).toBe(0);
    expect(scoreTaps([3, 7.6, 6.2], w)).toBe(5);   // taps before the window cost nothing; the earliest inside counts
  });

  it('draws five fifths that tile the window, worth 5 to 1', () => {
    const f = fifths(w);
    expect(f.map(([, , p]) => p)).toEqual([5, 4, 3, 2, 1]);
    expect(f[0][0]).toBe(w.from);
    expect(f[4][1]).toBeCloseTo(w.to, 9);
    for (let i = 1; i < 5; i++) expect(f[i][0]).toBeCloseTo(f[i - 1][1], 9);
  });

  it('sets the pass mark at the DVSA rate, 44 of 75', () => {
    expect(passMark(15)).toBe(44);
    expect(passMark(SCENES.length)).toBe(Math.ceil(SCENES.length * 5 * 44 / 75));
  });
});

describe('click-spam detection', () => {
  it('lets a learner tap a few times, as the DVSA allows', () => {
    expect(isSpam([6.2, 6.9, 8])).toBe(false);
    expect(isSpam([2, 5, 6.1, 9, 13])).toBe(false);
  });

  it('scores 0 for a burst, too many taps, or a steady beat, even with a tap in the window', () => {
    const burst = [6.0, 6.3, 6.6, 6.9, 7.2];
    expect(isSpam(burst)).toBe(true);
    expect(scoreTaps(burst, w)).toBe(0);
    const many = Array.from({ length: 13 }, (_, i) => i * 1.4);
    expect(isSpam(many)).toBe(true);
    const beat = [1, 3, 5, 7, 9, 11];           // every 2 s, like a metronome
    expect(isSpam(beat)).toBe(true);
    expect(scoreTaps(beat, w)).toBe(0);
  });
});

describe('the scenes', () => {
  it('has 8 to 12 clips of 15 to 30 s, each with its own id and both languages', () => {
    expect(SCENES.length).toBeGreaterThanOrEqual(8);
    expect(SCENES.length).toBeLessThanOrEqual(12);
    expect(new Set(SCENES.map((s) => s.id)).size).toBe(SCENES.length);
    for (const s of SCENES) {
      expect(s.duration, s.id).toBeGreaterThanOrEqual(15);
      expect(s.duration, s.id).toBeLessThanOrEqual(30);
      for (const text of [s.title, s.lesson]) expect(text.en.length * text.ms.length, s.id).toBeGreaterThan(0);
    }
  });

  it.each(SCENES.map((s) => [s.id, s] as const))('%s: opens its window after a lead-in and closes it before the end', (_, s) => {
    expect(s.hazard.from).toBeGreaterThanOrEqual(4);
    expect(s.hazard.to - s.hazard.from).toBeGreaterThanOrEqual(2);
    expect(s.hazard.to - s.hazard.from).toBeLessThanOrEqual(4);
    expect(s.hazard.to).toBeLessThanOrEqual(s.duration - 5);
    expect(s.actors[s.hazard.actor]).toBeDefined();
  });

  it.each(SCENES.map((s) => [s.id, s] as const))('%s: the camera runs forward on its rail, never faster than 50 km/h', (_, s) => {
    for (let i = 1; i < s.rail.length; i++) {
      const [a, b] = [s.rail[i - 1], s.rail[i]];
      expect(b.t).toBeGreaterThan(a.t);
      expect(b.x).toBeGreaterThanOrEqual(a.x);
      expect(Math.hypot(b.x - a.x, b.y - a.y) / (b.t - a.t)).toBeLessThanOrEqual(14);
    }
    for (const a of s.actors) for (let i = 1; i < a.track.length; i++) expect(a.track[i].t).toBeGreaterThan(a.track[i - 1].t);
  });

  it.each(SCENES.map((s) => [s.id, s] as const))('%s: the learner keeps left, and the hazard is in view while it develops', (_, s) => {
    // the learner's car is in the left lane (Malaysian left-hand traffic)
    for (let t = 0; t <= s.duration; t += 0.5) expect(sample(s.rail, t).y, `t=${t}`).toBeGreaterThan(0);
    const half = ((FOV_DEG / 2) * Math.PI) / 180;
    const mid = (s.hazard.from + s.hazard.to) / 2;
    const cam = sample(s.rail, mid);
    const it_ = sample(s.actors[s.hazard.actor].track, mid);
    const [dx, dy] = [it_.x - cam.x, it_.y - cam.y];
    expect(dx, 'ahead of the car').toBeGreaterThan(2);
    expect(Math.hypot(dx, dy), 'near enough to see').toBeLessThan(70);
    expect(Math.abs(Math.atan2(dy, dx)), 'inside the view').toBeLessThan(half);
  });

  it.each(SCENES.map((s) => [s.id, s] as const))('%s: the learner\'s car always stops short: nothing comes within 2 m of it', (_, s) => {
    for (let t = 0; t <= s.duration; t += 0.1) {
      const cam = sample(s.rail, t);
      for (const a of s.actors) {
        const p = sample(a.track, t);
        expect(Math.hypot(p.x - cam.x, p.y - cam.y), `${a.kind} at t=${t.toFixed(1)}`).toBeGreaterThan(2);
      }
    }
  });

  it('samples a track by straight lines between its keys, holding at the ends', () => {
    const track = [{ t: 1, x: 0, y: 0 }, { t: 3, x: 10, y: LANE }];
    expect(sample(track, 0)).toMatchObject({ x: 0, y: 0 });
    expect(sample(track, 2)).toMatchObject({ x: 5, y: LANE / 2 });
    expect(sample(track, 9)).toMatchObject({ x: 10, y: LANE });
  });
});
