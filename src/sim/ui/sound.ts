// The simulator's sound. Browsers only allow audio after a gesture, so the start button unlocks it.
// A fault is a short falling tone, synthesised. The engine is the owner's recording (SFX/), cut in two:
// public/sim/sfx/engine-start.mp3, the starter and the catch, played once; then engine-idle.wav, a 3 s
// seamless loop of the settled idle, whose pitch and level follow the road speed and the throttle.
// The owner's other recordings (SFX/, 22 Oct), cut and levelled into the same folder: the horn; a horn far off,
// the cars that answer ours in free drive; a chime for each surprise; and the yard's air, wind and birds, in
// 28 s seamless loops under the engine, muffled as heard from inside the car. Under them, far-off traffic beyond
// the fence, generated (a tester, 2 Nov: "add ambience sound").
// The instructor's voice reads the screen's own strings (scripts/gen-voice.mjs), one line at a time.
import { create } from 'zustand';
import type { Language } from '@/lib/constants';

let ctx: AudioContext | null = null;

export function unlockSound() {
  try {
    ctx ??= new AudioContext();
    void ctx.resume();
    loadClips(ctx);
  } catch {
    ctx = null;   // no Web Audio: the simulator stays silent
  }
}

// ---------------------------------------------------------------- the mix (Settings, the owner, 2 Nov)
export type Mix = 'effects' | 'ambience' | 'voice';
export interface Volumes { master: number; effects: number; ambience: number; voice: number }
const VOLUME_KEY = 'drivemy.sim.volume';
const MIXES = ['effects', 'ambience', 'voice'] as const;

/** The saved volumes, each kept only if it is a number from 0 to 1. */
function savedVolumes(): Volumes {
  const full: Volumes = { master: 1, effects: 1, ambience: 1, voice: 1 };
  try {
    const saved = JSON.parse(localStorage.getItem(VOLUME_KEY) ?? '{}') as Partial<Record<keyof Volumes, unknown>>;
    for (const k of Object.keys(full) as (keyof Volumes)[]) {
      const v = saved[k];
      if (typeof v === 'number' && v >= 0 && v <= 1) full[k] = v;
    }
  } catch { /* storage blocked or unreadable: full volume */ }
  return full;
}

let mixes: Record<Mix | 'master', GainNode> | null = null;

/** The volumes, 0 to 1: a master over the car and its effects, the yard's air, and the instructor. */
export const useVolume = create<Volumes & { setVolume(p: Partial<Volumes>): void }>((set, get) => ({
  ...savedVolumes(),
  setVolume: (p) => {
    set(p);
    const { master, effects, ambience, voice } = get();
    try { localStorage.setItem(VOLUME_KEY, JSON.stringify({ master, effects, ambience, voice })); } catch { /* this visit only */ }
    if (!ctx || !mixes) return;
    const t = ctx.currentTime;
    mixes.master.gain.setTargetAtTime(master, t, 0.03);
    for (const m of MIXES) mixes[m].gain.setTargetAtTime(get()[m], t, 0.03);
  },
}));

/** Where a sound goes: its mix, under the master volume. */
function out(c: AudioContext, mix: Mix): AudioNode {
  if (!mixes) {
    const v = useVolume.getState();
    const master = c.createGain();
    master.gain.value = v.master;
    master.connect(c.destination);
    const made = { master } as Record<Mix | 'master', GainNode>;
    for (const m of MIXES) {
      made[m] = c.createGain();
      made[m].gain.value = v[m];
      made[m].connect(master);
    }
    mixes = made;
  }
  return mixes[mix];
}

// each clip's level, from its measured loudness: the horn a little over the instructor, the rest under the engine
const CLIPS = {
  horn: ['/sim/sfx/horn.mp3', 0.4],
  farHorn: ['/sim/sfx/horn-far.mp3', 0.45],
  chime: ['/sim/sfx/chime.mp3', 0.3],
} as const;
type Clip = keyof typeof CLIPS;
const clips: Partial<Record<Clip, AudioBuffer>> = {};
let clipsAsked = false;

/** Fetch the short clips once sound is allowed, so the first horn sounds at once; one that will not load stays silent. */
function loadClips(c: AudioContext) {
  if (clipsAsked) return;
  clipsAsked = true;
  for (const name of Object.keys(CLIPS) as Clip[]) {
    decode(c, CLIPS[name][0]).then((b) => { clips[name] = b; }).catch(() => { clipsAsked = false; });
  }
}

function play(name: Clip, delayS = 0) {
  const buffer = clips[name];
  if (!ctx || ctx.state !== 'running' || !buffer) return;
  const src = ctx.createBufferSource();
  const level = ctx.createGain();
  src.buffer = buffer;
  level.gain.value = CLIPS[name][1];
  src.connect(level).connect(out(ctx, 'effects'));
  src.start(ctx.currentTime + delayS);
}

export function faultSound() {
  if (!ctx || ctx.state !== 'running') return;
  const t = ctx.currentTime;
  const tone = ctx.createOscillator();
  const level = ctx.createGain();
  tone.type = 'square';
  tone.frequency.setValueAtTime(880, t);
  tone.frequency.exponentialRampToValueAtTime(440, t + 0.14);
  level.gain.setValueAtTime(0.0001, t);
  level.gain.exponentialRampToValueAtTime(0.08, t + 0.01);
  level.gain.exponentialRampToValueAtTime(0.0001, t + 0.18);
  tone.connect(level).connect(out(ctx, 'effects'));
  tone.start(t);
  tone.stop(t + 0.2);
}

/** The horn: one honk of the owner's recording, half a second, for a tap. */
export const hornSound = () => play('horn');

/** Cars further off honking back, a moment after ours. */
export const farHornSound = () => play('farHorn', 0.5);

/** A surprise found. */
export const chimeSound = () => play('chime');

/** A cat's meow: a rising and falling cry. */
export function meowSound() {
  if (!ctx || ctx.state !== 'running') return;
  const t = ctx.currentTime;
  const cry = ctx.createOscillator();
  const mouth = ctx.createBiquadFilter();
  const level = ctx.createGain();
  cry.type = 'sawtooth';
  cry.frequency.setValueAtTime(520, t);
  cry.frequency.exponentialRampToValueAtTime(880, t + 0.22);
  cry.frequency.exponentialRampToValueAtTime(560, t + 0.6);
  mouth.type = 'bandpass';
  mouth.frequency.setValueAtTime(900, t);
  mouth.frequency.linearRampToValueAtTime(1500, t + 0.25);
  mouth.frequency.linearRampToValueAtTime(800, t + 0.6);
  mouth.Q.value = 4;
  level.gain.setValueAtTime(0.0001, t);
  level.gain.exponentialRampToValueAtTime(0.12, t + 0.06);
  level.gain.exponentialRampToValueAtTime(0.0001, t + 0.65);
  cry.connect(mouth).connect(level).connect(out(ctx, 'effects'));
  cry.start(t);
  cry.stop(t + 0.7);
}

/** The indicator relay, once per change: a short click, higher as the lamps light than as they go out. */
export function tickSound(on: boolean) {
  if (!ctx || ctx.state !== 'running') return;
  const t = ctx.currentTime;
  const tone = ctx.createOscillator();
  const level = ctx.createGain();
  tone.type = 'square';
  tone.frequency.setValueAtTime(on ? 1700 : 1250, t);
  level.gain.setValueAtTime(0.0001, t);
  level.gain.exponentialRampToValueAtTime(0.04, t + 0.002);
  level.gain.exponentialRampToValueAtTime(0.0001, t + 0.03);
  tone.connect(level).connect(out(ctx, 'effects'));
  tone.start(t);
  tone.stop(t + 0.04);
}

const ENGINE_START = '/sim/sfx/engine-start.mp3';
const ENGINE_IDLE = '/sim/sfx/engine-idle.wav';
const ENGINE_LEVEL = 0.5;    // under the fault tone
const HANDOVER_S = 3;        // where the recording has settled to idle; the start clip fades out from here

let engineFiles: Promise<AudioBuffer[]> | null = null;
interface Engine { src: AudioBufferSourceNode; level: GainNode; once?: AudioBufferSourceNode }
let engine: Engine | null = null;

const decode = (c: AudioContext, url: string) =>
  fetch(url).then((r) => r.arrayBuffer()).then((b) => c.decodeAudioData(b));

/**
 * The engine starts: the starter and the catch, then the idle. Every start and respawn starts it afresh (the owner,
 * 21 Oct): one already running is switched off first. Resolves once it has caught, so the car may move then.
 */
export function startEngine(): Promise<void> {
  const c = ctx;
  if (!c) return Promise.resolve();
  startBeds(c);
  if (engine) {
    const old = engine;
    engine = null;
    old.level.gain.setTargetAtTime(0, c.currentTime, 0.05);
    try { old.src.stop(c.currentTime + 0.3); } catch { /* never started */ }
    try { old.once?.stop(); } catch { /* already ended */ }
  }
  engineFiles ??= Promise.all([decode(c, ENGINE_START), decode(c, ENGINE_IDLE)]);
  const src = c.createBufferSource();
  const level = c.createGain();
  src.loop = true;
  level.gain.value = 0;
  src.connect(level).connect(out(c, 'effects'));
  const claimed: Engine = { src, level };
  engine = claimed;   // claimed now: a newer start, or leaving, replaces it
  return engineFiles.then(([start, idle]) => {
    if (engine?.src !== src) return;   // stopped while the files loaded
    const t = c.currentTime + 0.05;
    const once = c.createBufferSource();
    const onceLevel = c.createGain();
    once.buffer = start;
    onceLevel.gain.value = ENGINE_LEVEL;
    once.connect(onceLevel).connect(out(c, 'effects'));
    once.start(t);
    claimed.once = once;
    src.buffer = idle;
    src.start(t + HANDOVER_S);
    level.gain.setValueAtTime(0, t + HANDOVER_S);
    level.gain.linearRampToValueAtTime(ENGINE_LEVEL, t + HANDOVER_S + 0.3);
    // caught: the car may move (no sound allowed yet, as before a first tap: no wait)
    if (c.state !== 'running') return;
    return new Promise<void>((done) => { window.setTimeout(done, HANDOVER_S * 1000); });
  }).catch(() => { /* no engine files: the drive carries on without them */ });
}

// the yard's air: each loop's level, and the low-pass that muffles it as heard from inside the car. The cabin
// dulls the wind's hiss, but birdsong (2-8 kHz) still comes through the glass: at the wind's 1.4 kHz the birds
// were filtered out altogether, and the testers heard no ambience (2 Nov)
const BEDS = [['/sim/sfx/wind.mp3', 0.35, 1400], ['/sim/sfx/birds.mp3', 0.3, 5000]] as const;
const TRAFFIC = { level: 0.12, hz: 320, swell: 0.07, depth: 0.05, seconds: 8 };   // far off: low, rising as cars pass
let beds: AudioScheduledSourceNode[] | null = null;

/**
 * Brown noise for a seamless loop: a random walk, its last `fade` seconds blended into its first so the loop's
 * seam has no step. `random` is Math.random but for tests.
 */
export function brownLoop(rate: number, seconds: number, random = Math.random, fade = 0.25) {
  const n = Math.round(rate * seconds);
  const f = Math.round(rate * fade);
  const walk = new Float32Array(n + f);
  let last = 0;
  for (let i = 0; i < walk.length; i++) {
    last = (last + 0.02 * (random() * 2 - 1)) / 1.02;
    walk[i] = last * 3.5;
  }
  const out = walk.slice(0, n);
  for (let i = 0; i < f; i++) out[i] = walk[i] * (i / f) + walk[n + i] * (1 - i / f);   // the tail runs on into the head
  return out;
}

/** Far-off traffic beyond the fence: low brown noise whose level swells and ebbs, as cars pass on a road outside. */
function trafficBed(c: AudioContext): AudioScheduledSourceNode[] {
  const buffer = c.createBuffer(1, Math.round(c.sampleRate * TRAFFIC.seconds), c.sampleRate);
  buffer.copyToChannel(brownLoop(c.sampleRate, TRAFFIC.seconds), 0);
  const src = c.createBufferSource();
  src.buffer = buffer;
  src.loop = true;
  const low = c.createBiquadFilter();
  low.type = 'lowpass';
  low.frequency.value = TRAFFIC.hz;
  const level = c.createGain();
  level.gain.value = 0;
  const swell = c.createOscillator();
  swell.frequency.value = TRAFFIC.swell;
  const depth = c.createGain();
  depth.gain.value = TRAFFIC.depth;
  swell.connect(depth).connect(level.gain);
  src.connect(low).connect(level).connect(out(c, 'ambience'));
  src.start();
  swell.start();
  level.gain.setTargetAtTime(TRAFFIC.level, c.currentTime, 2);
  return [src, swell];
}

/** The wind, the birds and the traffic, from the first start until the simulator is left; a restart leaves them. */
function startBeds(c: AudioContext) {
  if (beds) return;
  const playing: AudioScheduledSourceNode[] = trafficBed(c);
  beds = playing;
  for (const [url, gain, hz] of BEDS) {
    const cabin = c.createBiquadFilter();
    cabin.type = 'lowpass';
    cabin.frequency.value = hz;
    cabin.connect(out(c, 'ambience'));
    const src = c.createBufferSource();
    const level = c.createGain();
    src.loop = true;
    level.gain.value = 0;
    src.connect(level).connect(cabin);
    playing.push(src);
    decode(c, url).then((b) => {
      if (beds !== playing) return;   // left while it loaded
      src.buffer = b;
      src.start();
      level.gain.setTargetAtTime(gain, c.currentTime, 1);   // in over a few seconds
    }).catch(() => { /* no loop: the yard is quiet */ });
  }
}

/** Each physics step: the revs rise off idle with speed, as a CVT holds them, and the throttle adds load. */
export function engineSound(kmh: number, throttle: number) {
  if (!ctx || !engine?.src.buffer) return;
  const t = ctx.currentTime;
  engine.src.playbackRate.setTargetAtTime(1 + 0.7 * (1 - Math.exp(-Math.abs(kmh) / 25)) + 0.15 * throttle, t, 0.1);
  engine.level.gain.setTargetAtTime(ENGINE_LEVEL * (0.8 + 0.4 * throttle), t, 0.1);
}

/** Paused means silent: everything waits, the engine included. */
export function pauseSound(paused: boolean) {
  if (!ctx) return;
  void (paused ? ctx.suspend() : ctx.resume());
}

/** Leaving the simulator: the engine and the yard's air stop, and the instructor stops mid-line. */
export function stopEngine() {
  stopVoice();
  for (const src of beds ?? []) { try { src.stop(); } catch { /* still loading */ } }
  beds = null;
  if (!ctx || !engine) return;
  const { src, level } = engine;
  engine = null;
  level.gain.setTargetAtTime(0, ctx.currentTime, 0.1);
  try { src.stop(ctx.currentTime + 0.5); } catch { /* never started */ }
}

export type VoicePref = 'on' | 'off';
const VOICE_KEY = 'drivemy.sim.voice';
const VOICE_LEVEL = 1;

function savedVoicePref(): VoicePref {
  try {
    return localStorage.getItem(VOICE_KEY) === 'off' ? 'off' : 'on';
  } catch {
    return 'on';
  }
}

/** The simulator settings' instructor voice: on by default. */
export const useVoicePref = create<{ pref: VoicePref; setPref(p: VoicePref): void }>((set) => ({
  pref: savedVoicePref(),
  setPref: (pref) => {
    if (pref === 'off') stopVoice();
    try { localStorage.setItem(VOICE_KEY, pref); } catch { /* storage blocked: the choice lasts this visit */ }
    set({ pref });
  },
}));

export type NarrationMode = 'full' | 'recap' | null;
export const useNarration = create<{
  activeKey: string | null;
  mode: NarrationMode;
  speaking: boolean;
}>(() => ({
  activeKey: null,
  mode: null,
  speaking: false,
}));

const lines = new Map<string, Promise<AudioBuffer>>();
const failedFunUrls = new Set<string>();
const safetyListeners = new Set<() => void>();
const queue: { url: string; key: string; mode: NarrationMode; gen: number; done: () => void }[] = [];
let speaking: AudioBufferSourceNode | null = null;
let finishActive: (() => void) | null = null;
let voiceGen = 0;
let busy = false;

/** Subscribe to authoritative narration starting/stopping so supplementary Fun Voices immediately yield. */
export function onSafetyVoiceStart(cb: () => void): () => void {
  safetyListeners.add(cb);
  return () => { safetyListeners.delete(cb); };
}

function notifySafetyVoice() {
  for (const cb of safetyListeners) cb();
}

export interface FunVoicePlayback {
  played: boolean;
  ended: Promise<void>;
  stop(): void;
}

/**
 * Play a supplementary static Fun Voice MP3 through the voice mix.
 * Fails silently on missing/unplayable files or locked audio, caching failed URLs to avoid retry storms.
 */
export async function playFunVoiceUrl(url: string): Promise<FunVoicePlayback> {
  const noop: FunVoicePlayback = { played: false, ended: Promise.resolve(), stop() {} };
  const c = ctx;
  if (!c || c.state !== 'running' || useVoicePref.getState().pref === 'off' || failedFunUrls.has(url)) {
    return noop;
  }
  try {
    if (!lines.has(url)) lines.set(url, decode(c, url));
    const buffer = await Promise.race([
      lines.get(url)!,
      new Promise<never>((_, no) => { window.setTimeout(() => no(new Error('timeout')), 6000); }),
    ]);
    if (c.state !== 'running' || useVoicePref.getState().pref === 'off' || useNarration.getState().speaking) {
      return noop;
    }
    const src = c.createBufferSource();
    src.buffer = buffer;
    const level = c.createGain();
    level.gain.value = 0.9;
    src.connect(level).connect(out(c, 'voice'));
    let doneFlag = false;
    let watchTimer = 0;
    let resolveEnded: (() => void) | null = null;
    const ended = new Promise<void>((resolve) => { resolveEnded = resolve; });
    const stop = () => {
      if (doneFlag) return;
      doneFlag = true;
      window.clearTimeout(watchTimer);
      try { src.onended = null; src.stop(); } catch { /* already stopped */ }
      resolveEnded?.();
    };
    const watch = (s: number) => {
      watchTimer = window.setTimeout(() => (c.state === 'running' ? stop() : watch(1)), s * 1000);
    };
    src.onended = stop;
    src.start();
    // Deterministic fallback in case a browser drops onended; clears cleanly on manual stop().
    watch(src.buffer.duration + 0.6);
    return { played: true, ended, stop };
  } catch {
    lines.delete(url);
    failedFunUrls.add(url);
    return noop;
  }
}

/** Immediately stop active narration, cancel queued lines, and invalidate in-flight decodes. */
export function stopVoice() {
  notifySafetyVoice();
  voiceGen += 1;
  for (const item of queue.splice(0)) item.done();
  if (finishActive) {
    const fn = finishActive;
    finishActive = null;
    fn();
  }
  const active = speaking;
  speaking = null;
  if (active) {
    try { active.onended = null; active.stop(); } catch { /* already ended */ }
  }
  busy = false;
  useNarration.setState({ activeKey: null, mode: null, speaking: false });
}

export interface SayOptions {
  /** Stop any current/queued narration immediately before playing this line. */
  interrupt?: boolean;
  /** Whether this line is a full brief or short recap (for HUD caption sync). */
  mode?: NarrationMode;
}

/**
 * The instructor says a line, public/sim/voice/<lang>/<key>.mp3, one at a time. Resolves when it
 * has been said, skipped, or immediately when voice is off / audio is locked.
 */
export function say(key: string, lang: Language, options: SayOptions = {}): Promise<void> {
  notifySafetyVoice();
  if (options.interrupt) stopVoice();
  const gen = voiceGen;
  const mode = options.mode ?? null;
  return new Promise((done) => {
    if (!ctx || ctx.state !== 'running' || useVoicePref.getState().pref === 'off') {
      useNarration.setState({ activeKey: null, mode: null, speaking: false });
      done();
      return;
    }
    queue.push({ url: `/sim/voice/${lang}/${key}.mp3`, key, mode, gen, done });
    while (queue.length > 2) queue.shift()!.done();   // a backlog of stale lines helps nobody
    if (!busy) void sayNext();
  });
}

async function sayNext() {
  const c = ctx;
  const line = queue.shift();
  speaking = null;
  finishActive = null;
  if (!c || !line || line.gen !== voiceGen) {
    if (line) line.done();
    busy = false;
    useNarration.setState({ activeKey: null, mode: null, speaking: false });
    return;
  }
  busy = true;
  useNarration.setState({ activeKey: line.key, mode: line.mode, speaking: true });
  try {
    if (!lines.has(line.url)) lines.set(line.url, decode(c, line.url));
    const buffer = await Promise.race([
      lines.get(line.url)!,
      new Promise<never>((_, no) => { window.setTimeout(() => no(new Error('slow')), 8000); }),
    ]);
    // If stopVoice() or a newer interrupt ran while decoding, never play the stale clip.
    if (line.gen !== voiceGen || useVoicePref.getState().pref === 'off') {
      line.done();
      return;
    }
    const src = c.createBufferSource();
    src.buffer = buffer;
    const level = c.createGain();
    level.gain.value = VOICE_LEVEL;
    src.connect(level).connect(out(c, 'voice'));
    let said = false;
    let timer = 0;
    const finish = () => {
      if (said) return;
      said = true;
      window.clearTimeout(timer);
      if (finishActive === finish) finishActive = null;
      if (speaking === src) speaking = null;
      line.done();
      if (line.gen === voiceGen) void sayNext();
    };
    const watch = (s: number) => {
      timer = window.setTimeout(() => (c.state === 'running' ? finish() : watch(1)), s * 1000);
    };
    finishActive = finish;
    src.onended = finish;
    speaking = src;
    src.start();
    watch(src.buffer.duration + 0.6);
  } catch {
    lines.delete(line.url);   // a line that will not load is skipped, and tried again next time
    line.done();
    if (line.gen === voiceGen) void sayNext();
  }
}
