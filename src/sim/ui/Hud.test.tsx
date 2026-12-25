import { act, fireEvent, render, renderHook, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { en } from '@/lib/translations/en';
import { useDriver, useKeyboardControls } from '../input';
import { useRun } from './run';
import { DrillDone, Hud } from './Hud';

describe('practice: a drill that is over', () => {
  it('says why an attempt did not count and how to fix it, and offers the next station (the testers, 2 Nov)', () => {
    const on = { onRestart: vi.fn(), onNext: vi.fn(), onStations: vi.fn() };
    render(<DrillDone station={{ id: 'road-merging', status: 'waiting', startedAt: null, timeLimitS: null, detail: { voids: 1, voidKey: 'merge.slow' } }} {...on} />);
    expect(screen.getByText(new RegExp(en['sim.hud.voided']))).toBeTruthy();
    expect(screen.getByText(en['sim.fault.merge.slow'])).toBeTruthy();
    expect(screen.getByText(en['sim.fix.merge.slow'])).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: en['sim.hud.nextStation'] }));
    expect(on.onNext).toHaveBeenCalledOnce();
  });
});

describe('narrator end -> press Space regression', () => {
  it('keeps the Step panel visible and interactive when Space releases the handbrake after narration ends', () => {
    act(() => {
      useRun.getState().begin('practice', 'hill-start');
      useDriver.setState({ gear: 'P', handbrake: true, paused: false, starting: 'brief', speedKmh: 0 });
    });
    renderHook(() => useKeyboardControls(true));
    const settings = {
      quality: 'auto' as const,
      detected: 'medium' as const,
      touch: 'off' as const,
      voice: 'on' as const,
      gears: 'off' as const,
      onQuality: vi.fn(),
      onTouch: vi.fn(),
      onVoice: vi.fn(),
      onGears: vi.fn(),
    };
    render(
      <Hud
        touch={false}
        briefInfo={{ exerciseId: 'hill-start', voiceKey: 'sim.tips.hill-start', recapKey: 'sim.recap.hill-start', showRecap: false }}
        onSkipBrief={vi.fn()}
        onReplayBrief={vi.fn()}
        onRestart={vi.fn()}
        onNext={vi.fn()}
        onStations={vi.fn()}
        onExit={vi.fn()}
        settings={settings}
      />,
    );

    // Narrator brief finishes and engine start completes.
    act(() => useDriver.setState({ starting: 'engine' }));
    act(() => useDriver.setState({ starting: null }));

    const nextStep = screen.getByRole('button', { name: en['sim.guide.next'] });
    expect(nextStep).toBeTruthy();

    // Press Space from the driving view (not focused on a button).
    const space = new KeyboardEvent('keydown', { code: 'Space', cancelable: true });
    act(() => { window.dispatchEvent(space); });
    expect(space.defaultPrevented).toBe(true);
    expect(useDriver.getState().handbrake).toBe(false);

    // Step panel stays visible and interactive.
    fireEvent.click(nextStep);
    expect(screen.getByText(/Step 2 of/i)).toBeTruthy();
  });
});
