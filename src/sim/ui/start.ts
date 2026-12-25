// The run's start: first attempt plays the full brief once, persisted per exercise.
// Repeat attempts show a short optional recap with Replay and Skip controls without blocking the car.
import type { StationId } from '../contracts';
import { circuit } from '../data';
import type { PanelMode } from './ModePanel';

const FIRST = [...circuit.stations].sort((a, b) => a.order - b.order)[0].id;
const PREFS_KEY = 'drivemy.sim.briefPrefs.v1';

export type RepeatBriefMode = 'recap' | 'full' | 'off';

export interface ExerciseBriefPref {
  seenFull: boolean;
  repeatMode: RepeatBriefMode;
}

type BriefPrefMap = Record<string, ExerciseBriefPref>;

function readPrefs(): BriefPrefMap {
  try {
    const raw = localStorage.getItem(PREFS_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as unknown;
    return parsed && typeof parsed === 'object' ? (parsed as BriefPrefMap) : {};
  } catch {
    return {};
  }
}

function writePrefs(map: BriefPrefMap) {
  try {
    localStorage.setItem(PREFS_KEY, JSON.stringify(map));
  } catch {
    /* private browsing */
  }
}

export function briefExerciseId(mode: PanelMode, drill: StationId): string {
  return mode === 'free' ? 'free' : mode === 'practice' ? drill : FIRST;
}

export function briefVoiceKey(mode: PanelMode, drill: StationId): string {
  return mode === 'free' ? 'sim.voice.free' : `sim.tips.${mode === 'practice' ? drill : FIRST}`;
}

export function briefRecapKey(mode: PanelMode, drill: StationId): string {
  return mode === 'free' ? 'sim.recap.free' : `sim.recap.${mode === 'practice' ? drill : FIRST}`;
}

export function getBriefPref(exerciseId: string): ExerciseBriefPref {
  const entry = readPrefs()[exerciseId];
  const repeatMode: RepeatBriefMode =
    entry?.repeatMode === 'full' || entry?.repeatMode === 'off' ? entry.repeatMode : 'recap';
  return {
    seenFull: Boolean(entry?.seenFull),
    repeatMode,
  };
}

export function markBriefSeen(exerciseId: string) {
  const map = readPrefs();
  const prev = getBriefPref(exerciseId);
  map[exerciseId] = { ...prev, seenFull: true };
  writePrefs(map);
}

export function setBriefRepeatMode(exerciseId: string, repeatMode: RepeatBriefMode) {
  const map = readPrefs();
  const prev = getBriefPref(exerciseId);
  map[exerciseId] = { ...prev, repeatMode };
  writePrefs(map);
}

export interface BriefPlan {
  exerciseId: string;
  voiceKey: string;
  recapKey: string;
  action: 'full' | 'recap' | 'off';
}

/** Determine whether this attempt should auto-play the full brief, show a short recap, or stay quiet. */
export function briefPlanFor(mode: PanelMode, drill: StationId): BriefPlan {
  const exerciseId = briefExerciseId(mode, drill);
  const voiceKey = briefVoiceKey(mode, drill);
  const recapKey = briefRecapKey(mode, drill);
  const pref = getBriefPref(exerciseId);
  if (!pref.seenFull) {
    return { exerciseId, voiceKey, recapKey, action: 'full' };
  }
  return { exerciseId, voiceKey, recapKey, action: pref.repeatMode };
}

/** The brief to read first: the drill's, the first station's, or free drive's; null once it has been read. */
export function briefFor(mode: PanelMode, drill: StationId, spoken: Set<string>): string | null {
  const key = briefVoiceKey(mode, drill);
  return spoken.has(key) ? null : key;
}
