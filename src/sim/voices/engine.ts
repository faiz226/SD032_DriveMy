// Supplementary Practice-mode Fun Voices engine.
// Hard guardrails:
//   - Practice mode ONLY (Exam/Assessment and Free drive are always silent).
//   - Never fires in menus, pause, settings, restart, or during briefing/engine start.
//   - Authoritative safety/step narration ALWAYS wins (drops pending line, stops active clip immediately).
//   - At most one line every 20 s; never two characters at once; never repeats same line back-to-back.
//   - Rare DJ Fadzli (~1 in 15 runs), seedable for deterministic tests.
//   - Fails silently on missing/unplayable assets with zero console noise or retry storm.
import { create } from "zustand";
import castConfig from "./cast.config.json";
import { FUN_VOICE_LINES, type FunVoiceCharacter, type FunVoiceLanguage, type FunVoiceLine, type FunVoiceTrigger } from "./lines";

export type InnerVoicePreference = "male" | "female";

const FUN_VOICES_KEY = "drivemy.sim.funVoices";
const INNER_VOICE_KEY = "drivemy.sim.innerVoice";
export const FUN_VOICE_COOLDOWN_MS = 20_000;
export const DJ_FADZLI_CHANCE = 1 / 15;

function readBool(key: string, fallback: boolean): boolean {
  try {
    const raw = localStorage.getItem(key);
    if (raw === "off" || raw === "false") return false;
    if (raw === "on" || raw === "true") return true;
    return fallback;
  } catch {
    return fallback;
  }
}

function readInnerVoice(): InnerVoicePreference {
  try {
    return localStorage.getItem(INNER_VOICE_KEY) === "female" ? "female" : "male";
  } catch {
    return "male";
  }
}

export const useFunVoicesPref = create<{
  enabled: boolean;
  innerVoice: InnerVoicePreference;
  setEnabled(enabled: boolean): void;
  setInnerVoice(innerVoice: InnerVoicePreference): void;
}>((set) => ({
  enabled: readBool(FUN_VOICES_KEY, true),
  innerVoice: readInnerVoice(),
  setEnabled: (enabled) => {
    try { localStorage.setItem(FUN_VOICES_KEY, enabled ? "on" : "off"); } catch { /* private mode */ }
    set({ enabled });
  },
  setInnerVoice: (innerVoice) => {
    try { localStorage.setItem(INNER_VOICE_KEY, innerVoice); } catch { /* private mode */ }
    set({ innerVoice });
  },
}));

export interface ActiveFunCaption {
  lineId: string;
  character: FunVoiceCharacter;
  badge: string;
  speakerName: { en: string; ms: string };
  caption: { ms: string; en: string };
  shownAt: number;
}

export const useFunVoiceCaption = create<{
  active: ActiveFunCaption | null;
  setActive(active: ActiveFunCaption | null): void;
}>((set) => ({
  active: null,
  setActive: (active) => set({ active }),
}));

export interface FunVoiceContext {
  mode: "assessment" | "practice" | "free";
  phase: "choose" | "explore" | "drive" | "verdict";
  paused: boolean;
  starting: "brief" | "engine" | null;
  masterVoiceOn: boolean;
  funVoicesOn: boolean;
  safetySpeaking: boolean;
  innerVoice: InnerVoicePreference;
  language: FunVoiceLanguage;
}

export interface FunVoicePlayer {
  play(url: string): Promise<{ played: boolean; ended: Promise<void>; stop(): void }>;
}

export interface FunVoiceControllerOptions {
  player: FunVoicePlayer;
  now?: () => number;
  random?: () => number;
  onCaption?: (caption: ActiveFunCaption | null) => void;
  cooldownMs?: number;
  /** Short linger after playback finishes before hiding the caption (default 800 ms). */
  captionLingerMs?: number;
  lines?: FunVoiceLine[];
}

export class FunVoiceController {
  private readonly player: FunVoicePlayer;
  private readonly now: () => number;
  private readonly random: () => number;
  private readonly onCaption: (caption: ActiveFunCaption | null) => void;
  private readonly cooldownMs: number;
  private readonly captionLingerMs: number;
  private readonly lines: FunVoiceLine[];
  private readonly failedIds = new Set<string>();
  private readonly seenEventIds = new Set<string>();

  private runId = "";
  private djAllowed = false;
  private lastPlayedAt = -Infinity;
  private lastLineId: string | null = null;
  private activeStop: (() => void) | null = null;
  private activeBusy = false;
  private captionTimer: number | null = null;
  private generation = 0;

  constructor(opts: FunVoiceControllerOptions) {
    this.player = opts.player;
    this.now = opts.now ?? (() => Date.now());
    this.random = opts.random ?? (() => Math.random());
    this.onCaption = opts.onCaption ?? ((c) => useFunVoiceCaption.getState().setActive(c));
    this.cooldownMs = opts.cooldownMs ?? FUN_VOICE_COOLDOWN_MS;
    this.captionLingerMs = opts.captionLingerMs ?? 800;
    this.lines = opts.lines ?? FUN_VOICE_LINES;
  }

  /** Reset per-run state and roll rare DJ Fadzli eligibility once per run. */
  resetRun(runId: string) {
    if (this.runId === runId) return;
    this.stop();
    this.runId = runId;
    this.seenEventIds.clear();
    this.djAllowed = this.random() < DJ_FADZLI_CHANCE;
  }

  /** Exposed for unit tests to verify seeded DJ eligibility. */
  isDjEligible(): boolean {
    return this.djAllowed;
  }

  /** Immediately stop any active fun voice clip and clear its caption. */
  stop() {
    this.generation += 1;
    if (this.captionTimer !== null) {
      window.clearTimeout(this.captionTimer);
      this.captionTimer = null;
    }
    const stopper = this.activeStop;
    this.activeStop = null;
    this.activeBusy = false;
    stopper?.();
    this.onCaption(null);
  }

  /** Attempt to trigger a fun voice line for a real simulator event. Returns the chosen line ID or null if suppressed. */
  async trigger(
    trigger: FunVoiceTrigger,
    ctx: FunVoiceContext,
    eventId?: string,
  ): Promise<string | null> {
    if (ctx.mode !== "practice") return null;
    if (ctx.phase !== "drive") return null;
    if (ctx.paused || ctx.starting !== null) return null;
    if (!ctx.funVoicesOn || !ctx.masterVoiceOn) return null;
    if (ctx.safetySpeaking) return null;
    if (this.activeBusy) return null;

    if (eventId) {
      if (this.seenEventIds.has(eventId)) return null;
      this.seenEventIds.add(eventId);
    }

    const t = this.now();
    if (t - this.lastPlayedAt < this.cooldownMs) return null;

    const candidates = this.pickCandidates(trigger, ctx.innerVoice);
    if (candidates.length === 0) return null;

    const nonRepeat = candidates.filter((c) => c.id !== this.lastLineId);
    const pool = nonRepeat.length > 0 ? nonRepeat : candidates;
    const chosen = pool[Math.floor(this.random() * pool.length) % pool.length];
    if (!chosen) return null;

    const gen = ++this.generation;
    this.activeBusy = true;
    this.lastPlayedAt = t;
    this.lastLineId = chosen.id;

    const meta = castConfig.characters[chosen.character];
    const caption: ActiveFunCaption = {
      lineId: chosen.id,
      character: chosen.character,
      badge: meta.badge,
      speakerName: meta.label,
      caption: chosen.caption,
      shownAt: t,
    };

    try {
      const handle = await this.player.play(chosen.file[ctx.language]);
      if (gen !== this.generation || !handle.played) {
        if (!handle.played) this.failedIds.add(chosen.id);
        handle.stop();
        if (gen === this.generation) {
          this.activeBusy = false;
          this.activeStop = null;
        }
        return null;
      }

      this.activeStop = handle.stop;
      this.onCaption(caption);

      // Keep the caption visible for the entire playback duration (no premature 4.5 s cutoff);
      // linger briefly once audio finishes, while stop() clears it immediately.
      void handle.ended.finally(() => {
        if (gen !== this.generation) return;
        this.activeBusy = false;
        this.activeStop = null;
        if (this.captionTimer !== null) window.clearTimeout(this.captionTimer);
        this.captionTimer = window.setTimeout(() => {
          this.captionTimer = null;
          if (gen === this.generation) this.onCaption(null);
        }, this.captionLingerMs);
      });
      return chosen.id;
    } catch {
      this.failedIds.add(chosen.id);
      if (gen === this.generation) {
        this.activeBusy = false;
        this.activeStop = null;
      }
      return null;
    }
  }

  private pickCandidates(trigger: FunVoiceTrigger, innerVoice: InnerVoicePreference): FunVoiceLine[] {
    const blockedInner: FunVoiceCharacter = innerVoice === "female" ? "inner_m" : "inner_f";
    return this.lines.filter((line) => {
      if (line.trigger !== trigger) return false;
      if (line.character === blockedInner) return false;
      if (line.character === "dj_fadzli" && !this.djAllowed) return false;
      if (this.failedIds.has(line.id)) return false;
      return true;
    });
  }
}
