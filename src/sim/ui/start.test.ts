// The run's start: first attempt plays the full brief; later attempts use the persisted short recap preference.
import { beforeEach, describe, expect, it } from 'vitest';
import { briefFor, briefPlanFor, markBriefSeen, setBriefRepeatMode } from './start';

describe('the brief before the engine', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('reads the first station on the first assessment, then never again on a respawn', () => {
    const spoken = new Set<string>();
    const brief = briefFor('assessment', 'hill-start', spoken);
    expect(brief).toBe('sim.tips.hill-start');
    spoken.add(brief!);
    expect(briefFor('assessment', 'hill-start', spoken)).toBeNull();
  });

  it("reads each drill's own brief once, and free drive's", () => {
    const spoken = new Set(['sim.tips.hill-start']);
    expect(briefFor('practice', 'z-curve', spoken)).toBe('sim.tips.z-curve');
    expect(briefFor('practice', 'hill-start', spoken)).toBeNull();
    expect(briefFor('free', 'hill-start', spoken)).toBe('sim.voice.free');
  });

  it('persists first full brief per exercise and defaults repeat attempts to short recap', () => {
    const first = briefPlanFor('practice', 'hill-start');
    expect(first.action).toBe('full');
    expect(first.voiceKey).toBe('sim.tips.hill-start');
    expect(first.recapKey).toBe('sim.recap.hill-start');

    markBriefSeen(first.exerciseId);
    const repeat = briefPlanFor('practice', 'hill-start');
    expect(repeat.action).toBe('recap');

    // Another exercise has not been seen yet -> still plays full brief.
    expect(briefPlanFor('practice', 'z-curve').action).toBe('full');

    // Learner can opt a specific exercise back into full brief or off.
    setBriefRepeatMode('hill-start', 'full');
    expect(briefPlanFor('practice', 'hill-start').action).toBe('full');
    setBriefRepeatMode('hill-start', 'off');
    expect(briefPlanFor('practice', 'hill-start').action).toBe('off');
  });
});
