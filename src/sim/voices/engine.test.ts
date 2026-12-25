import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  DJ_FADZLI_CHANCE,
  FUN_VOICE_COOLDOWN_MS,
  FunVoiceController,
  type FunVoiceContext,
  useFunVoicesPref,
} from "./engine";
import { FUN_VOICE_LINES } from "./lines";

function baseCtx(overrides: Partial<FunVoiceContext> = {}): FunVoiceContext {
  return {
    mode: "practice",
    phase: "drive",
    paused: false,
    starting: null,
    masterVoiceOn: true,
    funVoicesOn: true,
    safetySpeaking: false,
    innerVoice: "male",
    language: "ms",
    ...overrides,
  };
}

function makePlayer(played = true) {
  const stops: number[] = [];
  const urls: string[] = [];
  const play = vi.fn(async (url: string) => {
    urls.push(url);
    let resolveEnd: () => void = () => {};
    const ended = new Promise<void>((r) => { resolveEnd = r; });
    return {
      played,
      ended,
      stop: () => {
        stops.push(Date.now());
        resolveEnd();
      },
    };
  });
  return { play, urls, stops };
}

beforeEach(() => {
  localStorage.clear();
  useFunVoicesPref.setState({ enabled: true, innerVoice: "male" });
});

describe("FUN_VOICE_LINES integrity", () => {
  it("contains 31 lines across 8 roles with BM/EN clips and clean captions", () => {
    expect(FUN_VOICE_LINES).toHaveLength(31);
    const ids = new Set(FUN_VOICE_LINES.map((l) => l.id));
    expect(ids.size).toBe(31);
    for (const line of FUN_VOICE_LINES) {
      expect(line.caption.ms.trim().length).toBeGreaterThan(0);
      expect(line.caption.en.trim().length).toBeGreaterThan(0);
      expect(line.caption.ms).not.toMatch(/\[[^\]]+\]/);
      expect(line.caption.en).not.toMatch(/\[[^\]]+\]/);
      expect(line.performanceText.ms.trim().length).toBeGreaterThan(0);
      expect(line.performanceText.en.trim().length).toBeGreaterThan(0);
      expect(line.performanceText.en).not.toMatch(/\[[^\]]+\]/);
      expect(line.file).toEqual({
        ms: `/audio/sim/${line.id}.mp3`,
        en: `/audio/sim/${line.id}.en.mp3`,
      });
    }
  });
});

describe("FunVoiceController guardrails", () => {
  it("plays the clip for the active language", async () => {
    const player = makePlayer();
    const ctrl = new FunVoiceController({ player, now: () => 10_000, random: () => 0.5, onCaption: () => {} });
    ctrl.resetRun("run-language");
    const id = await ctrl.trigger("honk", baseCtx({ language: "en" }));
    expect(id).toBeTruthy();
    expect(player.urls.at(-1)).toBe(`/audio/sim/${id}.en.mp3`);
  });

  it("stays silent in exam mode, free drive, menus, pause, briefing, voice-off, and fun-voices-off", async () => {
    const player = makePlayer();
    const ctrl = new FunVoiceController({ player, now: () => 10_000, random: () => 0.5, onCaption: () => {} });
    ctrl.resetRun("run-1");

    const blocked: Partial<FunVoiceContext>[] = [
      { mode: "assessment" },
      { mode: "free" },
      { phase: "choose" },
      { phase: "explore" },
      { phase: "verdict" },
      { paused: true },
      { starting: "brief" },
      { starting: "engine" },
      { masterVoiceOn: false },
      { funVoicesOn: false },
      { safetySpeaking: true },
    ];
    for (const patch of blocked) {
      expect(await ctrl.trigger("honk", baseCtx(patch))).toBeNull();
    }
    expect(player.play).not.toHaveBeenCalled();
  });

  it("enforces the 20-second cooldown and prevents overlapping speakers", async () => {
    let clock = 50_000;
    const player = makePlayer();
    const ctrl = new FunVoiceController({ player, now: () => clock, random: () => 0.2, onCaption: () => {} });
    ctrl.resetRun("run-2");

    const first = await ctrl.trigger("honk", baseCtx());
    expect(first).toBeTruthy();

    // Even after ending, a call inside the 20 s cooldown is suppressed.
    ctrl.stop();
    clock += FUN_VOICE_COOLDOWN_MS - 1;
    expect(await ctrl.trigger("honk", baseCtx())).toBeNull();

    // After cooldown expires, another line may play and must not repeat the previous line ID.
    clock += 2;
    const second = await ctrl.trigger("honk", baseCtx());
    expect(second).toBeTruthy();
    expect(second).not.toBe(first);
  });

  it("immediately stops active fun voice and clears caption when safety narration wins", async () => {
    const captions: unknown[] = [];
    const player = makePlayer();
    const ctrl = new FunVoiceController({
      player,
      now: () => 100_000,
      random: () => 0.5,
      onCaption: (c) => captions.push(c),
    });
    ctrl.resetRun("run-3");

    const played = await ctrl.trigger("honk", baseCtx());
    expect(played).toBeTruthy();
    expect(captions.at(-1)).not.toBeNull();

    // Authoritative narration begins: controller stops immediately and clears caption.
    ctrl.stop();
    expect(player.stops.length).toBeGreaterThanOrEqual(1);
    expect(captions.at(-1)).toBeNull();
  });

  it("respects inner-voice male/female preference and persists settings", async () => {
    useFunVoicesPref.getState().setEnabled(false);
    useFunVoicesPref.getState().setInnerVoice("female");
    expect(localStorage.getItem("drivemy.sim.funVoices")).toBe("off");
    expect(localStorage.getItem("drivemy.sim.innerVoice")).toBe("female");

    const player = makePlayer();
    const ctrl = new FunVoiceController({ player, now: () => 200_000, random: () => 0.0, onCaption: () => {} });
    ctrl.resetRun("run-gender");
    const lineId = await ctrl.trigger("pre_turn", baseCtx({ innerVoice: "female" }));
    expect(lineId).toMatch(/^inner_f_/);
  });

  it("fails silently on missing assets with no retry storm", async () => {
    const player = makePlayer(false);
    let clock = 0;
    const ctrl = new FunVoiceController({
      player,
      now: () => clock,
      random: () => 0.0,
      onCaption: () => {},
      lines: [FUN_VOICE_LINES.find((l) => l.id === "myvi_honk_1")!],
    });
    ctrl.resetRun("run-missing");
    expect(await ctrl.trigger("honk", baseCtx())).toBeNull();
    clock += FUN_VOICE_COOLDOWN_MS + 1000;
    expect(await ctrl.trigger("honk", baseCtx())).toBeNull();
    // Same failing line is never retried after its first failure.
    expect(player.play).toHaveBeenCalledTimes(1);
  });

  it("gates DJ Fadzli behind seeded rarity (~1 in 15 runs)", async () => {
    const rarePlayer = makePlayer();
    const rareCtrl = new FunVoiceController({
      player: rarePlayer,
      now: () => 100_000,
      random: () => DJ_FADZLI_CHANCE - 0.01,
      onCaption: () => {},
    });
    rareCtrl.resetRun("run-dj-yes");
    expect(rareCtrl.isDjEligible()).toBe(true);
    expect(await rareCtrl.trigger("random", baseCtx())).toMatch(/^dj_/);

    const commonPlayer = makePlayer();
    const commonCtrl = new FunVoiceController({
      player: commonPlayer,
      now: () => 100_000,
      random: () => DJ_FADZLI_CHANCE + 0.1,
      onCaption: () => {},
    });
    commonCtrl.resetRun("run-dj-no");
    expect(commonCtrl.isDjEligible()).toBe(false);
    expect(await commonCtrl.trigger("random", baseCtx())).toBeNull();
  });

  it("prevents double-triggering on duplicate eventId or same-run reset", async () => {
    let clock = 10_000;
    const player = makePlayer();
    const ctrl = new FunVoiceController({ player, now: () => clock, random: () => 0.1, onCaption: () => {} });
    ctrl.resetRun("run-dedupe");
    expect(await ctrl.trigger("kerb", baseCtx(), "fault:1")).toBeTruthy();
    ctrl.stop();
    clock += FUN_VOICE_COOLDOWN_MS + 5000;
    // Duplicate eventId ignored.
    expect(await ctrl.trigger("kerb", baseCtx(), "fault:1")).toBeNull();
    // Calling resetRun with same runId (e.g. React remount) does not clear seenEventIds.
    ctrl.resetRun("run-dedupe");
    expect(await ctrl.trigger("kerb", baseCtx(), "fault:1")).toBeNull();
  });

  it("keeps caption visible past 4.5 s for long clips (e.g. 5.67 s dj_1) until playback ends, then lingers briefly", async () => {
    vi.useFakeTimers();
    try {
      let resolveClip: () => void = () => {};
      const player = {
        play: vi.fn(async () => ({
          played: true,
          ended: new Promise<void>((r) => { resolveClip = r; }),
          stop: () => resolveClip(),
        })),
      };
      const captions: unknown[] = [];
      const ctrl = new FunVoiceController({
        player,
        now: () => 10_000,
        random: () => 0.0, // dj_1 + DJ eligible
        onCaption: (c) => captions.push(c),
        captionLingerMs: 800,
      });
      ctrl.resetRun("run-long-dj");

      const id = await ctrl.trigger("random", baseCtx());
      expect(id).toBe("dj_1");
      expect(captions.at(-1)).not.toBeNull();

      // Still visible past the old 4.5 s cutoff and at 5.5 s while dj_1 (5.67 s) is playing.
      await vi.advanceTimersByTimeAsync(4500);
      expect(captions.at(-1)).not.toBeNull();
      await vi.advanceTimersByTimeAsync(1000);
      expect(captions.at(-1)).not.toBeNull();

      // Playback finishes at 5.67 s: short linger holds caption, then clears cleanly.
      resolveClip();
      await Promise.resolve();
      await Promise.resolve();
      expect(captions.at(-1)).not.toBeNull();
      await vi.advanceTimersByTimeAsync(850);
      expect(captions.at(-1)).toBeNull();

      // Calling stop() mid-clip clears the caption immediately with zero linger delay.
      const id2 = await ctrl.trigger("honk", baseCtx());
      expect(id2).toBeNull(); // still inside 20 s cooldown
      ctrl.resetRun("run-long-dj-2");
      const player2 = makePlayer();
      const captions2: unknown[] = [];
      const ctrl2 = new FunVoiceController({ player: player2, now: () => 50_000, random: () => 0.0, onCaption: (c) => captions2.push(c) });
      ctrl2.resetRun("run-stop-immediate");
      await ctrl2.trigger("honk", baseCtx());
      expect(captions2.at(-1)).not.toBeNull();
      ctrl2.stop();
      expect(captions2.at(-1)).toBeNull();
    } finally {
      vi.useRealTimers();
    }
  });
});
